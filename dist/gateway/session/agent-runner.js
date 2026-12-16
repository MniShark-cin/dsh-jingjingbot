export function safeGetService(ctx, name) {
    if (!ctx)
        return undefined;
    try {
        if (typeof ctx.get === 'function') {
            const val = ctx.get(name);
            if (val !== undefined)
                return val;
        }
    }
    catch { }
    try {
        if (ctx.root && typeof ctx.root.get === 'function') {
            const rootVal = ctx.root.get(name);
            if (rootVal !== undefined)
                return rootVal;
        }
    }
    catch { }
    return undefined;
}
export function parsePeerTarget(peer) {
    if (peer.startsWith('group_')) {
        return { type: 'group', id: peer.slice(6) };
    }
    if (peer.startsWith('group:')) {
        return { type: 'group', id: peer.slice(6) };
    }
    if (peer.startsWith('qq-group-')) {
        const stripped = peer.slice(9);
        const id = stripped.split('-')[0];
        return { type: 'group', id };
    }
    if (peer.startsWith('user_')) {
        return { type: 'user', id: peer.slice(5) };
    }
    if (peer.startsWith('user:')) {
        return { type: 'user', id: peer.slice(5) };
    }
    if (peer.startsWith('qq-user-')) {
        const stripped = peer.slice(8);
        const id = stripped.split('-')[0];
        return { type: 'user', id };
    }
    return { type: 'user', id: peer };
}
/**
 * 系统触发器可能写入 `payload.from_name` 的伪发送者名称。
 * 这些名称绝不能进入会话标题或昵称缓存，否则私聊会话会被永久改名成系统身份。
 */
const SYSTEM_SENDER_NAMES = new Set([
    '系统定时任务',
    '协同 Agent',
    '系统协作总线',
    '内部通讯',
]);
/**
 * 只有这些触发源的 from_name 才能代表真实 QQ 发送者。
 * - at / mention / quote / poke：生产链路真实消息与戳一戳；
 * - private：历史/兼容标识，语义同样是真实私聊发送者。
 */
const REAL_SENDER_TRIGGERS = new Set(['at', 'mention', 'quote', 'poke', 'private']);
function isUserPeer(peer) {
    return peer.startsWith('user_') || peer.startsWith('qq-user-');
}
/** 判断名称是否为系统伪发送者名称（用于标题与昵称缓存的历史污染清理） */
export function isSystemSenderName(name) {
    return typeof name === 'string' && SYSTEM_SENDER_NAMES.has(name.trim());
}
/**
 * dsh-napcat-bridge: Agent 运行时生命周期与执行调度模块
 * 负责 Agent 创建与恢复、会话独占锁与看门狗、以及入站唤醒 (dispatchWakeup) 的消息排队下发。
 */
