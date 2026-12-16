/**
 * dsh-napcat-bridge: 黑话存储管理器 (SlangStorage)
 * 基于 SQLite (slang_entries 表) 管理全局黑话的分层存储、LRU 按查淘汰与 L1 常驻上下文生成。
 * 纯粹四参数体系：标题 (term) + 标签 (tags) + 释义 (definition) + 例句 (example)。
 */
import { MessageDatabase } from '../storage/database.js';
import type { SlangEntry } from '../types/index.js';
/**
 * 解析紧凑 Markdown 中的黑话词条（向后兼容旧格式解析与迁移）
 * 标准格式: - **{term}**：{definition}（例：{example}）
 */
export declare function parseSlangMarkdown(content: string): SlangEntry[];
/**
 * 将黑话结构化数组格式化为紧凑 Markdown 单行列表（用于向后兼容或导出）
 */
export declare function formatSlangMarkdown(entries: SlangEntry[]): string;
/**
 * 将轻量条目数组格式化为 L1 常驻 Prompt 紧凑索引
 * 格式: - 主标题：标签（简要概述）
 */
export declare function formatSlangContextIndex(entries: Array<{
    term: string;
    tags?: string;
}>): string;
export declare class SlangStorage {
    private db;
    private maxEntries;
    private evictPolicy;
    private ownDb;
    constructor(dbOrPath?: MessageDatabase | string, maxEntries?: number | (() => number), evictPolicy?: ('reject' | 'evict_lru') | (() => 'reject' | 'evict_lru'), dshHome?: string);
    getDatabase(): MessageDatabase;
    getMaxEntries(): number;
    getEvictPolicy(): 'reject' | 'evict_lru';
    /**
     * 按标题查询词条详情（自增查询计数）
     */
    queryEntry(term: string): Promise<SlangEntry | null>;
    /**
     * 记录新词条（若已存在同名词条则自动更新，容量超限时根据策略拒绝或按查淘汰）
     */
    recordEntry(params: {
        term: string;
        tags: string;
        definition: string;
        example: string;
    }): Promise<{
        action: 'created' | 'updated';
        entry: SlangEntry;
        total: number;
        maxEntries: number;
        evictedTerm?: string;
    }>;
    /**
     * 编辑已有词条（支持改名、改标签、改释义或改例句）
     */
    editEntry(term: string, updates: {
        newTerm?: string;
        new_term?: string;
        tags?: string;
        definition?: string;
        example?: string;
    }): Promise<SlangEntry>;
    /**
     * 删除词条
     */
    deleteEntry(term: string): Promise<boolean>;
    /**
     * 分页检索/列出词条（同时返回过滤后的匹配总数，供 offset 分页使用）
     */
    listEntriesPage(keyword?: string, offset?: number, limit?: number): Promise<{
        entries: SlangEntry[];
        total: number;
    }>;
    /**
     * 检索/列出词条（支持按标题、标签、释义、例句模糊反查，支持可选 limit）
     */
    listEntries(keyword?: string, limit?: number): Promise<SlangEntry[]>;
    /**
     * 获取全部词条
     */
    getEntries(): Promise<SlangEntry[]>;
    getEntriesSync(): SlangEntry[];
    /**
     * 获取供 L1 Prompt 注入的常驻紧凑索引
     */
    getRawMarkdownSync(): string;
    /**
     * 获取当前存储状态统计
     */
    getStats(): {
        total: number;
        maxEntries: number;
        evictPolicy: 'reject' | 'evict_lru';
    };
    close(): void;
}
