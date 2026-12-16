/**
 * dsh-napcat-bridge: Session 路由与 CWD 隔离映射模块 (Facade)
 * 组装子模块：IdResolver、WorkspaceManager、PersistenceManager、ModelSelector 与 AgentRunner。
 * 保持所有旧有导出与方法签名 100% 向后兼容。
 */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent, AgentHandle } from '@deepseek-ai/dsh-agent';
import type { MessageDatabase } from '../storage/database.js';
import type { WakeupPayload } from '../types/index.js';
import type { TurnInitiatorTracker } from '../approval/turn-initiator.js';
import { encodeSegment } from '../utils/path.js';
export { RemoteError, SessionAlreadyOwnedError, type ParsedSessionId, type OutboundBridgeLike } from './session/types.js';
export { parseSessionId, generateSessionHash, findSmallestAvailableVersion, buildSessionId, formatSessionTitle, extractNameFromSessionTitle, formatWakeupPrompt, isQQSession, } from './session/id-resolver.js';
export { encodeSegment };
export { formatExternalPrompt } from './session/id-resolver.js';
import type { SystemEventHub } from './system-event-hub.js';
export { SystemEventHub };
import { type OutboundBridgeLike, type SessionManagerOptions } from './session/types.js';
import type { ModelSelectionRef, SelectionLike } from './session/model-selector.js';
export declare class SessionManager {
    private readonly ctx;
    private readonly db?;
    private readonly options?;
    private peerCurrentSessionId;
    private clearedVersions;
    private pendingClearedSessionId;
    private deletedSessionIds;
    private readonly workspace;
    private readonly persistence;
    private readonly modelSelector;
    private readonly agentRunner;
    constructor(ctx: Context, dshHome?: string, db?: MessageDatabase | undefined, options?: SessionManagerOptions | undefined);
    handleExternalSessionRemoved(sessionId: string): void;
    private loadStateFromDb;
    setOutboundBridge(bridge: OutboundBridgeLike): void;
    getOutboundBridge(): OutboundBridgeLike | undefined;
    setTurnInitiatorTracker(tracker: TurnInitiatorTracker | undefined): void;
    getTurnInitiatorTracker(): TurnInitiatorTracker | undefined;
    private systemEventHub?;
    setSystemEventHub(hub: SystemEventHub | undefined): void;
    getSystemEventHub(): SystemEventHub | undefined;
    getActiveTurn(peer: string): number | undefined;
    getDshHome(): string;
    resolveCwd(_peerOrSessionId?: string): string;
    registerWorkspace(cwd: string, sessionId?: string, title?: string): Promise<void>;
    isSessionArchived(sessionId: string): boolean;
    isSessionPhysicallyPresent(sessionId: string): boolean;
    isSessionZombie(sessionId: string): boolean;
    isSessionActiveOrPresent(sessionId: string): boolean;
    isSessionPhysicallyPresentAsync(sessionId: string): Promise<boolean>;
    getHostDefaultModelSelection(): SelectionLike;
    resolveDefaultEffort(provider: string, model: string): Promise<string | undefined>;
    getNapcatDefaultModel(): SelectionLike;
    setNapcatDefaultModel(provider: string, model: string, reasoningEffort?: any): void;
    getDefaultModelSelection(): SelectionLike;
    getOrCreateSelectionRef(sessionId: string): ModelSelectionRef;
    /**
     * 把插件视角的模型选择同步到指定 live Agent（0.2.2：agent.model.select）。
     * @returns 是否真正发起了切换。
     */
    applySelectionToAgent(agent: any, selection?: SelectionLike): boolean;
    /**
     * 把模型选择同步到全部 live 的 QQ 会话 Agent（不触碰离线会话）。
     * @returns 实际发起切换的 Agent 数量。
     */
    syncModelSelectionToLiveAgents(selection?: SelectionLike): number;
    setModelSelection(sessionId: string, provider: string, model: string, reasoningEffort?: any, persistDb?: boolean): void;
    getModelSelection(sessionId: string): SelectionLike | undefined;
    getAllQQSessionIds(): string[];
    getActiveSessionIds(): string[];
    getSessionDisplayName(sessionId: string): string | undefined;
    guardSessionController(sc?: any): void;
    hasActiveHandle(sessionId: string): boolean;
    getActiveHandle(sessionId: string): AgentHandle | undefined;
    releaseActiveHandle(sessionId: string): Promise<void>;
    markSessionBusy(sessionId: string, busy: boolean): void;
    isSessionBusy(sessionId: string): boolean;
    isBusy(peerOrSessionId: string): boolean;
    setPeerName(peer: string, name: string): void;
    getPeerName(peer: string): string | undefined;
    /**
     * 确保 peer 的显示名称已解析（优先缓存/持久化，缺失时通过 NapCat 查询群信息或用户资料）。
     * 供内部主动创建会话（create_target_agent / send_agent_message）在首次建会话前预热标题。
     */
    ensurePeerName(peer: string): Promise<string | undefined>;
    isQQSession(sessionId: string): boolean;
    getAgent(peerOrSessionId: string): Agent | undefined;
    updateSessionTitle(session: any, peer: string, sessionId: string, name?: string): void;
    getActiveHandleKeys(): IterableIterator<string>;
    getOrCreateAgent(peerOrSessionId: string): Promise<Agent>;
    formatWakeupPrompt(payload: WakeupPayload): string;
    dispatchWakeup(payload: WakeupPayload, options?: {
        onMessageCreated?: (userMsg: any) => void;
    }): Promise<any>;
    /**
     * 内部通讯落库（幂等）：sender_name='内部通讯'、source='agent'、self=0，
     * 并提供 user_id='agent:<来源SessionID>' 以便按身份检索。
     * 落库失败绝不影响消息投递主链路。
     */
    private persistInternalMessages;
    sessionIdToPeer(sessionId: string): string;
    peerToSessionId(peer: string): string;
    markSessionCleared(peerOrSessionId: string): string;
    listPeerSessionIds(peer: string): string[];
    resumeSession(peer: string, sessionId: string): boolean;
    dispose(): Promise<void>;
}
