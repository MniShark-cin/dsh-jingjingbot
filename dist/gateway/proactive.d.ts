/**
 * dsh-napcat-bridge: 群聊主动回复管理器 (Proactive Manager)
 * 管理群聊滑动窗口消息队列、Per-Group 观测计时重置、潜水超时定时巡检、夜间免打扰与已审阅标记流转。
 */
import type { BridgePluginConfig, WakeupPayload } from '../types/index.js';
import type { SystemEventHub } from './system-event-hub.js';
export interface WindowGroupMessage {
    timestamp: number;
    from_user: string;
    from_name: string;
    content: string;
    msg_id?: number;
    replied: boolean;
    isTextOnly?: boolean;
}
export type BufferedGroupMessage = WindowGroupMessage;
export interface ProactiveCheckOptions {
    config: BridgePluginConfig;
    dispatchWakeup?: (payload: WakeupPayload) => Promise<void>;
    systemEventHub?: SystemEventHub;
    isSessionBusy?: (peer: string) => boolean;
    now?: number;
    knownPeers?: () => string[];
}
export type IdleCheckOptions = ProactiveCheckOptions;
export declare class ProactiveManager {
    private humanMessageTimes;
    private lastProactiveTimes;
    private idleTriggered;
    private windowMessages;
    private timer;
    /**
     * 记录群聊接收到人类消息（self: 0）的时间戳
     * 收到新人类发言时，自动重置潜水单周期防死循环标记
     */
    recordHumanMessage(peer: string, timestamp?: number): void;
    /**
     * 收集并存入群聊普通消息到滑动窗口队列
     * 滑动窗口常驻维护（与主动回复总开关解耦），为被动唤醒与主动回复共同提供短程上下文。
     */
    recordGroupMessage(peer: string, msg: Omit<WindowGroupMessage, 'replied'>, config: BridgePluginConfig): void;
    /**
     * 获取某群当前滑动窗口中的未回复消息快照
     */
    getUnrepliedMessages(peer: string): WindowGroupMessage[];
    /**
     * 记录发生了一次即时直接唤醒 (如 @、戳一戳、引用)
     * 顺延/重置该群的主动回复观测计时；
     * 将滑动窗口中此前所有未回复消息原子标记为 replied: true（已读消费，防止幽灵重复打扰）；
     * 并将直接唤醒消息标记为 replied: true 存入滑动窗口。
     */
    recordDirectWakeup(peer: string, timestamp?: number, msg?: {
        from_user: string;
        from_name: string;
        content: string;
        msg_id?: number;
    }, config?: BridgePluginConfig): void;
    /**
     * 获取某群当前滑动窗口中的消息列表
     */
    getWindowMessages(peer: string): WindowGroupMessage[];
    /**
     * 兼容方法：获取缓冲池消息
     */
    getBufferedMessages(peer: string): WindowGroupMessage[];
    /**
     * 清空某群消息队列
     */
    clearBufferedMessages(peer: string): void;
    /**
     * 获取某群最后一次人类消息的时间戳
     */
    getHumanMessageTime(peer: string): number | undefined;
    /**
     * 记录某群触发了一次主动回复并重置该群计时
     */
    recordProactiveReply(peer: string, timestamp?: number): void;
    /**
     * 判断某群当前是否处于主动回复冷却期（Cooldown）
     */
    isCooldown(peer: string, cooldownMins?: number, now?: number): boolean;
    /**
     * 判断当前时间是否处于夜间免打扰时段 (每日 23:00 ~ 08:00)
     */
    isNightDnd(now?: number): boolean;
    /**
     * 群聊主动回复与潜水超时集中巡检
     */
    checkProactiveGroups(options: ProactiveCheckOptions): Promise<void>;
    /**
     * 兼容方法：旧版潜水超时群聊集中巡检
     */
    checkIdleGroups(options: IdleCheckOptions): Promise<void>;
    /**
     * 启动后台主动回复巡检定时器（每隔 intervalMs 检查一次，默认 60 秒）
     */
    startChecker(getOptions: () => ProactiveCheckOptions, intervalMs?: number): void;
    /**
     * 兼容方法：启动后台潜水巡检定时器
     */
    startIdleChecker(getOptions: () => IdleCheckOptions, intervalMs?: number): void;
    /**
     * 停止后台巡检定时器
     */
    stopChecker(): void;
    /**
     * 兼容方法：停止潜水定时器
     */
    stopIdleChecker(): void;
    /**
     * 清理所有内存状态
     */
    dispose(): void;
}
