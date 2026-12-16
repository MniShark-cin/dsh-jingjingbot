/**
 * dsh-napcat-bridge: 模型选择与推理链深度 (reasoningEffort) 调度模块
 * 负责与 DSH LLM 服务交互、维护会话级 (Per-Session) 与 NapCat 插件默认模型选择。
 *
 * DSH 0.2.2-rc.3 起，Agent 的真实模型选择由 `agent.model`（AgentModel + Session
 * modelSelection 投影）承载；本模块维护「NapCat 插件视角」的选择，并在需要时通过
 * `agent.model.select()` 同步到 live Agent，读取时以 `agent.model.current()` 为准。
 */
import type { Context } from '@deepseek-ai/cordis';
import type { SessionPersistenceManager } from './persistence.js';
/** 插件视角的模型选择（结构与 DSH ModelSelection 兼容，effort 保持宽松类型） */
export interface SelectionLike {
    provider: string;
    model: string;
    reasoningEffort?: any;
}
/**
 * 会话级可变选择。
 * - `current`：NapCat 视角下该会话应使用的模型；
 * - `assembled`：历史兼容字段，DSH 0.2.2 不再读取，保留以避免旧调用方断链。
 */
export interface ModelSelectionRef {
    current: SelectionLike | undefined;
    assembled?: SelectionLike | undefined;
}
export declare class SessionModelSelector {
    private readonly ctx?;
    private readonly persistence?;
    private selectionMap;
    private napcatDefaultModel?;
    constructor(ctx?: Context | undefined, persistence?: SessionPersistenceManager | undefined);
    /**
     * 读取 live Agent 上 DSH 认可的真实当前选择（0.2.2：agent.model.current()）。
     */
    readAgentSelection(agent: any): SelectionLike | undefined;
    /**
     * 把插件记录的选择写入 live Agent（0.2.2：agent.model.select()）。
     * @returns 是否真正发起了切换（选择未变化或无可用 Agent 时返回 false）。
     */
    applySelectionToAgent(agent: any, selection?: SelectionLike): boolean;
    private resolveLiveAgent;
    /**
     * 将选择同步到所有 live 的 QQ 会话 Agent，避免为离线会话逐个 resume。
     * @returns 实际发起切换的 Agent 数量。
     */
    syncLiveAgents(selection?: SelectionLike): number;
    /** 读取会话当前选择：优先插件记录，其次 live Agent，最后回退默认值。 */
    getModelSelection(sessionId: string): SelectionLike | undefined;
    loadState(records: any[]): void;
    /**
     * 获取 DSH 宿主全局默认模型 (跟随 agentDefaultModel)
     */
    getHostDefaultModelSelection(): SelectionLike;
    /**
     * 动态解析指定模型的默认思考档位 (若模型不支持思考则返回 undefined)
     */
    resolveDefaultEffort(provider: string, model: string): Promise<string | undefined>;
    /**
     * 获取 NapCat 插件全局默认模型 (优先使用插件配置，否则回退到宿主默认)
     */
    getNapcatDefaultModel(): SelectionLike;
    /**
     * 设置 NapCat 插件全局默认模型，并批量联动同步已知的所有 QQ 会话
     */
    setNapcatDefaultModel(provider: string, model: string, reasoningEffort?: any, activeSessionIds?: string[]): void;
    getDefaultModelSelection(): SelectionLike;
    getOrCreateSelectionRef(sessionId: string): ModelSelectionRef;
    setModelSelection(sessionId: string, provider: string, model: string, reasoningEffort?: any, peer?: string, persistDb?: boolean): void;
    getTrackedSessionIds(): string[];
    clear(): void;
}