import { promises as fsp, appendFileSync, existsSync } from 'node:fs';
import { installModelSelection, } from '@deepseek-ai/dsh-agent';
import { createUserMessage } from '@deepseek-ai/dsh-llm';
import { QQ_PRESET_ID } from '../../constants/preset.js';
import { DEFAULT_NEW_MESSAGE_BEHAVIOR } from '../../constants/index.js';
import { resolveWakeupInitiator } from '../../approval/turn-initiator.js';
import { RemoteError, SessionAlreadyOwnedError, } from './types.js';
import { parseSessionId, buildSessionId, generateSessionHash, formatSessionTitle, extractNameFromSessionTitle, formatWakeupPrompt, isQQSession, } from './id-resolver.js';
import { formatSystemEventPrompt } from '../system-event-hub.js';
import { buildImageParts, composeUserContent, extractImagePaths, } from '../inbound-images.js';
export class SessionAgentRunner {
    ctx;
    workspace;
    persistence;
    modelSelector;
    delegate;
    options;
    /** 会话/群昵称持久化键（跨重启保留，避免标题退化为纯号码） */
    static PEER_NAMES_KEY = 'napcat_peer_names';
    activeHandles = new Map();
    busySessions = new Set();
    peerNames = new Map();
    persistedSessions = new Set();
    pendingFirstTurnSessions = new Set();
    outboundBridge;
    /** 审批「本轮唤醒者」追踪器（由插件根 Context 注入并订阅 session/event） */
    turnInitiatorTracker;
    constructor(ctx, workspace, persistence, modelSelector, delegate, options) {
        this.ctx = ctx;
        this.workspace = workspace;
        this.persistence = persistence;
        this.modelSelector = modelSelector;
        this.delegate = delegate;
        this.options = options;
        this.loadPeerNames();
    }
    getConfig() {
        const getter = this.options?.configGetter || safeGetService(this.ctx, 'napcat-bridge-config');
        return (typeof getter === 'function' ? getter() : getter) || this.ctx.config || this.ctx.root?.config || {};
    }
    resolveNewMessageBehavior() {
        const config = this.getConfig();
        return config?.new_message_behavior || DEFAULT_NEW_MESSAGE_BEHAVIOR;
    }
    resolveSessionPermission(peer) {
        const config = this.getConfig();
        const { type, id } = parsePeerTarget(peer);
        // 1. 特例覆盖优先
        if (Array.isArray(config.session_permission_overrides)) {
            const match = config.session_permission_overrides.find((item) => {
                return item && String(item.id).trim() === id && item.type === type;
            });
            if (match?.permission) {
                return match.permission;
            }
        }
        // 2. 全局默认
        if (type === 'group') {
            return config.session_permission_group_default || 'read-only';
        }
        return config.session_permission_private_default || 'workspace-write';
    }
    resolveCodingToolsEnabled(peer) {
        const config = this.getConfig();
        const { type, id } = parsePeerTarget(peer);
        // 1. 特例覆盖优先
        if (Array.isArray(config.coding_tools_overrides)) {
            const match = config.coding_tools_overrides.find((item) => {
                return item && String(item.id).trim() === id && item.type === type;
            });
            if (match && typeof match.enabled === 'boolean') {
                return match.enabled;
            }
        }
        // 2. 全局默认
        if (type === 'group') {
            return Boolean(config.coding_tools_group_default ?? false);
        }
        return Boolean(config.coding_tools_private_default ?? true);
    }
    setOutboundBridge(bridge) {
        this.outboundBridge = bridge;
    }
    getOutboundBridge() {
        return this.outboundBridge;
    }
    setTurnInitiatorTracker(tracker) {
        this.turnInitiatorTracker = tracker;
    }
    getTurnInitiatorTracker() {
        return this.turnInitiatorTracker;
    }
    getActiveTurn(peer) {
        return this.outboundBridge?.getActiveTurn?.(peer);
    }
    isPendingFirstTurn(sessionId) {
        if (this.persistedSessions.has(sessionId)) {
            this.pendingFirstTurnSessions.delete(sessionId);
            return false;
        }
        return this.pendingFirstTurnSessions.has(sessionId);
    }
    markPendingFirstTurn(sessionId) {
        if (!this.persistedSessions.has(sessionId)) {
            this.pendingFirstTurnSessions.add(sessionId);
        }
    }
    clearPendingFirstTurn(sessionId) {
        this.pendingFirstTurnSessions.delete(sessionId);
    }
    markSessionPersistedIfPresent(sessionId) {
        if (this.persistence.isSessionPhysicallyPresent(sessionId)) {
            this.persistedSessions.add(sessionId);
            this.pendingFirstTurnSessions.delete(sessionId);
            return true;
        }
        return false;
    }
    isSessionZombie(sessionId) {
        if (this.isPendingFirstTurn(sessionId)) {
            return false;
        }
        if (this.markSessionPersistedIfPresent(sessionId)) {
            return false;
        }
        return this.persistedSessions.has(sessionId);
    }
    markSessionPersisted(sessionId) {
        this.persistedSessions.add(sessionId);
    }
    setPeerName(peer, name) {
        if (name && typeof name === 'string' && name.trim()) {
            this.peerNames.set(peer, name.trim());
            this.persistPeerNames();
        }
    }
    getPeerName(peer) {
        return this.peerNames.get(peer);
    }
    /**
     * 确保 peer 名称已解析：优先内存/持久化缓存，缺失时通过 NapCat 查询群信息或用户资料。
     * 网络查询带超时，失败返回 undefined，绝不阻塞主链路。
     */
    async resolvePeerName(peer, timeoutMs = 3000) {
        const cached = this.getPeerName(peer);
        if (cached)
            return cached;
        const gateway = safeGetService(this.ctx, 'napcat-gateway') || this.ctx['napcat-gateway'];
        if (!gateway)
            return undefined;
        const { type, id } = parsePeerTarget(peer);
        if (!id)
            return undefined;
        try {
            const request = type === 'group' ? gateway.getGroupInfo?.(id) : gateway.getStrangerInfo?.(id);
            if (!request || typeof request.then !== 'function')
                return undefined;
            const res = await Promise.race([
                request,
                new Promise((resolve) => setTimeout(() => resolve(undefined), timeoutMs)),
            ]);
            const data = res?.data;
            if (!data)
                return undefined;
            const name = type === 'group'
                ? String(data.group_name || data.group_remark || '').trim()
                : String(data.nickname || data.remark || '').trim();
            if (!name)
                return undefined;
            this.setPeerName(peer, name);
            return name;
        }
        catch {
            return undefined;
        }
    }
    loadPeerNames() {
        try {
            const raw = this.persistence.getPluginConfig(SessionAgentRunner.PEER_NAMES_KEY);
            if (!raw)
                return;
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
                return;
            let dropped = false;
            for (const [peer, name] of Object.entries(parsed)) {
                if (typeof peer === 'string' && peer && typeof name === 'string' && name.trim()) {
                    const trimmed = name.trim();
                    // 历史污染清理：旧版本曾把定时任务的「系统定时任务」写进私聊昵称缓存。
                    // 这不是真实昵称，跳过；后续真实消息 / ensurePeerName 会重新解析正确昵称。
                    if (isUserPeer(peer) && isSystemSenderName(trimmed)) {
                        dropped = true;
                        continue;
                    }
                    this.peerNames.set(peer, trimmed);
                }
            }
            // 把清理结果回写持久化，避免每次启动都重复丢弃同一批污染数据
            if (dropped)
                this.persistPeerNames();
        }
        catch {
            // 持久化数据损坏时忽略，按无缓存继续
        }
    }
    persistPeerNames() {
        try {
            this.persistence.setPluginConfig(SessionAgentRunner.PEER_NAMES_KEY, JSON.stringify(Object.fromEntries(this.peerNames)));
        }
        catch { }
    }
    getSessionTitle(session, sessionId) {
        const titleSvc = safeGetService(this.ctx, 'sessionTitle');
        try {
            const snapshot = titleSvc?.get?.(session);
            if (typeof snapshot?.title === 'string')
                return snapshot.title;
        }
        catch { }
        const sessionsSvc = safeGetService(this.ctx, 'sessions');
        try {
            const s = sessionsSvc?.get?.(sessionId);
            return typeof s?.title === 'string' ? s.title : undefined;
        }
        catch {
            return undefined;
        }
    }
    hasActiveHandle(sessionId) {
        return this.activeHandles.has(sessionId);
    }
    getActiveHandle(sessionId) {
        return this.activeHandles.get(sessionId);
    }
    getActiveHandleKeys() {
        return this.activeHandles.keys();
    }
    async releaseActiveHandle(sessionId) {
        this.clearPendingFirstTurn(sessionId);
        this.persistedSessions.delete(sessionId);
        const handle = this.activeHandles.get(sessionId);
        if (handle) {
            this.activeHandles.delete(sessionId);
            if (typeof handle.dispose === 'function') {
                await Promise.resolve(handle.dispose()).catch(() => { });
            }
        }
    }
    markSessionBusy(sessionId, busy) {
        if (busy) {
            this.busySessions.add(sessionId);
        }
        else {
            this.busySessions.delete(sessionId);
        }
    }
    isSessionBusy(sessionId) {
        return this.busySessions.has(sessionId);
    }
    getAgent(peerOrSessionId) {
        const sessionId = isQQSession(peerOrSessionId)
            ? peerOrSessionId
            : this.delegate.peerToSessionId(peerOrSessionId);
        const fromHandle = this.activeHandles.get(sessionId);
        if (fromHandle?.agent) {
            return fromHandle.agent;
        }
        const agents = this.ctx.get?.('agents') || this.ctx.agents;
        return agents?.get?.(sessionId);
    }
    /**
     * 拦截 Web UI 发送消息 (sessionController.prompt)：
     * 当 QQ 会话处于活跃状态或独占持有时，强制拒绝并返回只读提示
     */
    guardSessionController(sc) {
        let target = sc;
        if (!target) {
            try {
                target = this.ctx.root?.sessionController || this.ctx.sessionController;
            }
            catch {
                try {
                    target = this.ctx.get?.('sessionController');
                }
                catch { }
            }
        }
        if (target && typeof target.prompt === 'function' && !target.prompt.__dsh_napcat_guarded) {
            const originalPrompt = target.prompt.bind(target);
            const guardedPrompt = async (request) => {
                const sid = request?.sessionId;
                if (sid && (this.activeHandles.has(sid) || (isQQSession(sid) && this.isSessionBusy(sid)))) {
                    throw new RemoteError('session/agent-busy', '该会话当前正由 QQ 独占使用中，Web 端处于只读监视模式。请在 QQ 端发送消息。', { reason: 'EXCLUSIVE_QQ_SESSION', sessionId: sid });
                }
                return originalPrompt(request);
            };
            guardedPrompt.__dsh_napcat_guarded = true;
            guardedPrompt.__originalPrompt = originalPrompt;
            target.prompt = guardedPrompt;
        }
    }
    updateSessionTitle(session, peer, sessionId, name) {
        if (!session)
            return;
        if (name) {
            this.setPeerName(peer, name);
        }
        const existingTitle = this.getSessionTitle(session, sessionId);
        const existingName = extractNameFromSessionTitle(existingTitle, peer);
        // 历史污染自愈：旧版本曾把系统身份（如「系统定时任务」）写进私聊标题。
        // 它不是真实昵称，视为无名称，允许重写为中性号码标题；真实消息到达后会补回昵称。
        const isPollutedName = isUserPeer(peer) && isSystemSenderName(existingName);
        // 名字来源优先级：显式传入 > 内存/持久化缓存 > 从现有标题反向提取
        const currentName = name || this.getPeerName(peer) || (isPollutedName ? undefined : existingName);
        // 已知标题但无法解析出昵称时，绝不降级为「群聊: 123456 #1」这类纯号码标题
        // （系统身份污染标题除外：它本就不是有效昵称，重写为中性标题属于自愈）
        if (!currentName && existingTitle && !isPollutedName)
            return;
        const title = formatSessionTitle(peer, sessionId, currentName);
        if (existingTitle === title)
            return;
        const sessionTitleSvc = this.ctx.get?.('sessionTitle') || this.ctx.sessionTitle;
        if (sessionTitleSvc && typeof sessionTitleSvc.rename === 'function') {
            try {
                sessionTitleSvc.rename(session, title);
            }
            catch (err) {
                this.ctx.logger?.('dsh-napcat-bridge')?.debug?.(`[SessionAgentRunner] 锁定会话标题 ${sessionId} 失败:`, err?.message);
            }
        }
    }
    async getOrCreateAgent(peerOrSessionId) {
        let sessionId = this.delegate.peerToSessionId(peerOrSessionId);
        const peer = this.delegate.sessionIdToPeer(peerOrSessionId);
        if (this.persistence.isSessionPhysicallyPresent(sessionId)) {
            this.persistedSessions.add(sessionId);
            this.clearPendingFirstTurn(sessionId);
        }
        // 二次确认：若当前已持有该会话句柄或 live agent，但在运行时被归档或底层物理文件已被删除（僵尸句柄），销毁旧句柄并重新寻址
        const isCurrentZombie = this.persistence.isSessionArchived(sessionId) ||
            this.isSessionZombie(sessionId) ||
            Boolean(this.delegate.isSessionDeleted?.(sessionId));
        if (isCurrentZombie) {
            await this.releaseActiveHandle(sessionId);
            this.delegate.onSessionReassigned?.(peer, '');
            sessionId = this.delegate.peerToSessionId(peer);
        }
        const selectionRef = this.modelSelector.getOrCreateSelectionRef(sessionId);
        const agents = this.ctx.get?.('agents') || this.ctx.agents;
        // 1. 若当前会话已由 QQ 自身持有专属写句柄，检查其归档状态与物理有效性
        if (this.activeHandles.has(sessionId)) {
            const handle = this.activeHandles.get(sessionId);
            const isHandleValid = !this.persistence.isSessionArchived(sessionId) &&
                !this.isSessionZombie(sessionId) &&
                !this.delegate.isSessionDeleted?.(sessionId);
            if (isHandleValid) {
                this.modelSelector.applySelectionToAgent(handle.agent, selectionRef.current);
                this.updateSessionTitle(handle.agent.session, peer, sessionId);
                return handle.agent;
            }
            this.activeHandles.delete(sessionId);
            if (typeof handle.dispose === 'function') {
                await Promise.resolve(handle.dispose()).catch(() => { });
            }
            this.delegate.onSessionReassigned?.(peer, '');
            sessionId = this.delegate.peerToSessionId(peer);
        }
        // 2. 内存中已存在该会话的 live agent（由 Web UI 会话控制器等其它 owner 创建/持有）：
        //    只复用同一 agent，让新消息经 agent.followup() 排队等待（同 peer 串行）
        //    但若物理文件已确认被删除或处于僵尸状态，绝不能复用残留的僵尸 Agent
        const existingAgent = agents?.get?.(sessionId);
        if (existingAgent && !this.persistence.isSessionArchived(sessionId)) {
            const isExistingZombie = this.isSessionZombie(sessionId) ||
                Boolean(this.delegate.isSessionDeleted?.(sessionId));
            if (!isExistingZombie) {
                this.modelSelector.applySelectionToAgent(existingAgent, selectionRef.current);
                this.updateSessionTitle(existingAgent.session, peer, sessionId);
                return existingAgent;
            }
            // 物理文件已不存在或已被删除，绝不能复用残留的僵尸 Agent
            this.delegate.onSessionReassigned?.(peer, '');
            sessionId = this.delegate.peerToSessionId(peer);
        }
        let cwd = this.workspace.resolveCwd(sessionId);
        await fsp.mkdir(cwd, { recursive: true });
        const defaultSel = this.modelSelector.getDefaultModelSelection();
        const provider = selectionRef.current?.provider || defaultSel.provider;
        const model = selectionRef.current?.model || defaultSel.model;
        // 确保 reasoningEffort 明确解析，防止 undefined 导致 DSH installModelSelection 清空思考档位
        let effort = selectionRef.current?.reasoningEffort || defaultSel.reasoningEffort;
        if (effort === undefined) {
            effort = await this.modelSelector.resolveDefaultEffort(provider, model);
        }
        if (effort !== undefined) {
            selectionRef.current = {
                provider,
                model,
                reasoningEffort: effort,
            };
            let state = this.persistence.getSessionState(peer);
            if (!state) {
                state = {
                    peer,
                    current_session_id: sessionId,
                    cleared_round: 0,
                    cleared_version: 1,
                    updated_at: Date.now(),
                };
            }
            if (!state.model_reasoning_effort) {
                state.model_provider = provider;
                state.model_name = model;
                state.model_reasoning_effort = effort;
                this.persistence.saveSessionState(state);
            }
        }
        const codingToolsEnabled = this.resolveCodingToolsEnabled(peer);
        const applyCodingToolsRestriction = (agentCtx, agent) => {
            const toolsSvc = agentCtx?.tools || (agentCtx?.get && agentCtx.get('tools'));
            if (toolsSvc && typeof toolsSvc.restrict === 'function') {
                const potential = ['bash', 'pwsh', 'read', 'write', 'edit', 'apply_patch'];
                // 0.2.2 的 restrict() 会对未知工具名整体报错（如 QQ 预设未启用 apply_patch），
                // 因此优先从当前 scope 的可限制名称集合中过滤，避免把未装载的工具名传进去。
                let known;
                try {
                    const view = typeof toolsSvc.view === 'function' ? toolsSvc.view(agent || agentCtx) : undefined;
                    const names = view?.restrictableNames;
                    if (names && typeof names[Symbol.iterator] === 'function') {
                        known = Array.from(names);
                    }
                }
                catch { }
                if (!known && Array.isArray(toolsSvc.names)) {
                    known = toolsSvc.names;
                }
                const deny = known
                    ? potential.filter((t) => known.includes(t))
                    : potential.filter((t) => (process.platform === 'win32' ? t !== 'bash' : t !== 'pwsh'));
                if (deny.length > 0) {
                    try {
                        toolsSvc.restrict({ deny });
                    }
                    catch (rErr) {
                        // 兜底：逐个工具裁剪，隔离个别未知名导致的整次 restrict 失败
                        for (const name of deny) {
                            try {
                                toolsSvc.restrict({ deny: [name] });
                            }
                            catch { }
                        }
                        this.ctx.logger?.('dsh-napcat-bridge')?.debug?.('[SessionAgentRunner] tools.restrict 执行告警:', rErr?.message);
                    }
                }
            }
        };
        const setupFn = (agentCtx, agent) => {
            if (typeof agentCtx?.on === 'function') {
                installModelSelection(agentCtx);
            }
            const presets = agentCtx?.get?.('agentPresets') || this.ctx.agentPresets;
            if (presets?.mount) {
                return presets
                    .mount(agentCtx, QQ_PRESET_ID)
                    .then(() => {
                    try { if (existsSync('D:/DSH/workspace/whaleOperations/.tmp/preset-debug.on')) appendFileSync('D:/DSH/workspace/whaleOperations/.tmp/preset-mount-debug.log', new Date().toISOString() + ' MOUNT OK peer=' + String(peer || '') + ' codingTools=' + codingToolsEnabled + '\n'); } catch { }
                    if (!codingToolsEnabled) {
                        applyCodingToolsRestriction(agentCtx, agent);
                    }
                    return undefined;
                })
                    .catch((err) => {
                    try { if (existsSync('D:/DSH/workspace/whaleOperations/.tmp/preset-debug.on')) appendFileSync('D:/DSH/workspace/whaleOperations/.tmp/preset-mount-debug.log', new Date().toISOString() + ' MOUNT FAIL peer=' + String(peer || '') + ' codingTools=' + codingToolsEnabled + ' err=' + (err?.stack || err?.message || String(err)) + '\n'); } catch { }
                    this.ctx.logger?.('dsh-napcat-bridge')?.debug?.('[SessionAgentRunner] mount preset qq-session failed, falling back:', err?.message);
                    const provider = this.ctx.napcatBridgeTools ||
                        this.ctx.root?.napcatBridgeTools;
                    provider?.registerTools?.(agentCtx);
                    if (!codingToolsEnabled) {
                        applyCodingToolsRestriction(agentCtx, agent);
                    }
                    return undefined;
                });
            }
            const provider = this.ctx.napcatBridgeTools ||
                this.ctx.root?.napcatBridgeTools;
            provider?.registerTools?.(agentCtx);
            if (!codingToolsEnabled) {
                applyCodingToolsRestriction(agentCtx, agent);
            }
            return undefined;
        };
        let handle;
        let isSessionLocked = false;
        let isResumed = false;
        // 3. 若该会话此前已持久化在磁盘上，优先通过 agents.resume 恢复会话（带锁冲突退避重试）
        if (typeof agents?.resume === 'function') {
            const delays = this.options?.retryDelays || [300, 600, 900];
            const maxRetries = delays.length;
            for (let attempt = 0; attempt < maxRetries; attempt++) {
                try {
                    handle = await agents.resume({
                        resumeSessionId: sessionId,
                        agentOptions: {
                            provider,
                            model,
                            ...(effort !== undefined ? { reasoningEffort: effort } : {}),
                        },
                        setup: setupFn,
                    });
                    isResumed = true;
                    break;
                }
                catch (err) {
                    const isOwnedError = err?.name === 'SessionAlreadyOwnedError' ||
                        err?.constructor?.name === 'SessionAlreadyOwnedError' ||
                        (typeof err?.message === 'string' &&
                            (err.message.includes('SessionAlreadyOwnedError') ||
                                err.message.includes('already has a live persistence owner') ||
                                err.message.includes('while it is live') ||
                                err.message.includes('already owned')));
                    if (isOwnedError) {
                        isSessionLocked = true;
                        this.ctx.logger?.('dsh-napcat-bridge')?.warn?.(`[SessionAgentRunner] 会话 ${sessionId} 正在被其他进程或控制台占用 (SessionAlreadyOwnedError)，正在进行第 ${attempt + 1}/${maxRetries} 次重试...`);
                        if (attempt < maxRetries - 1) {
                            await new Promise((res) => setTimeout(res, delays[attempt]));
                            continue;
                        }
                        throw new SessionAlreadyOwnedError(sessionId, `会话 ${sessionId} 当前正被其他控制台或任务占用（排他锁冲突），请稍后重试或在 Web 端切换其他会话以释放锁。`);
                    }
                    this.ctx.logger?.('dsh-napcat-bridge')?.debug?.(`[SessionAgentRunner] Resume session ${sessionId} 未命中或异常:`, err?.message);
                    break;
                }
            }
        }
        // 4. 若磁盘无历史记录或未恢复（且绝非持锁冲突状态），则创建全新的 session
        if (!handle && !isSessionLocked) {
            if (typeof agents?.create !== 'function') {
                throw new Error('agents.create is not available');
            }
            try {
                handle = await agents.create({
                    sessionId: sessionId,
                    agentOptions: {
                        provider,
                        model,
                        ...(effort !== undefined ? { reasoningEffort: effort } : {}),
                    },
                    meta: { cwd, agentPreset: QQ_PRESET_ID },
                    setup: setupFn,
                });
            }
            catch (createErr) {
                if (typeof createErr?.message === 'string' &&
                    (createErr.message.includes('already exists') || createErr.message.includes('already attached'))) {
                    const hash = generateSessionHash();
                    const parsed = parseSessionId(sessionId);
                    const fallbackSid = parsed
                        ? buildSessionId(parsed.isGroup ? `qq-group-${parsed.id}` : `qq-user-${parsed.id}`, parsed.round, parsed.version, hash)
                        : `${sessionId}-${hash}`;
                    this.ctx.logger?.('dsh-napcat-bridge')?.warn?.(`[SessionAgentRunner] 创建会话 ${sessionId} 遭遇宿主内存残留冲突 (${createErr.message})，自动切换短哈希防撞会话: ${fallbackSid}`);
                    sessionId = fallbackSid;
                    this.delegate.onSessionReassigned?.(peer, sessionId);
                    cwd = this.workspace.resolveCwd(sessionId);
                    await fsp.mkdir(cwd, { recursive: true });
                    handle = await agents.create({
                        sessionId: sessionId,
                        agentOptions: {
                            provider,
                            model,
                            ...(effort !== undefined ? { reasoningEffort: effort } : {}),
                        },
                        meta: { cwd, agentPreset: QQ_PRESET_ID },
                        setup: setupFn,
                    });
                }
                else {
                    throw createErr;
                }
            }
        }
        if (!handle) {
            throw new Error(`Failed to create or resume agent for session ${sessionId}`);
        }
        this.activeHandles.set(sessionId, handle);
        // CHK-04: 全新会话初始化权限模式
        if (!isResumed) {
            const targetPermission = this.resolveSessionPermission(peer);
            const permissionPresets = safeGetService(this.ctx, 'permissionPresets');
            if (permissionPresets && typeof permissionPresets.set === 'function') {
                try {
                    permissionPresets.set(handle.agent.session, targetPermission);
                }
                catch (permErr) {
                    this.ctx.logger?.('dsh-napcat-bridge')?.warn?.(`[SessionAgentRunner] 设置会话 ${sessionId} 权限预设 (${targetPermission}) 异常:`, permErr?.message);
                }
            }
        }
        if (isResumed) {
            this.markSessionPersisted(sessionId);
            this.clearPendingFirstTurn(sessionId);
        }
        else {
            // 全新创建的会话打入新建保护期，防止首轮交互完成落盘前被误判死亡
            this.markPendingFirstTurn(sessionId);
        }
        // 自动在 DSH workspaceRegistry 中登记单一 NapCat 顶级工作区并关联活跃会话
        await this.workspace.registerWorkspace(cwd, sessionId, 'NapCat');
        // 锁定会话标题，防止 LLM 自动总结覆盖
        this.updateSessionTitle(handle.agent.session, peer, sessionId);
        // 固化 agentPreset 投影至 session，确保冷重启恢复时绝不 fallback 至默认 coding 预设
        const presets = safeGetService(this.ctx, 'agentPresets');
        const sessionProjections = safeGetService(this.ctx, 'sessionProjections');
        let currentPreset;
        try {
            currentPreset = sessionProjections?.snapshot?.(handle.agent.session, ['agentPreset'])?.values
                ?.agentPreset;
        }
        catch { }
        if (currentPreset !== QQ_PRESET_ID) {
            if (presets?.select && typeof presets.select === 'function') {
                try {
                    await presets.select(handle.agent, QQ_PRESET_ID);
                }
                catch (selErr) {
                    this.ctx.logger?.('dsh-napcat-bridge')?.debug?.(`[SessionAgentRunner] presets.select(${sessionId}, ${QQ_PRESET_ID}) 忽略非致命异常:`, selErr?.message);
                    if (handle.agent.session?.append && typeof handle.agent.session.append === 'function') {
                        try {
                            handle.agent.session.append('agent-preset/selected', { agentPreset: QQ_PRESET_ID });
                        }
                        catch { }
                    }
                }
            }
            else if (handle.agent.session?.append && typeof handle.agent.session.append === 'function') {
                try {
                    handle.agent.session.append('agent-preset/selected', { agentPreset: QQ_PRESET_ID });
                }
                catch { }
            }
        }
        this.modelSelector.applySelectionToAgent(handle.agent, selectionRef.current);
        this.delegate.onClearPendingCleared?.(peer, sessionId);
        return handle.agent;
    }
    /**
     * 看图直投（11-27）：把本轮消息里带出的图（含历史/引用里那张）读成 image 内容块一起投，
     * 她就不用再靠 read_image 专门去看一眼。模型不声明支持图片、或读文件失败，
     * 一律退回纯文本，绝不把唤醒搞坏。
     */
    async buildInboundContentParts(agent, payload, promptText) {
        const config = this.getConfig() || {};
        if (config.vision_auto_attach === false) {
            return [{ type: 'text', text: promptText }];
        }
        const candidates = [];
        if (Array.isArray(payload?.images)) {
            for (const p of payload.images)
                candidates.push(p);
        }
        for (const p of extractImagePaths(promptText))
            candidates.push(p);
        if (candidates.length === 0) {
            return [{ type: 'text', text: promptText }];
        }
        const maxMb = Number(config.vision_max_image_mb);
        const maxImages = Number(config.vision_max_images);
        let parts = [];
        try {
            const selection = agent ? this.modelSelector.readAgentSelection(agent) : undefined;
            // 11-27 实测：官方账号那条（deepseek-account / DeepSeek Messages）吃不下用户消息里的
            // 图片块——一投就 TRANSPORT 失败，而且那张图留在会话历史里，之后每一轮重放都失败，
            // 整个会话永久卡死。所以按 provider 拉黑名单，默认就挡掉它。
            const blocked = String(config.vision_blocked_providers ?? 'deepseek-account')
                .split(',')
                .map((s) => s.trim().toLowerCase())
                .filter(Boolean);
            if (selection?.provider && blocked.includes(String(selection.provider).toLowerCase())) {
                return [{ type: 'text', text: promptText }];
            }
            parts = await buildImageParts(this.ctx, candidates, {
                provider: selection?.provider,
                model: selection?.model,
                maxImages: Number.isFinite(maxImages) && maxImages > 0 ? maxImages : undefined,
                maxBytes: Number.isFinite(maxMb) && maxMb > 0 ? Math.floor(maxMb * 1024 * 1024) : undefined,
                serviceGetter: safeGetService,
            });
        }
        catch {
            parts = [];
        }
        return composeUserContent(promptText, parts);
    }
    async dispatchWakeup(payload, options) {
        const isNoMessageWakeup = Boolean(payload.is_system) ||
            payload.trigger === 'poke' ||
            payload.trigger === 'scheduled' ||
            payload.trigger === 'internal_agent' ||
            (payload.trigger === 'proactive' && payload.sub_trigger === 'idle') ||
            (!payload.msg_id && !payload.from_user);
        if (isNoMessageWakeup && this.outboundBridge) {
            const isGroup = payload.peer.startsWith('group_') || payload.peer.startsWith('qq-group-');
            this.outboundBridge.trackInboundContext(payload.peer, {
                msg_id: undefined,
                from_user: '',
                is_group: isGroup,
                trigger: payload.trigger === 'poke' ? 'poke' : payload.trigger === 'scheduled' ? 'scheduled' : payload.trigger === 'internal_agent' ? 'direct' : 'idle',
            });
        }
        const agent = await this.getOrCreateAgent(payload.peer);
        const sessionId = agent.session?.id || this.delegate.peerToSessionId(payload.peer);
        // 仅当唤醒来源是真实 QQ 发送者（消息 / 戳一戳）时才允许用 from_name 更新私聊标题。
        // 系统触发器（scheduled / proactive / internal_agent）的 from_name 是系统身份
        // 「系统定时任务」「协同 Agent」等，若写入标题会把私聊永久改名成系统身份。
        if (!payload.is_system &&
            payload.from_name &&
            REAL_SENDER_TRIGGERS.has(String(payload.trigger)) &&
            isUserPeer(payload.peer)) {
            this.updateSessionTitle(agent.session, payload.peer, sessionId, payload.from_name);
        }
        const promptText = payload.is_system && payload.system_event
            ? formatSystemEventPrompt(payload.system_event)
            : formatWakeupPrompt(payload, { bufferSize: this.getConfig()?.proactive_buffer_size });
        // 11-27 看图直投：消息里带的图（含历史/引用里那张）读成 image 内容块一起投，
        // 她就不用再靠 read_image 专门去看一眼。模型不声明支持图片、或读文件失败，
        // 一律退回纯文本，绝不把唤醒搞坏。
        const contentParts = await this.buildInboundContentParts(agent, payload, promptText);
        const userMsg = createUserMessage({
            content: contentParts,
            source: { kind: 'user' },
        });
        // 审批「本轮唤醒者」登记：只登记真实 QQ 发送者唤醒（系统触发返回 null）。
        // 必须在 followup/steer 之前登记——followup 可能同步 append turn/start。
        const wakeupInitiator = payload.is_system
            ? null
            : resolveWakeupInitiator(payload.trigger, payload.from_user);
        if (wakeupInitiator) {
            this.turnInitiatorTracker?.expect(userMsg?.id, sessionId, wakeupInitiator);
        }
        if (isNoMessageWakeup && this.outboundBridge && userMsg?.id) {
            const isGroup = payload.peer.startsWith('group_') || payload.peer.startsWith('qq-group-');
            this.outboundBridge.trackPendingMessage?.(userMsg.id, payload.peer, {
                msg_id: undefined,
                from_user: '',
                is_group: isGroup,
                trigger: payload.trigger === 'poke' ? 'poke' : payload.trigger === 'scheduled' ? 'scheduled' : payload.trigger === 'internal_agent' ? 'direct' : 'idle',
            });
        }
        this.markSessionBusy(sessionId, true);
        try {
            options?.onMessageCreated?.(userMsg);
            const isAgentRunning = agent.status === 'running';
            const behavior = this.resolveNewMessageBehavior();
            if (isAgentRunning && behavior === 'steer' && typeof agent.steer === 'function') {
                agent.steer(userMsg);
            }
            else {
                agent.followup(userMsg);
            }
            return userMsg;
        }
        finally {
            this.markSessionBusy(sessionId, false);
            // 若此时物理磁盘已完成写入落盘，解除新建保护期
            if (this.persistence.isSessionPhysicallyPresent(sessionId)) {
                this.clearPendingFirstTurn(sessionId);
                this.markSessionPersisted(sessionId);
            }
        }
    }
    async dispose() {
        const sc = this.ctx.get?.('sessionController') || this.ctx.sessionController;
        if (sc && sc.prompt?.__dsh_napcat_guarded) {
            sc.prompt = sc.prompt.__originalPrompt;
        }
        for (const [id, handle] of this.activeHandles.entries()) {
            try {
                await handle.dispose();
            }
            catch (err) {
                this.ctx.logger?.('dsh-napcat-bridge')?.warn?.(`[SessionAgentRunner] 销毁 Agent ${id} 失败:`, err);
            }
        }
        this.activeHandles.clear();
        this.pendingFirstTurnSessions.clear();
        this.persistedSessions.clear();
        this.peerNames.clear();
        this.busySessions.clear();
    }
}
//# sourceMappingURL=agent-runner.js.map