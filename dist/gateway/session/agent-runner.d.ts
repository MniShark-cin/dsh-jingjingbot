export declare function safeGetService(ctx: any, name: string): any;
export declare function parsePeerTarget(peer: string): {
    type: 'user' | 'group';
    id: string;
};
/** 判断名称是否为系统伪发送者名称（用于标题与昵称缓存的历史污染清理） */
export declare function isSystemSenderName(name: string | undefined): boolean;
import type { Context } from '@deepseek-ai/cordis';
import { type Agent, type AgentHandle } from '@deepseek-ai/dsh-agent';
import type { WakeupPayload } from '../../types/index.js';
import { TurnInitiatorTracker } from '../../approval/turn-initiator.js';
import { type OutboundBridgeLike, type SessionManagerOptions } from './types.js';
import type { SessionWorkspaceManager } from './workspace.js';
import type { SessionPersistenceManager } from './persistence.js';
import type { SessionModelSelector } from './model-selector.js';
export interface AgentRunnerDelegate {
    peerToSessionId(peer: string): string;
    sessionIdToPeer(sessionId: string): string;
    onSessionReassigned?(peer: string, newSessionId: string): void;
    onClearPendingCleared?(peer: string, sessionId: string): void;
    isSessionDeleted?(sessionId: string): boolean;
}
export declare class SessionAgentRunner {
    private readonly ctx;
    private readonly workspace;
    private readonly persistence;
    private readonly modelSelector;
    private readonly delegate;
    private readonly options?;
    /** 会话/群昵称持久化键（跨重启保留，避免标题退化为纯号码） */
    private static readonly PEER_NAMES_KEY;
    private activeHandles;
    private busySessions;
    private peerNames;
    private persistedSessions;
    private pendingFirstTurnSessions;
    private outboundBridge?;
    /** 审批「本轮唤醒者」追踪器（由插件根 Context 注入并订阅 session/event） */
    private turnInitiatorTracker?;
    constructor(ctx: Context, workspace: SessionWorkspaceManager, persistence: SessionPersistenceManager, modelSelector: SessionModelSelector, delegate: AgentRunnerDelegate, options?: SessionManagerOptions | undefined);
    getConfig(): any;
    private resolveNewMessageBehavior;
    private resolveSessionPermission;
    private resolveCodingToolsEnabled;
    setOutboundBridge(bridge: OutboundBridgeLike): void;
    getOutboundBridge(): OutboundBridgeLike | undefined;
    setTurnInitiatorTracker(tracker: TurnInitiatorTracker | undefined): void;
    getTurnInitiatorTracker(): TurnInitiatorTracker | undefined;
    getActiveTurn(peer: string): number | undefined;
    isPendingFirstTurn(sessionId: string): boolean;
    markPendingFirstTurn(sessionId: string): void;
    clearPendingFirstTurn(sessionId: string): void;
    markSessionPersistedIfPresent(sessionId: string): boolean;
    isSessionZombie(sessionId: string): boolean;
    markSessionPersisted(sessionId: string): void;
    setPeerName(peer: string, name: string): void;
    getPeerName(peer: string): string | undefined;
    /**
     * 确保 peer 名称已解析：优先内存/持久化缓存，缺失时通过 NapCat 查询群信息或用户资料。
     * 网络查询带超时，失败返回 undefined，绝不阻塞主链路。
     */
    resolvePeerName(peer: string, timeoutMs?: number): Promise<string | undefined>;
    private loadPeerNames;
    private persistPeerNames;
    private getSessionTitle;
    hasActiveHandle(sessionId: string): boolean;
    getActiveHandle(sessionId: string): AgentHandle | undefined;
    getActiveHandleKeys(): IterableIterator<string>;
    releaseActiveHandle(sessionId: string): Promise<void>;
    markSessionBusy(sessionId: string, busy: boolean): void;
    isSessionBusy(sessionId: string): boolean;
    getAgent(peerOrSessionId: string): Agent | undefined;
    /**
     * 拦截 Web UI 发送消息 (sessionController.prompt)：
     * 当 QQ 会话处于活跃状态或独占持有时，强制拒绝并返回只读提示
     */
    guardSessionController(sc?: any): void;
    updateSessionTitle(session: any, peer: string, sessionId: string, name?: string): void;
    getOrCreateAgent(peerOrSessionId: string): Promise<Agent>;
    dispatchWakeup(payload: WakeupPayload, options?: {
        onMessageCreated?: (userMsg: any) => void;
    }): Promise<any>;
    dispose(): Promise<void>;
}
