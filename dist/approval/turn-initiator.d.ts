/**
 * dsh-napcat-bridge: 审批「本轮唤醒者」追踪器
 *
 * 语义（严格本轮）：审批申请人必须是**开启当前 agent 轮次**的那条真实 QQ 唤醒消息的发送者。
 * - 唤醒下发时登记 `userMsg.id → { sessionId, userId }`；
 * - 通过官方 `session/event` 观察 `turn/start` / `user/message` / `turn/end`；
 * - 只有本轮**首个真实用户输入**能绑定发起人，后续 steer 插话/群友刷屏绝不覆盖；
 * - `turn/end` 立即清除，保证下一轮开始前审批严格 Fail-Closed。
 *
 * 与旧「最近唤醒者」相比，排队多轮唤醒时各轮独立归属，不会串轮。
 */
/**
 * 计算唤醒发起人 QQ 号：
 * - 真实 QQ 发送者唤醒 → 返回其 QQ 号；
 * - 系统触发 / 非数字身份（内部 SessionId、'agent'、'system' 等）→ 返回 null。
 */
export declare function resolveWakeupInitiator(trigger: string | undefined | null, fromUser: string | number | undefined | null): string | null;
/** 一条已下发但尚未进入 session 日志的唤醒登记。 */
export interface TurnInitiatorExpectation {
    sessionId: string;
    userId: string;
}
export interface TurnInitiatorTrackerOptions {
    /** 待确认登记上限，防止被取消的唤醒无限累积。默认 256。 */
    maxExpectations?: number;
}
/** session/event 的最小结构依赖（避免与本模块无关的官方类型耦合）。 */
interface SessionLike {
    id?: string;
}
interface SessionEventLike {
    type?: string;
    data?: unknown;
}
/**
 * 追踪每个 QQ 会话「当前轮次」的唤醒发起人。
 *
 * 使用方：
 * - `SessionAgentRunner.dispatchWakeup` 在消息入队前调用 {@link expect}；
 * - 插件根 Context 把 `session/event` 转发给 {@link observe}；
 * - 审批 waterfall 用 {@link getInitiator} 取本轮申请人。
 */
export declare class TurnInitiatorTracker {
    private readonly expectations;
    /** sessionId → 当前轮次发起人 QQ */
    private readonly initiators;
    /** 已开启且尚未消费「本轮首个真实用户输入」的会话 */
    private readonly awaitingTurnInput;
    private readonly maxExpectations;
    constructor(options?: TurnInitiatorTrackerOptions);
    /**
     * 登记一条即将下发的唤醒消息。仅真实 QQ 发送者的唤醒应被登记。
     * @returns 是否登记成功（非法输入一律忽略，保持 Fail-Closed）。
     */
    expect(messageId: string | undefined | null, sessionId: string | undefined | null, userId: string | undefined | null): boolean;
    /**
     * 观察官方 session 事件，维护「本轮发起人」状态机。
     * 该方法必须保持同步且绝不抛错（由 session 观察者容器兜底）。
     */
    observe(session: SessionLike | undefined | null, event: SessionEventLike | undefined | null): void;
    /** 取某会话当前轮次的唤醒发起人 QQ；无归属时返回 undefined（调用方必须 Fail-Closed）。 */
    getInitiator(sessionId: string | undefined | null): string | undefined;
    /** 清空全部跟踪状态（插件卸载时使用）。 */
    clear(): void;
    /** 待确认唤醒登记数（诊断与契约测试用）。 */
    get pendingCount(): number;
}
export {};
