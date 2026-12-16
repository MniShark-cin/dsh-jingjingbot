/**
 * dsh-napcat-bridge: 数据库表结构初始化与平滑迁移 (Schema & Migration)
 */
/** 存量附件描述符一次性回填标记（完成后不再扫描全表） */
export declare const ATTACHMENTS_BACKFILL_KEY = "messages_attachments_backfill_v1";
export interface KvAccess {
    getPluginConfig(key: string): string | null;
    setPluginConfig(key: string, value: string): void;
}
export declare function initDatabaseSchema(db: any, kv?: KvAccess): void;
/**
 * 存量消息附件描述符一次性回填。
 *
 * - 能回填就回填：优先解析 raw 消息段；raw 不可用时用结构化列保守合成；
 * - 无法确认任何附件事实的记录保持 NULL；
 * - 完成后写入 plugin_kv 标记，后续启动不再扫描全表；
 * - 任何异常都不阻断启动（失败时不写标记，下次启动重试）。
 */
export declare function backfillAttachmentsOnce(db: any, kv: KvAccess): void;
