/**
 * 社交关系链缓存池与字符处理辅助
 */
export declare const DEFAULT_CACHE_TTL_MS: number;
export declare const DEFAULT_LIST_LIMIT = 20;
export declare const MAX_LIST_LIMIT = 50;
/**
 * 解码 HTML 实体编码文本（如 &#10; 换行、&nbsp; 空格、&lt;、&gt; 等）
 */
export declare function decodeHtmlEntities(str: string): string;
/**
 * 内存 TTL 缓存池基类
 */
export declare class MemoryCachePool<T> {
    private cache;
    get(key: string): T | undefined;
    set(key: string, data: T, ttlMs?: number): void;
    clear(key: string): void;
    clearAll(): void;
}
export declare const friendListCache: MemoryCachePool<any[]>;
export declare const groupListCache: MemoryCachePool<any[]>;
