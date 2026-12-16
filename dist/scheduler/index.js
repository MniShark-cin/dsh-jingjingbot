/**
 * dsh-napcat-bridge: 定时任务与周期调度引擎 (Task Scheduler Engine)
 * 负责任务的 Fail-Fast 校验、夜间 DND 拦截、生命周期持久化与精准唤醒分发。
 */
import { formatDateTime } from '../storage/database.js';
export const MIN_DELAY_SECONDS = 10;
export const MAX_PENDING_TASKS_PER_PEER = 5;
/** Node.js setTimeout 延迟上限为 32 位有符号整型 (2^31 - 1, 约 24.855 天) */
export const MAX_SAFE_TIMEOUT_MS = 2147483647;
export function formatRuleDescription(task) {
    if (task.type === 'once') {
        return '单次任务';
    }
    const rule = task.recurring_rule;
    if (!rule)
        return '周期任务';
    const time = rule.time_of_day || '09:00';
    switch (rule.frequency) {
        case 'daily':
            return `每天 ${time}`;
        case 'weekdays':
            return `工作日 (周一至周五) ${time}`;
        case 'weekends':
            return `周末 (周六周日) ${time}`;
        case 'custom': {
            const days = (rule.days_of_week || []).map((d) => {
                const map = { 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '日' };
                return `周${map[d] || d}`;
            });
            return `${days.join('、')} ${time}`;
        }
        default:
            return `周期任务 (${time})`;
    }
}
export class TaskScheduler {
    db;
    dispatchWakeup;
    systemEventHub;
    configGetter;
    logger;
    timers = new Map();
    sweepTimer = null;
    isDisposed = false;
    constructor(options) {
        this.db = options.db;
        this.dispatchWakeup = options.dispatchWakeup;
        this.systemEventHub = options.systemEventHub;
        this.configGetter = options.configGetter || (() => ({}));
        this.logger = options.logger || console;
    }
    /**
     * 启动调度器：从数据库恢复所有 pending 任务并挂载定时器
     */
    start() {
        if (this.isDisposed)
            return;
        const pendingTasks = this.db.getPendingScheduledTasks(Number.MAX_SAFE_INTEGER);
        for (const task of pendingTasks) {
            this.armTimer(task);
        }
        // 60秒巡检兜底，防止系统休眠或进程时钟漂移
        this.sweepTimer = setInterval(() => {
            try {
                this.sweepDueTasks();
            }
            catch (err) {
                this.logger?.error?.('[TaskScheduler] 巡检定时任务失败:', err);
            }
        }, 60 * 1000);
    }
    sweepDueTasks() {
        if (this.isDisposed)
            return;
        const now = Date.now();
        const dueTasks = this.db.getPendingScheduledTasks(now);
        for (const task of dueTasks) {
            if (!this.timers.has(task.id)) {
                this.armTimer(task);
            }
        }
    }
    /**
     * 判断目标是否处于群聊夜间免打扰时段 (23:00 ~ 08:00)
     */
    isNightDnd(timestamp) {
        const d = new Date(timestamp);
        const hour = d.getHours();
        return hour >= 23 || hour < 8;
    }
    /**
     * 计算周期任务的下一次触发时间戳
     */
    computeNextRunAt(rule, fromTimestamp = Date.now()) {
        if (!rule || typeof rule !== 'object')
            throw new Error('周期任务缺少有效的重复规则');
        const timeOfDay = rule.time_of_day || '09:00';
        const timeMatch = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(timeOfDay));
        if (!timeMatch)
            throw new Error(`周期任务时间格式无效: ${timeOfDay}`);
        const targetHour = Number(timeMatch[1]);
        const targetMinute = Number(timeMatch[2]);
        if (!['daily', 'weekdays', 'weekends', 'custom'].includes(rule.frequency))
            throw new Error(`不支持的周期频率: ${rule.frequency}`);
        let selectedDays = null;
        if (rule.frequency === 'custom') {
            const days = rule.days_of_week;
            if (!Array.isArray(days) || days.length === 0 || !days.every((d) => Number.isInteger(d) && d >= 1 && d <= 7))
                throw new Error('自定义周期需要至少一个 1 到 7 的有效星期');
            selectedDays = new Set(days);
        }
        const baseDate = new Date(fromTimestamp);
        // 探查未来最多 14 天
        for (let dayOffset = 0; dayOffset <= 14; dayOffset++) {
            const candidate = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + dayOffset, targetHour, targetMinute, 0, 0);
            const candidateTime = candidate.getTime();
            if (candidateTime <= fromTimestamp) {
                continue;
            }
            const dayOfWeek = candidate.getDay(); // 0 is Sunday, 1 is Monday ... 6 is Saturday
            const isoDayOfWeek = dayOfWeek === 0 ? 7 : dayOfWeek; // 1=Mon ... 7=Sun
            if (rule.frequency === 'daily') {
                return candidateTime;
            }
            else if (rule.frequency === 'weekdays') {
                if (isoDayOfWeek >= 1 && isoDayOfWeek <= 5) {
                    return candidateTime;
                }
            }
            else if (rule.frequency === 'weekends') {
                if (isoDayOfWeek === 6 || isoDayOfWeek === 7) {
                    return candidateTime;
                }
            }
            else if (rule.frequency === 'custom' && selectedDays.has(isoDayOfWeek)) {
                return candidateTime;
            }
        }
        throw new Error('周期任务规则无法匹配未来的执行时间');
    }
    /**
     * 校验任务时间与夜间免打扰 Fail-Fast
     */
    validateTaskTime(nextRunAt, peer, isRecurring, now = Date.now()) {
        const deltaSeconds = Math.round((nextRunAt - now) / 1000);
        if (!isRecurring) {
            if (deltaSeconds < MIN_DELAY_SECONDS) {
                throw new Error(`定时任务执行延迟时间不能少于 ${MIN_DELAY_SECONDS} 秒（当前为 ${deltaSeconds} 秒）。`);
            }
        }
        else {
            if (deltaSeconds < 0) {
                throw new Error(`周期任务下次执行时间必须在当前时间之后。`);
            }
        }
        // 夜间免打扰 (DND) 拦截：仅针对群聊且开启配置生效
        const isGroup = peer.startsWith('group_') || peer.startsWith('qq-group-');
        const config = this.configGetter();
        if (isGroup && config.proactive_night_dnd !== false) {
            if (this.isNightDnd(nextRunAt)) {
                const timeStr = formatDateTime(nextRunAt);
                throw new Error(`创建失败：目标执行时间 ${timeStr} 处于群聊夜间免打扰时段 (23:00 ~ 08:00)。请将执行时间调整在白天时段（08:00 之后），或向用户解释原因。`);
            }
        }
    }
    /**
     * 创建并排期任务
     */
    async scheduleTask(params) {
        const now = params.now ?? Date.now();
        const peer = params.peer;
        const creator = params.creator || 'self';
        if (!params.prompt || !params.prompt.trim()) {
            throw new Error('创建定时任务必须提供非空的 prompt 说明。');
        }
        // 配额校验
        const pendingTasks = this.db.listScheduledTasks(peer, 'pending');
        if (pendingTasks.length >= MAX_PENDING_TASKS_PER_PEER) {
            throw new Error(`当前会话的待执行任务数量已达上限 (${MAX_PENDING_TASKS_PER_PEER} 个)，无法创建新任务。请先调用 manage_scheduled_tasks 取消不需要的旧任务。`);
        }
        const isRecurring = Boolean(params.recurring);
        let nextRunAt;
        if (params.delay_seconds !== undefined && params.delay_seconds !== null) {
            nextRunAt = now + Math.round(Number(params.delay_seconds) * 1000);
        }
        else if (params.execute_at) {
            const parsed = Date.parse(params.execute_at);
            if (Number.isNaN(parsed)) {
                throw new Error(`无法识别的时间格式: ${params.execute_at}，请使用 YYYY-MM-DD HH:mm:ss 或 ISO 格式。`);
            }
            nextRunAt = parsed;
        }
        else if (isRecurring && params.recurring) {
            nextRunAt = this.computeNextRunAt(params.recurring, now);
        }
        else {
            throw new Error('创建单次任务时，必须提供 delay_seconds 或 execute_at 之一。');
        }
        this.validateTaskTime(nextRunAt, peer, isRecurring, now);
        const taskId = `task_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const taskRecord = {
            id: taskId,
            peer,
            creator,
            prompt: params.prompt.trim(),
            type: isRecurring ? 'recurring' : 'once',
            recurring_rule: params.recurring || null,
            next_run_at: nextRunAt,
            status: 'pending',
            created_at: now,
            updated_at: now,
        };
        this.db.createScheduledTask(taskRecord);
        this.armTimer(taskRecord);
        const ruleDesc = formatRuleDescription(taskRecord);
        return {
            success: true,
            task_id: taskId,
            next_run_at: nextRunAt,
            formatted_next_run: formatDateTime(nextRunAt),
            rule_description: ruleDesc,
        };
    }
    /**
     * 任务管理 (list, cancel, update)
     */
    async manageTasks(params) {
        const { action, peer } = params;
        const now = params.now ?? Date.now();
        if (action === 'list') {
            const pendingList = this.db.listScheduledTasks(peer, 'pending');
            const summaries = pendingList.map((t) => ({
                id: t.id,
                peer: t.peer,
                creator: t.creator,
                prompt: t.prompt,
                type: t.type,
                next_run_at: t.next_run_at,
                formatted_next_run: formatDateTime(t.next_run_at),
                rule_description: formatRuleDescription(t),
                status: t.status,
            }));
            return {
                success: true,
                action: 'list',
                tasks: summaries,
            };
        }
        if (action === 'cancel') {
            if (!params.task_id) {
                throw new Error('执行 cancel 操作必须提供 task_id。');
            }
            const existing = this.db.getScheduledTask(params.task_id);
            if (!existing || existing.peer !== peer) {
                throw new Error(`找不到 ID 为 ${params.task_id} 的任务，或该任务不属于当前会话。`);
            }
            this.clearTimer(params.task_id);
            this.db.cancelScheduledTask(params.task_id);
            return {
                success: true,
                action: 'cancel',
                task: {
                    id: existing.id,
                    peer: existing.peer,
                    creator: existing.creator,
                    prompt: existing.prompt,
                    type: existing.type,
                    next_run_at: existing.next_run_at,
                    formatted_next_run: formatDateTime(existing.next_run_at),
                    rule_description: formatRuleDescription(existing),
                    status: 'cancelled',
                },
            };
        }
        if (action === 'update') {
            if (!params.task_id) {
                throw new Error('执行 update 操作必须提供 task_id。');
            }
            const existing = this.db.getScheduledTask(params.task_id);
            if (!existing || existing.peer !== peer) {
                throw new Error(`找不到 ID 为 ${params.task_id} 的任务，或该任务不属于当前会话。`);
            }
            let nextRunAt = existing.next_run_at;
            const isRecurring = Boolean(params.recurring ?? existing.recurring_rule);
            if (params.delay_seconds !== undefined && params.delay_seconds !== null) {
                nextRunAt = now + Math.round(Number(params.delay_seconds) * 1000);
            }
            else if (params.execute_at) {
                const parsed = Date.parse(params.execute_at);
                if (Number.isNaN(parsed)) {
                    throw new Error(`无法识别的时间格式: ${params.execute_at}`);
                }
                nextRunAt = parsed;
            }
            else if (params.recurring) {
                nextRunAt = this.computeNextRunAt(params.recurring, now);
            }
            this.validateTaskTime(nextRunAt, peer, isRecurring, now);
            const updates = {};
            if (params.prompt)
                updates.prompt = params.prompt.trim();
            if (nextRunAt !== existing.next_run_at)
                updates.next_run_at = nextRunAt;
            if (params.recurring !== undefined)
                updates.recurring_rule = params.recurring;
            this.db.updateScheduledTask(params.task_id, updates);
            const updated = this.db.getScheduledTask(params.task_id);
            this.armTimer(updated);
            return {
                success: true,
                action: 'update',
                task: {
                    id: updated.id,
                    peer: updated.peer,
                    creator: updated.creator,
                    prompt: updated.prompt,
                    type: updated.type,
                    next_run_at: updated.next_run_at,
                    formatted_next_run: formatDateTime(updated.next_run_at),
                    rule_description: formatRuleDescription(updated),
                    status: updated.status,
                },
            };
        }
        throw new Error(`不支持的操作类型: ${params.action}`);
    }
    /**
     * 挂载计时器
     */
    armTimer(task) {
        if (this.isDisposed || task.status !== 'pending')
            return;
        this.clearTimer(task.id);
        const now = Date.now();
        const delay = Math.max(0, task.next_run_at - now);
        if (delay > MAX_SAFE_TIMEOUT_MS) {
            // 超长延迟分段挂载：先挂满最大安全延迟，到期后自动重新获取并进入下一段 armTimer
            const timer = setTimeout(() => {
                this.timers.delete(task.id);
                try {
                    const latest = this.db.getScheduledTask(task.id);
                    if (latest && latest.status === 'pending') {
                        this.armTimer(latest);
                    }
                }
                catch (err) {
                    this.logger?.error?.(`[TaskScheduler] 重新挂载超长任务 ${task.id} 失败:`, err);
                }
            }, MAX_SAFE_TIMEOUT_MS);
            this.timers.set(task.id, timer);
            return;
        }
        const timer = setTimeout(() => {
            this.timers.delete(task.id);
            void this.triggerTask(task.id).catch((err) => {
                this.logger?.error?.(`[TaskScheduler] 定时任务 ${task.id} 调度异常:`, err);
            });
        }, delay);
        this.timers.set(task.id, timer);
    }
    clearTimer(taskId) {
        const existing = this.timers.get(taskId);
        if (existing) {
            clearTimeout(existing);
            this.timers.delete(taskId);
        }
    }
    /**
     * 触发执行任务
     */
    async triggerTask(taskId) {
        if (this.isDisposed)
            return;
        const task = this.db.getScheduledTask(taskId);
        if (!task || task.status !== 'pending')
            return;
        try {
            const ruleDesc = formatRuleDescription(task);
            if (this.systemEventHub) {
                await this.systemEventHub.dispatchScheduledTask({
                    peer: task.peer,
                    taskId: task.id,
                    taskType: task.type,
                    taskRule: ruleDesc,
                    prompt: task.prompt,
                    creator: task.creator,
                    timestamp: Date.now(),
                });
            }
            else if (this.dispatchWakeup) {
                const payload = {
                    trigger: 'scheduled',
                    peer: task.peer,
                    from_user: task.creator,
                    from_name: '系统定时任务',
                    content: task.prompt,
                    task_id: task.id,
                    task_type: task.type,
                    task_rule: ruleDesc,
                    timestamp: Date.now(),
                };
                await this.dispatchWakeup(payload);
            }
            else {
                throw new Error('没有可用的定时任务派发器');
            }
            if (task.type === 'once') {
                this.db.completeScheduledTask(task.id);
            }
            else if (task.type === 'recurring' && task.recurring_rule) {
                const nextRun = this.computeNextRunAt(task.recurring_rule, Date.now());
                this.db.completeScheduledTask(task.id, nextRun);
                task.next_run_at = nextRun;
                this.armTimer(task);
            }
        }
        catch (err) {
            this.logger?.warn?.(`[TaskScheduler] 触发定时任务 ${taskId} 失败:`, err);
            this.handleTriggerFailure(task, err);
        }
    }
    /**
     * 派发失败后收敛任务状态，避免 pending 任务被巡检反复重试。
     * 单次任务标记 failed；周期任务跳过本次，推进到下一个计划时间。
     */
    handleTriggerFailure(task, err) {
        try {
            if (task.type === 'recurring' && task.recurring_rule) {
                let nextRun;
                try {
                    nextRun = this.computeNextRunAt(task.recurring_rule, Date.now());
                }
                catch (ruleErr) {
                    this.logger?.error?.(`[TaskScheduler] 任务 ${task.id} 的周期规则无效，已标记失败:`, ruleErr);
                }
                if (nextRun !== undefined) {
                    this.db.completeScheduledTask(task.id, nextRun);
                    task.next_run_at = nextRun;
                    this.armTimer(task);
                    return;
                }
            }
            this.db.updateScheduledTask(task.id, { status: 'failed' });
        }
        catch (recoveryErr) {
            this.logger?.error?.(`[TaskScheduler] 任务 ${task.id} 失败后落盘状态失败:`, recoveryErr);
        }
    }
    /**
     * 释放资源与定时器
     */
    dispose() {
        this.isDisposed = true;
        for (const timer of this.timers.values()) {
            clearTimeout(timer);
        }
        this.timers.clear();
        if (this.sweepTimer) {
            clearInterval(this.sweepTimer);
            this.sweepTimer = null;
        }
    }
}
//# sourceMappingURL=index.js.map