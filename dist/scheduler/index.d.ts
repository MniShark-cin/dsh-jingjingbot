/**
 * dsh-napcat-bridge: 定时任务与周期调度引擎 (Task Scheduler Engine)
 * 负责任务的 Fail-Fast 校验、夜间 DND 拦截、生命周期持久化与精准唤醒分发。
 */
import type { MessageDatabase } from '../storage/database.js';
import type { SystemEventHub } from '../gateway/system-event-hub.js';
import type { BridgePluginConfig, ScheduledTaskType, RecurringRule, ScheduleTaskParams, ScheduleTaskResult, ManageScheduledTasksParams, ManageScheduledTasksResult, WakeupPayload } from '../types/index.js';
export declare const MIN_DELAY_SECONDS = 10;
export declare const MAX_PENDING_TASKS_PER_PEER = 5;
/** Node.js setTimeout 延迟上限为 32 位有符号整型 (2^31 - 1, 约 24.855 天) */
export declare const MAX_SAFE_TIMEOUT_MS = 2147483647;
export interface TaskSchedulerOptions {
    db: MessageDatabase;
    dispatchWakeup?: (payload: WakeupPayload) => Promise<void>;
    systemEventHub?: SystemEventHub;
    configGetter?: () => BridgePluginConfig;
    logger?: any;
}
export declare function formatRuleDescription(task: {
    type: ScheduledTaskType;
    recurring_rule?: RecurringRule | null;
    delay_seconds?: number;
}): string;
export declare class TaskScheduler {
    private db;
    private dispatchWakeup?;
    private systemEventHub?;
    private configGetter;
    private logger;
    private timers;
    private sweepTimer;
    private isDisposed;
    constructor(options: TaskSchedulerOptions);
    /**
     * 启动调度器：从数据库恢复所有 pending 任务并挂载定时器
     */
    start(): void;
    private sweepDueTasks;
    /**
     * 判断目标是否处于群聊夜间免打扰时段 (23:00 ~ 08:00)
     */
    private isNightDnd;
    /**
     * 计算周期任务的下一次触发时间戳
     */
    computeNextRunAt(rule: RecurringRule, fromTimestamp?: number): number;
    /**
     * 校验任务时间与夜间免打扰 Fail-Fast
     */
    private validateTaskTime;
    /**
     * 创建并排期任务
     */
    scheduleTask(params: ScheduleTaskParams & {
        peer: string;
        creator?: string;
        now?: number;
    }): Promise<ScheduleTaskResult>;
    /**
     * 任务管理 (list, cancel, update)
     */
    manageTasks(params: ManageScheduledTasksParams & {
        peer: string;
        now?: number;
    }): Promise<ManageScheduledTasksResult>;
    /**
     * 挂载计时器
     */
    private armTimer;
    private clearTimer;
    /**
     * 触发执行任务
     */
    private triggerTask;
    /**
     * 释放资源与定时器
     */
    dispose(): void;
}
