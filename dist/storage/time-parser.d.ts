/**
 * dsh-napcat-bridge: 自然语言时间表达式与时间戳解析工具
 */
/**
 * 格式化时间戳为本地时间字符串 YYYY-MM-DD HH:mm:ss
 */
export declare function formatDateTime(timestamp: number): string;
/**
 * 解析用户/大模型传入的多样化时间参数为毫秒级 Unix 时间戳
 * 支持：
 * - 纯毫秒数字或秒级数字（如 1725062400 或 1725062400000）
 * - 相对时间表达式（如 "30m", "2h", "1d", "7d", "2w", "30秒", "1小时", "3天"）
 * - 自然日期时间字符串（如 "2026-08-30", "2026-08-30 14:00", "2026-08-30 14:00:00", ISO 8601）
 */
export declare function parseTimeValue(val: number | string | undefined | null, isEnd?: boolean): number | undefined;
