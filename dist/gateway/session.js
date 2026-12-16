/**
 * dsh-napcat-bridge: Session 路由与 CWD 隔离映射模块 (Facade)
 * 组装子模块：IdResolver、WorkspaceManager、PersistenceManager、ModelSelector 与 AgentRunner。
 * 保持所有旧有导出与方法签名 100% 向后兼容。
 */
import { buildInternalMessageRecords } from '../storage/internal-message.js';
import { encodeSegment } from '../utils/path.js';
// 导出所有下沉子模块中的类型与异常
export { RemoteError, SessionAlreadyOwnedError } from './session/types.js';
export { parseSessionId, generateSessionHash, findSmallestAvailableVersion, buildSessionId, formatSessionTitle, extractNameFromSessionTitle, formatWakeupPrompt, isQQSession, } from './session/id-resolver.js';
export { encodeSegment };
export { formatExternalPrompt } from './session/id-resolver.js';
import { parseSessionId, generateSessionHash, findSmallestAvailableVersion, buildSessionId, extractNameFromSessionTitle, formatWakeupPrompt, isQQSession, peerToBaseId, sessionIdToPeer, } from './session/id-resolver.js';
import { SessionWorkspaceManager } from './session/workspace.js';
import { SessionPersistenceManager } from './session/persistence.js';
import { SessionModelSelector } from './session/model-selector.js';
import { SessionAgentRunner, isSystemSenderName } from './session/agent-runner.js';
export class SessionManager {
    ctx;
    db;
    options;
    peerCurrentSessionId = new Map();
    clearedVersions = new Map();
    pendingClearedSessionId = new Map();
    deletedSessionIds = new Set();
    workspace;
    persistence;
    modelSelector;
    agentRunner;
    constructor(ctx, dshHome, db, options) {
        this.ctx = ctx;
        this.db = db;
        this.options = options;
        this.workspace = new SessionWorkspaceManager(this.ctx, dshHome);
        this.persistence = new SessionPersistenceManager(this.db, this.ctx, this.workspace);
        this.modelSelector = new SessionModelSelector(this.ctx, this.persistence);
        this.agentRunner = new SessionAgentRunner(this.ctx, this.workspace, this.persistence, this.modelSelector, {
            peerToSessionId: (peer) => this.peerToSessionId(peer),
            sessionIdToPeer: (sessionId) => this.sessionIdToPeer(sessionId),
            onSessionReassigned: (peer, newSid) => {
                if (newSid) {
                    this.peerCurrentSessionId.set(peer, newSid);
                }
                else {
                    this.peerCurrentSessionId.delete(peer);
                }
            },
            onClearPendingCleared: (peer, sid) => {
                if (this.pendingClearedSessionId.get(peer) === sid) {
                    this.pendingClearedSessionId.delete(peer);
                }
            },
            isSessionDeleted: (sessionId) => this.deletedSessionIds.has(sessionId),
        }, this.options);
        this.loadStateFromDb();
        this.agentRunner.guardSessionController();
        if (typeof this.ctx.on === 'function') {
            this.ctx.on('ready', () => {
                this.agentRunner.guardSessionController();
            });
            // 实时响应 Archive Manager 插件发出的外部会话删除事件
            this.ctx.on('api-session/removed', (sessionId) => {
                if (sessionId) {
                    this.handleExternalSessionRemoved(String(sessionId));
                }
            });
            // 实时响应 DSH 原生 session teardown 事件
            this.ctx.on('session/disposed', (session) => {
                const sid = session?.id ? String(session.id) : '';
                if (sid) {
                    this.handleExternalSessionRemoved(sid);
                }
            });
            // 实时感知任何会话的落盘事件，解除新建白名单保护并标记已持久化
            this.ctx.on('session/flush', (session) => {
                const sid = session?.id ? String(session.id) : '';
                if (sid) {
                    this.agentRunner.markSessionPersistedIfPresent(sid);
                }
            });
        }
    }
    // --- 外部会话删除事件自愈处理 ---
    handleExternalSessionRemoved(sessionId) {
        this.deletedSessionIds.add(sessionId);
        // 1. 释放并淘汰 AgentHandle 及新建待写白名单
        this.agentRunner.releaseActiveHandle(sessionId);
        // 2. 找到对应 peer，清理内存映射
        const peer = this.sessionIdToPeer(sessionId);
        if (this.peerCurrentSessionId.get(peer) === sessionId) {
            this.peerCurrentSessionId.delete(peer);
        }
        if (this.pendingClearedSessionId.get(peer) === sessionId) {
            this.pendingClearedSessionId.delete(peer);
        }
        // 3. 同步清理 SQLite 数据库中的 current_session_id 记录
        const dbRecord = this.persistence.getSessionState(peer);
        if (dbRecord && dbRecord.current_session_id === sessionId) {
            this.persistence.saveSessionState({
                ...dbRecord,
                current_session_id: '',
                updated_at: Date.now(),
            });
        }
        this.clearedVersions.delete(peer);
    }
    // --- 状态加载 ---
    loadStateFromDb() {
        if (!this.db)
            return;
        try {
            const records = this.persistence.getAllSessionStates();
            for (const rec of records) {
                if (rec.peer && rec.current_session_id) {
                    this.peerCurrentSessionId.set(rec.peer, rec.current_session_id);
                    this.clearedVersions.set(rec.peer, {
                        round: rec.cleared_round ?? 0,
                        version: rec.cleared_version ?? 1,
                    });
                }
            }
            this.modelSelector.loadState(records);
        }
        catch { }
    }
    // --- 出站桥接与轮次委托 ---
    setOutboundBridge(bridge) {
        this.agentRunner.setOutboundBridge(bridge);
    }
    getOutboundBridge() {
        return this.agentRunner.getOutboundBridge();
    }
    setTurnInitiatorTracker(tracker) {
        this.agentRunner.setTurnInitiatorTracker(tracker);
    }
    getTurnInitiatorTracker() {
        return this.agentRunner.getTurnInitiatorTracker();
    }
    // --- 系统事件与统一唤醒中枢 (SystemEventHub) ---
    systemEventHub;
    setSystemEventHub(hub) {
        this.systemEventHub = hub;
    }
    getSystemEventHub() {
        return this.systemEventHub;
    }
    getActiveTurn(peer) {
        return this.agentRunner.getActiveTurn(peer);
    }
    // --- 工作区与 CWD 委托 ---
    getDshHome() {
        return this.workspace.getDshHome();
    }
    resolveCwd(_peerOrSessionId) {
        return this.workspace.resolveCwd(_peerOrSessionId);
    }
    async registerWorkspace(cwd, sessionId, title = 'NapCat') {
        return this.workspace.registerWorkspace(cwd, sessionId, title);
    }
    // --- 持久化与物理存在性委托 ---
    isSessionArchived(sessionId) {
        return this.persistence.isSessionArchived(sessionId);
    }
    isSessionPhysicallyPresent(sessionId) {
        return this.persistence.isSessionPhysicallyPresent(sessionId);
    }
    isSessionZombie(sessionId) {
        return this.agentRunner.isSessionZombie(sessionId);
    }
    isSessionActiveOrPresent(sessionId) {
        if (this.isSessionArchived(sessionId))
            return false;
        if (this.agentRunner.isSessionZombie(sessionId))
            return false;
        if (this.deletedSessionIds.has(sessionId))
            return false;
        if (this.isSessionPhysicallyPresent(sessionId)) {
            this.agentRunner.markSessionPersistedIfPresent(sessionId);
            return true;
        }
        if (this.agentRunner.isPendingFirstTurn(sessionId))
            return true;
        if (this.agentRunner.hasActiveHandle(sessionId))
            return true;
        const agents = this.ctx.get?.('agents') || this.ctx.agents;
        if (agents?.get?.(sessionId)) {
            return true;
        }
        const wsRegistry = this.ctx.get?.('workspaceRegistry') || this.ctx?.workspaceRegistry;
        if (wsRegistry?.headers?.has?.(sessionId) || wsRegistry?.sessionPaths?.has?.(sessionId)) {
            return true;
        }
        const sessionsSvc = this.ctx.get?.('sessions') || this.ctx?.sessions;
        if (sessionsSvc?.get?.(sessionId)) {
            return true;
        }
        return false;
    }
    async isSessionPhysicallyPresentAsync(sessionId) {
        return this.persistence.isSessionPhysicallyPresentAsync(sessionId);
    }
    // --- 模型选择委托 ---
    getHostDefaultModelSelection() {
        return this.modelSelector.getHostDefaultModelSelection();
    }
    async resolveDefaultEffort(provider, model) {
        return this.modelSelector.resolveDefaultEffort(provider, model);
    }
    getNapcatDefaultModel() {
        return this.modelSelector.getNapcatDefaultModel();
    }
    setNapcatDefaultModel(provider, model, reasoningEffort) {
        this.modelSelector.setNapcatDefaultModel(provider, model, reasoningEffort, this.getAllQQSessionIds());
    }
    getDefaultModelSelection() {
        return this.modelSelector.getDefaultModelSelection();
    }
    getOrCreateSelectionRef(sessionId) {
        return this.modelSelector.getOrCreateSelectionRef(sessionId);
    }
    /**
     * 把插件视角的模型选择同步到指定 live Agent（0.2.2：agent.model.select）。
     * @returns 是否真正发起了切换。
     */
    applySelectionToAgent(agent, selection) {
        return this.modelSelector.applySelectionToAgent(agent, selection);
    }
    /**
     * 把模型选择同步到全部 live 的 QQ 会话 Agent（不触碰离线会话）。
     * @returns 实际发起切换的 Agent 数量。
     */
    syncModelSelectionToLiveAgents(selection) {
        return this.modelSelector.syncLiveAgents(selection);
    }
    setModelSelection(sessionId, provider, model, reasoningEffort, persistDb = true) {
        const peer = this.sessionIdToPeer(sessionId);
        this.modelSelector.setModelSelection(sessionId, provider, model, reasoningEffort, peer, persistDb);
    }
    getModelSelection(sessionId) {
        return this.modelSelector.getModelSelection(sessionId);
    }
    getAllQQSessionIds() {
        const candidateSids = new Set();
        // 1. 内存中已记录的映射
        for (const sid of this.peerCurrentSessionId.values()) {
            if (typeof sid === 'string' && sid) {
                candidateSids.add(sid);
            }
        }
        // 2. 内存中活跃的句柄
        for (const sid of this.agentRunner.getActiveHandleKeys()) {
            if (typeof sid === 'string' && sid) {
                candidateSids.add(sid);
            }
        }
        // 3. 模型选择器追踪的会话
        for (const sid of this.modelSelector.getTrackedSessionIds()) {
            if (typeof sid === 'string' && sid) {
                candidateSids.add(sid);
            }
        }
        // 4. 从 SQLite 持久化历史中恢复
        try {
            const records = this.persistence.getAllSessionStates();
            for (const rec of records) {
                if (rec.current_session_id) {
                    candidateSids.add(rec.current_session_id);
                }
            }
        }
        catch { }
        // 5. 从 DSH 工作区注册表 (workspaceRegistry) 扫描
        const wsRegistry = this.ctx.get?.('workspaceRegistry') || this.ctx?.workspaceRegistry;
        if (wsRegistry?.headers && typeof wsRegistry.headers.keys === 'function') {
            try {
                for (const rawSid of Array.from(wsRegistry.headers.keys())) {
                    const sid = String(rawSid);
                    if (this.isQQSession(sid)) {
                        candidateSids.add(sid);
                    }
                }
            }
            catch { }
        }
        if (wsRegistry?.sessionPaths && typeof wsRegistry.sessionPaths.keys === 'function') {
            try {
                for (const rawSid of Array.from(wsRegistry.sessionPaths.keys())) {
                    const sid = String(rawSid);
                    if (this.isQQSession(sid)) {
                        candidateSids.add(sid);
                    }
                }
            }
            catch { }
        }
        // 6. 从 DSH 会话服务 (sessions) 扫描
        const sessionsSvc = this.ctx.get?.('sessions') || this.ctx?.sessions;
        if (sessionsSvc?.list && typeof sessionsSvc.list === 'function') {
            try {
                for (const s of sessionsSvc.list()) {
                    const sid = s?.id ? String(s.id) : '';
                    if (sid && this.isQQSession(sid)) {
                        candidateSids.add(sid);
                    }
                }
            }
            catch { }
        }
        // 7. 严格合法性与新鲜度过滤
        const validSids = new Set();
        for (const sid of candidateSids) {
            if (!this.isQQSession(sid))
                continue;
            if (this.isSessionArchived(sid))
                continue;
            if (this.agentRunner.isSessionZombie(sid))
                continue;
            if (this.deletedSessionIds.has(sid))
                continue;
            // 必须处于活跃或在磁盘物理存在状态
            if (!this.isSessionActiveOrPresent(sid))
                continue;
            // 必须为该 Peer 当前最新分配的会话，排除已被轮换淘汰的旧版本
            const peer = this.sessionIdToPeer(sid);
            const latestSid = this.peerToSessionId(peer);
            if (latestSid && latestSid !== sid) {
                continue;
            }
            validSids.add(sid);
        }
        return Array.from(validSids);
    }
    getActiveSessionIds() {
        return this.getAllQQSessionIds();
    }
    getSessionDisplayName(sessionId) {
        const peer = this.sessionIdToPeer(sessionId);
        const peerName = this.getPeerName(peer);
        if (peerName)
            return peerName;
        // 私聊标题可能被旧版本的系统身份（如「系统定时任务」）污染，展示时直接忽略
        const isUserPeer = peer.startsWith('user_') || peer.startsWith('qq-user-');
        const cleanName = (title) => {
            const name = extractNameFromSessionTitle(title, peer);
            if (!name)
                return undefined;
            if (isUserPeer && isSystemSenderName(name))
                return undefined;
            return name;
        };
        // 1. 从活跃 Agent 的会话标题（log-backed sessionTitle）反向提取
        const titleSvc = this.ctx.get?.('sessionTitle') || this.ctx?.sessionTitle;
        try {
            const agent = this.getAgent(sessionId);
            const session = agent?.session;
            const snapshot = session ? titleSvc?.get?.(session) : undefined;
            if (typeof snapshot?.title === 'string') {
                const name = cleanName(snapshot.title);
                if (name)
                    return name;
            }
        }
        catch { }
        // 2. 回退到 sessions store 的标题
        const sessionsSvc = this.ctx.get?.('sessions') || this.ctx?.sessions;
        if (sessionsSvc?.get && typeof sessionsSvc.get === 'function') {
            try {
                const s = sessionsSvc.get(sessionId);
                return cleanName(s?.title);
            }
            catch { }
        }
        return undefined;
    }
    // --- Agent 运行时与并发锁委托 ---
    guardSessionController(sc) {
        this.agentRunner.guardSessionController(sc);
    }
    hasActiveHandle(sessionId) {
        return this.agentRunner.hasActiveHandle(sessionId);
    }
    getActiveHandle(sessionId) {
        return this.agentRunner.getActiveHandle(sessionId);
    }
    async releaseActiveHandle(sessionId) {
        return this.agentRunner.releaseActiveHandle(sessionId);
    }
    markSessionBusy(sessionId, busy) {
        this.agentRunner.markSessionBusy(sessionId, busy);
    }
    isSessionBusy(sessionId) {
        return this.agentRunner.isSessionBusy(sessionId);
    }
    isBusy(peerOrSessionId) {
        const sessionId = this.peerToSessionId(peerOrSessionId);
        return this.agentRunner.isSessionBusy(sessionId) || this.agentRunner.isSessionBusy(peerOrSessionId);
    }
    setPeerName(peer, name) {
        this.agentRunner.setPeerName(peer, name);
    }
    getPeerName(peer) {
        return this.agentRunner.getPeerName(peer);
    }
    /**
     * 确保 peer 的显示名称已解析（优先缓存/持久化，缺失时通过 NapCat 查询群信息或用户资料）。
     * 供内部主动创建会话（create_target_agent / send_agent_message）在首次建会话前预热标题。
     */
    async ensurePeerName(peer) {
        return this.agentRunner.resolvePeerName(peer);
    }
    isQQSession(sessionId) {
        return isQQSession(sessionId);
    }
    getAgent(peerOrSessionId) {
        return this.agentRunner.getAgent(peerOrSessionId);
    }
    updateSessionTitle(session, peer, sessionId, name) {
        this.agentRunner.updateSessionTitle(session, peer, sessionId, name);
    }
    getActiveHandleKeys() {
        return this.agentRunner.getActiveHandleKeys();
    }
    async getOrCreateAgent(peerOrSessionId) {
        return this.agentRunner.getOrCreateAgent(peerOrSessionId);
    }
    formatWakeupPrompt(payload) {
        return formatWakeupPrompt(payload, {
            bufferSize: this.agentRunner.getConfig()?.proactive_buffer_size,
        });
    }
    async dispatchWakeup(payload, options) {
        const userMsg = await this.agentRunner.dispatchWakeup(payload, options);
        // 内部协同通讯：投递成功后落库（目标 + 发送方各一份），供上下文压缩后回溯任务来源
        if (payload.trigger === 'internal_agent') {
            this.persistInternalMessages(payload);
        }
        return userMsg;
    }
    /**
     * 内部通讯落库（幂等）：sender_name='内部通讯'、source='agent'、self=0，
     * 并提供 user_id='agent:<来源SessionID>' 以便按身份检索。
     * 落库失败绝不影响消息投递主链路。
     */
    persistInternalMessages(payload) {
        if (!this.db)
            return;
        try {
            for (const record of buildInternalMessageRecords(payload)) {
                this.db.saveMessageIfNotExists(record);
            }
        }
        catch (err) {
            this.ctx.logger?.('dsh-napcat-bridge')?.warn?.('[SessionManager] 内部通讯落库失败:', err);
        }
    }
    // --- 会话寻址与路由核心逻辑 ---
    sessionIdToPeer(sessionId) {
        return sessionIdToPeer(sessionId);
    }
    peerToSessionId(peer) {
        if (peer.startsWith('qq-group-') || peer.startsWith('qq-user-')) {
            if (!this.isSessionArchived(peer)) {
                return peer;
            }
            peer = this.sessionIdToPeer(peer);
        }
        const pending = this.pendingClearedSessionId.get(peer);
        if (pending) {
            if (!this.isSessionArchived(pending)) {
                return pending;
            }
            this.pendingClearedSessionId.delete(peer);
        }
        const cached = this.peerCurrentSessionId.get(peer);
        if (cached) {
            if (this.isSessionActiveOrPresent(cached)) {
                return cached;
            }
            if (this.agentRunner.isSessionZombie(cached)) {
                this.deletedSessionIds.add(cached);
            }
            this.peerCurrentSessionId.delete(peer);
            this.agentRunner.releaseActiveHandle(cached);
            const dbRecord = this.persistence.getSessionState(peer);
            if (dbRecord && dbRecord.current_session_id === cached) {
                this.persistence.saveSessionState({
                    ...dbRecord,
                    current_session_id: '',
                    updated_at: Date.now(),
                });
            }
        }
        const baseId = peerToBaseId(peer);
        // 1. 扫描当前工作区已登记的所有该 peer 的会话历史
        const known = new Map();
        const wsRegistry = this.ctx.get?.('workspaceRegistry') || this.ctx.workspaceRegistry;
        if (wsRegistry?.headers && typeof wsRegistry.headers.keys === 'function') {
            for (const rawSid of Array.from(wsRegistry.headers.keys())) {
                const sid = String(rawSid);
                const parsed = parseSessionId(sid);
                if (parsed) {
                    const expectedBase = parsed.isGroup ? `qq-group-${parsed.id}` : `qq-user-${parsed.id}`;
                    if (expectedBase === baseId) {
                        if (this.isSessionPhysicallyPresent(sid)) {
                            known.set(sid, { round: parsed.round, version: parsed.version });
                        }
                    }
                }
            }
        }
        // 补充内存中已存在、但尚未由 NapCat 持久化入库的 live sessions / agents
        const sessionsSvc = this.ctx.get?.('sessions') || this.ctx.sessions;
        if (sessionsSvc?.list && typeof sessionsSvc.list === 'function') {
            try {
                for (const s of sessionsSvc.list()) {
                    const sid = s?.id ? String(s.id) : '';
                    const parsed = sid ? parseSessionId(sid) : null;
                    if (parsed) {
                        const expectedBase = parsed.isGroup ? `qq-group-${parsed.id}` : `qq-user-${parsed.id}`;
                        if (expectedBase === baseId &&
                            (this.isSessionPhysicallyPresent(sid) || this.agentRunner.isPendingFirstTurn(sid))) {
                            known.set(sid, { round: parsed.round, version: parsed.version });
                        }
                    }
                }
            }
            catch { }
        }
        const agentsSvc = this.ctx.get?.('agents') || this.ctx.agents;
        if (agentsSvc?.get) {
            try {
                const liveAgent = agentsSvc.get(baseId);
                if (liveAgent &&
                    (this.isSessionPhysicallyPresent(baseId) || this.agentRunner.isPendingFirstTurn(baseId))) {
                    known.set(baseId, { round: 0, version: 1 });
                }
            }
            catch { }
        }
        // 同时补充来自 db 的记录，并校验物理存在性
        const dbRecord = this.persistence.getSessionState(peer);
        if (dbRecord?.current_session_id) {
            const parsed = parseSessionId(dbRecord.current_session_id);
            if (parsed) {
                if (this.isSessionPhysicallyPresent(dbRecord.current_session_id)) {
                    known.set(dbRecord.current_session_id, { round: parsed.round, version: parsed.version });
                }
                else {
                    this.deletedSessionIds.add(dbRecord.current_session_id);
                    this.persistence.saveSessionState({
                        ...dbRecord,
                        current_session_id: '',
                        cleared_round: 0,
                        cleared_version: 1,
                        updated_at: Date.now(),
                    });
                    this.peerCurrentSessionId.delete(peer);
                }
            }
        }
        // 2. 统计已归档与未归档会话
        const unarchived = [];
        let maxKnownRound = 0;
        for (const [sid, info] of known.entries()) {
            if (info.round > maxKnownRound) {
                maxKnownRound = info.round;
            }
            if (!this.isSessionArchived(sid)) {
                unarchived.push({ sid, ...info });
            }
        }
        let targetSessionId;
        let targetRound = 0;
        let targetVersion = 1;
        const isNewCandidate = known.size === 0 || unarchived.length === 0;
        if (known.size === 0) {
            this.clearedVersions.delete(peer);
            targetRound = 0;
            targetVersion = 1;
            targetSessionId = buildSessionId(baseId, targetRound, targetVersion);
        }
        else if (unarchived.length === 0) {
            const nextRound = maxKnownRound + 1;
            targetRound = nextRound;
            targetVersion = 1;
            targetSessionId = buildSessionId(baseId, targetRound, targetVersion);
        }
        else {
            unarchived.sort((a, b) => b.round - a.round || b.version - a.version);
            const highest = unarchived[0];
            targetRound = highest.round;
            targetVersion = highest.version;
            targetSessionId = highest.sid;
        }
        // 防撞保护：若目标 ID 曾被外部删除、或已被归档、或磁盘上存在未纳管冲突文件，追加短哈希防撞
        if (this.deletedSessionIds.has(targetSessionId) ||
            this.isSessionArchived(targetSessionId) ||
            (isNewCandidate && this.isSessionPhysicallyPresent(targetSessionId))) {
            let hash = generateSessionHash();
            targetSessionId = buildSessionId(baseId, targetRound, targetVersion, hash);
            while (this.deletedSessionIds.has(targetSessionId) ||
                this.isSessionArchived(targetSessionId) ||
                this.isSessionPhysicallyPresent(targetSessionId)) {
                hash = generateSessionHash();
                targetSessionId = buildSessionId(baseId, targetRound, targetVersion, hash);
            }
        }
        this.peerCurrentSessionId.set(peer, targetSessionId);
        this.clearedVersions.set(peer, { round: targetRound, version: targetVersion });
        const existing = this.persistence.getSessionState(peer);
        this.persistence.saveSessionState({
            peer,
            current_session_id: targetSessionId,
            cleared_round: targetRound,
            cleared_version: targetVersion,
            updated_at: Date.now(),
            model_provider: existing?.model_provider,
            model_name: existing?.model_name,
            model_reasoning_effort: existing?.model_reasoning_effort,
        });
        return targetSessionId;
    }
    /**
     * 列出所有建过会话的 peer（`user_<QQ>` / `group_<群号>`）。
     * 来源是持久化的 session_states 加内存里的当前会话映射——没建过会话的 peer 不在其中，
     * 也就没有必要重开。供「一次重开全部会话」使用。
     */
    listKnownPeers() {
        const peers = new Set();
        let records = [];
        try {
            records = this.persistence.getAllSessionStates() || [];
        }
        catch { records = []; }
        for (const rec of records) {
            const peer = String(rec?.peer || '').trim();
            if (peer)
                peers.add(peer);
        }
        for (const peer of this.peerCurrentSessionId.keys())
            peers.add(String(peer));
        return [...peers];
    }
    markSessionCleared(peerOrSessionId) {
        const peer = this.sessionIdToPeer(peerOrSessionId);
        const currentSid = this.peerCurrentSessionId.get(peer) || (peerOrSessionId.startsWith('qq-') ? peerOrSessionId : undefined);
        const baseId = peerToBaseId(peer);
        // 1. 扫描当前 peer 的未归档活跃会话
        const activeSessionIds = this.listPeerSessionIds(peer);
        let maxKnownRound = 0;
        const activeVersions = [];
        for (const sid of activeSessionIds) {
            const parsed = parseSessionId(sid);
            if (parsed) {
                if (parsed.round > maxKnownRound) {
                    maxKnownRound = parsed.round;
                }
                activeVersions.push(parsed.version);
            }
        }
        // 保底：将当前正在被清理的会话（currentSid）强制纳入已占用版本列表
        let currentVersion;
        let currentRound = 0;
        if (currentSid) {
            const curParsed = parseSessionId(currentSid);
            if (curParsed) {
                currentRound = curParsed.round;
                currentVersion = curParsed.version;
                if (curParsed.round > maxKnownRound) {
                    maxKnownRound = curParsed.round;
                }
                activeVersions.push(curParsed.version);
            }
        }
        let round = maxKnownRound;
        let nextVersion = findSmallestAvailableVersion(activeVersions);
        // 绝对排他：当前被清空的会话版本绝不能作为新会话版本（杜绝原地重复编号）
        if (currentVersion !== undefined && round === currentRound && nextVersion === currentVersion) {
            const set = new Set(activeVersions);
            let v = currentVersion + 1;
            while (set.has(v)) {
                v++;
            }
            nextVersion = v;
        }
        // 2. 构造新 SessionId 并做防撞处理
        const rawCandidate = buildSessionId(baseId, round, nextVersion);
        let nextSessionId = rawCandidate;
        if (this.isSessionArchived(rawCandidate) ||
            this.isSessionPhysicallyPresent(rawCandidate) ||
            this.deletedSessionIds.has(rawCandidate)) {
            let hash = generateSessionHash();
            nextSessionId = buildSessionId(baseId, round, nextVersion, hash);
            while (this.isSessionArchived(nextSessionId) ||
                this.isSessionPhysicallyPresent(nextSessionId) ||
                this.deletedSessionIds.has(nextSessionId)) {
                hash = generateSessionHash();
                nextSessionId = buildSessionId(baseId, round, nextVersion, hash);
            }
        }
        this.clearedVersions.set(peer, { round, version: nextVersion });
        this.pendingClearedSessionId.set(peer, nextSessionId);
        this.peerCurrentSessionId.set(peer, nextSessionId);
        // 继承前序会话的模型与思考深度
        const prevSel = currentSid ? this.modelSelector.getModelSelection(currentSid) : undefined;
        const dbPrev = this.persistence.getSessionState(peer);
        const defaultSel = this.getDefaultModelSelection();
        const inheritedProvider = prevSel?.provider || dbPrev?.model_provider || defaultSel.provider;
        const inheritedModel = prevSel?.model || dbPrev?.model_name || defaultSel.model;
        const inheritedEffort = prevSel?.reasoningEffort ?? dbPrev?.model_reasoning_effort ?? defaultSel.reasoningEffort;
        this.modelSelector.setModelSelection(nextSessionId, inheritedProvider, inheritedModel, inheritedEffort, peer, false);
        this.persistence.saveSessionState({
            peer,
            current_session_id: nextSessionId,
            cleared_round: round,
            cleared_version: nextVersion,
            updated_at: Date.now(),
            model_provider: inheritedProvider,
            model_name: inheritedModel,
            model_reasoning_effort: inheritedEffort,
        });
        // T19：切会话后释放旧 Agent 句柄（旧 snapshot/agent 不再被 activeHandles 攥着，避免按天累积泄漏）。
        // 这里只做尽力而为的异步释放：不阻塞命令/日结链路，失败只记日志。
        try {
            const oldSid = currentSid && currentSid !== nextSessionId ? currentSid : undefined;
            if (oldSid) {
                // T19：旧会话的 retained 快照缓存同步清掉（不然按天累积）
                try {
                    const snap = this.ctx.get?.('snapshotManager') || this.ctx.snapshotManager;
                    snap?.clearRetained?.(oldSid);
                }
                catch { }
                if (typeof this.agentRunner?.releaseActiveHandle === 'function' && !this.agentRunner.isSessionBusy?.(oldSid)) {
                    Promise.resolve(this.agentRunner.releaseActiveHandle(oldSid)).catch(() => { });
                }
            }
        }
        catch { }
        return peer;
    }
    listPeerSessionIds(peer) {
        const baseId = peerToBaseId(peer);
        const known = new Map();
        const wsRegistry = this.ctx.get?.('workspaceRegistry') || this.ctx.workspaceRegistry;
        if (wsRegistry?.headers && typeof wsRegistry.headers.keys === 'function') {
            for (const rawSid of Array.from(wsRegistry.headers.keys())) {
                const sid = String(rawSid);
                const parsed = parseSessionId(sid);
                if (parsed) {
                    const expectedBase = parsed.isGroup ? `qq-group-${parsed.id}` : `qq-user-${parsed.id}`;
                    if (expectedBase === baseId) {
                        if (this.isSessionPhysicallyPresent(sid) && !this.isSessionArchived(sid)) {
                            known.set(sid, { round: parsed.round, version: parsed.version });
                        }
                    }
                }
            }
        }
        const dbRecord = this.persistence.getSessionState(peer);
        if (dbRecord?.current_session_id) {
            const parsed = parseSessionId(dbRecord.current_session_id);
            if (parsed) {
                if (this.isSessionActiveOrPresent(dbRecord.current_session_id)) {
                    known.set(dbRecord.current_session_id, { round: parsed.round, version: parsed.version });
                }
            }
        }
        const curSid = this.peerCurrentSessionId.get(peer);
        if (curSid) {
            const parsed = parseSessionId(curSid);
            if (parsed) {
                if (this.isSessionActiveOrPresent(curSid)) {
                    known.set(curSid, { round: parsed.round, version: parsed.version });
                }
            }
        }
        const sessionsSvc = this.ctx.get?.('sessions') || this.ctx.sessions;
        if (sessionsSvc) {
            if (typeof sessionsSvc.list === 'function') {
                try {
                    const liveList = sessionsSvc.list() || [];
                    for (const s of liveList) {
                        const sid = s?.id ? String(s.id) : '';
                        if (!sid)
                            continue;
                        const parsed = parseSessionId(sid);
                        if (parsed) {
                            const expectedBase = parsed.isGroup ? `qq-group-${parsed.id}` : `qq-user-${parsed.id}`;
                            if (expectedBase === baseId) {
                                if ((this.isSessionPhysicallyPresent(sid) || this.agentRunner.isPendingFirstTurn(sid)) &&
                                    !this.isSessionArchived(sid)) {
                                    known.set(sid, { round: parsed.round, version: parsed.version });
                                }
                            }
                        }
                    }
                }
                catch { }
            }
            if (sessionsSvc.store && typeof sessionsSvc.store.keys === 'function') {
                try {
                    for (const rawSid of Array.from(sessionsSvc.store.keys())) {
                        const sid = String(rawSid);
                        const parsed = parseSessionId(sid);
                        if (parsed) {
                            const expectedBase = parsed.isGroup ? `qq-group-${parsed.id}` : `qq-user-${parsed.id}`;
                            if (expectedBase === baseId) {
                                if ((this.isSessionPhysicallyPresent(sid) || this.agentRunner.isPendingFirstTurn(sid)) &&
                                    !this.isSessionArchived(sid)) {
                                    known.set(sid, { round: parsed.round, version: parsed.version });
                                }
                            }
                        }
                    }
                }
                catch { }
            }
        }
        for (const sid of this.modelSelector.getTrackedSessionIds()) {
            const parsed = parseSessionId(sid);
            if (parsed) {
                const expectedBase = parsed.isGroup ? `qq-group-${parsed.id}` : `qq-user-${parsed.id}`;
                if (expectedBase === baseId) {
                    if ((this.isSessionPhysicallyPresent(sid) || this.agentRunner.isPendingFirstTurn(sid)) &&
                        !this.isSessionArchived(sid)) {
                        known.set(sid, { round: parsed.round, version: parsed.version });
                    }
                }
            }
        }
        const list = Array.from(known.entries()).map(([sid, info]) => ({ sid, ...info }));
        list.sort((a, b) => a.round - b.round || a.version - b.version);
        return list.map((item) => item.sid);
    }
    resumeSession(peer, sessionId) {
        if (!this.isSessionPhysicallyPresent(sessionId) || this.isSessionArchived(sessionId)) {
            return false;
        }
        const parsed = parseSessionId(sessionId);
        if (!parsed) {
            return false;
        }
        const baseId = peerToBaseId(peer);
        const expectedBase = parsed.isGroup ? `qq-group-${parsed.id}` : `qq-user-${parsed.id}`;
        if (expectedBase !== baseId) {
            return false;
        }
        this.peerCurrentSessionId.set(peer, sessionId);
        this.clearedVersions.set(peer, { round: parsed.round, version: parsed.version });
        const existing = this.persistence.getSessionState(peer);
        this.persistence.saveSessionState({
            peer,
            current_session_id: sessionId,
            cleared_round: parsed.round,
            cleared_version: parsed.version,
            updated_at: Date.now(),
            model_provider: existing?.model_provider,
            model_name: existing?.model_name,
            model_reasoning_effort: existing?.model_reasoning_effort,
        });
        return true;
    }
    async dispose() {
        await this.agentRunner.dispose();
        this.peerCurrentSessionId.clear();
        this.clearedVersions.clear();
        this.pendingClearedSessionId.clear();
        this.deletedSessionIds.clear();
        this.modelSelector.clear();
    }
}
//# sourceMappingURL=session.js.map