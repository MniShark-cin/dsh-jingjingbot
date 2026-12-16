/**
 * dsh-napcat-bridge: 定时任务表持久化仓库 (scheduled_tasks)
 */
import type { ScheduledTaskRecord, ScheduledTaskStatus } from '../../types/index.js';
export declare class TaskRepository {
    private getDb;
    constructor(getDb: () => any);
    private mapTaskRow;
    createScheduledTask(task: ScheduledTaskRecord): void;
    getScheduledTask(id: string): ScheduledTaskRecord | null;
    listScheduledTasks(peer: string, status?: ScheduledTaskStatus): ScheduledTaskRecord[];
    updateScheduledTask(id: string, updates: Partial<Pick<ScheduledTaskRecord, 'prompt' | 'next_run_at' | 'recurring_rule' | 'type'>>): boolean;
    cancelScheduledTask(id: string): boolean;
    completeScheduledTask(id: string, nextRunAt?: number): boolean;
    getPendingScheduledTasks(thresholdTime?: number): ScheduledTaskRecord[];
}
