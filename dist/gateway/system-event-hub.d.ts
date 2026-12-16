/**
 * dsh-napcat-bridge: 系统内部事件与统一唤醒中枢 (SystemEventHub)
 *
 * 核心职责：
 * 1. 统一管理各类非外部用户输入的系统事件（定时任务、跨 Agent 协同 IPC、潜水唤醒、主动关注聚合、通知合成）；
 * 2. 贯彻“标题防污染铁律 (Zero Pseudo-Name)”：严禁在系统事件 Payload 中携带任何假借的用户昵称（如“系统定时任务”、“协同 Agent”）；
 * 3. 贯彻“零特权审批铁律 (Strict Null Initiator)”：系统事件发起人锁定为 null，严禁借壳提权；
 * 4. 统一提示词标准排版骨架：双换行分段、中文冒号标题、原本精心打磨的行为引导 100% 完整保留并置底；
 * 5. 自动化出站合成上下文追踪 (Synthetic Inbound Context) 与对齐。
 */
import type { SessionManager } from './session.js';
import type { OutboundBridgeLike } from './session/types.js';
import type { SystemWakeupEvent, ScheduledTaskEvent, AgentIpcEvent, ProactiveLurkEvent, ProactivePollingEvent, SyntheticNoticeEvent } from '../types/system-event.js';
export declare function formatTimeOnly(timestamp: number): string;
/**
 * 格式化系统事件的标准提示词文本 (System Prompt Formatter)
 * 遵循统一骨架准则：
 * 1. 分词器友好：双换行分段，中文冒号标引；
 * 2. 近因效应：数据在前，全角括号包裹的行为引导置底；
 * 3. 引导文案原汁原味：完全保留既有打磨好的指令逻辑。
 */
export declare function formatSystemEventPrompt(event: SystemWakeupEvent): string;
export interface SystemEventHubOptions {
    sessionManager: SessionManager;
    outboundBridge?: OutboundBridgeLike;
    logger?: any;
}
export declare class SystemEventHub {
    private options;
    constructor(options: SystemEventHubOptions);
    /** 分发定时任务唤醒 */
    dispatchScheduledTask(event: Omit<ScheduledTaskEvent, 'kind'>, options?: {
        onMessageCreated?: (userMsg: any) => void;
    }): Promise<any>;
    /** 分发跨 Agent 协同消息 */
    dispatchAgentIpc(event: Omit<AgentIpcEvent, 'kind'>, options?: {
        onMessageCreated?: (userMsg: any) => void;
    }): Promise<any>;
    /** 分发群聊潜水超时冒泡唤醒 */
    dispatchProactiveLurk(event: Omit<ProactiveLurkEvent, 'kind'>, options?: {
        onMessageCreated?: (userMsg: any) => void;
    }): Promise<any>;
    /** 分发群聊主动关注聚合唤醒 */
    dispatchProactivePolling(event: Omit<ProactivePollingEvent, 'kind'>, options?: {
        onMessageCreated?: (userMsg: any) => void;
    }): Promise<any>;
    /** 分发通知类合成唤醒 (如戳一戳) */
    dispatchSyntheticNotice(event: Omit<SyntheticNoticeEvent, 'kind'>, options?: {
        onMessageCreated?: (userMsg: any) => void;
    }): Promise<any>;
    /**
     * 底层统一分发收敛核心
     */
    dispatchSystemEvent(event: SystemWakeupEvent, options?: {
        onMessageCreated?: (userMsg: any) => void;
    }): Promise<any>;
}
