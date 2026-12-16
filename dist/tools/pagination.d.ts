/**
 * src/tools/pagination.ts
 *
 * 列表工具统一 offset + limit 分页工具。
 *
 * 约定:
 * - offset 从 0 开始，表示过滤后结果集的起始序号偏移；
 * - limit 为正整数，超出上限时收敛到上限；
 * - 返回 total（本次条数）、total_matched、offset、limit、has_more、message；
 * - next_offset 仅作为内部计算字段，不再作为工具返回值暴露给模型。
 */
export interface OffsetPaginationParams {
    offset?: unknown;
    limit?: unknown;
}
export interface OffsetPaginationOptions {
    defaultLimit: number;
    maxLimit: number;
}
export interface OffsetPage<T> {
    items: T[];
    offset: number;
    limit: number;
    totalMatched: number;
    returned: number;
    startOrdinal: number;
    endOrdinal: number;
    hasMore: boolean;
    nextOffset?: number;
}
/** 将任意输入归一化为合法的从 0 开始的偏移量 */
export declare function normalizeOffset(value: unknown): number;
/** 将任意输入归一化为合法的 limit（默认值 / 上限收敛） */
export declare function normalizeLimit(value: unknown, defaultValue: number, maxValue: number): number;
/** 对过滤后的结果集执行 offset + limit 切片 */
export declare function paginateByOffset<T>(items: readonly T[], params: OffsetPaginationParams | undefined, options: OffsetPaginationOptions): OffsetPage<T>;
export interface OffsetMessageOptions {
    offset: number;
    returned: number;
    totalMatched: number;
    hasMore: boolean;
    nextOffset?: number;
    /** 计量单位，如 '人'、'个群'、'个表情' */
    unit: string;
}
/**
 * 生成面向 Agent 的翻页引导语。
 * totalMatched 为 0 时交由调用方返回业务化的“未找到”提示。
 */
export declare function buildOffsetMessage(options: OffsetMessageOptions): string | undefined;
/** 按数字 ID 比较，非数字时退化为字符串比较 */
export declare function compareNumericIdLike(a: unknown, b: unknown): number;
/** 按数字 ID 升序排序，返回新数组 */
export declare function sortByNumericId<T>(items: readonly T[], getKey: (item: T) => unknown): T[];
