/**
 * dsh-napcat-bridge: 社群黑话词典持久化仓库 (slang_entries)
 */
import type { SlangEntry } from '../../types/index.js';
export declare class SlangRepository {
    private getDb;
    constructor(getDb: () => any);
    private mapSlangRow;
    /**
     * 按词条标题检索黑话词条
     * @param term 标题名称
     * @param incrementQueryCount 是否自增 query_count 并更新 last_queried_at
     */
    getSlangEntry(term: string, incrementQueryCount?: boolean): SlangEntry | null;
    /**
     * 插入新黑话词条
     */
    insertSlangEntry(entry: {
        term: string;
        tags?: string;
        definition: string;
        example?: string;
    }): SlangEntry;
    /**
     * 更新已有黑话词条
     */
    updateSlangEntry(term: string, updates: {
        new_term?: string;
        tags?: string;
        definition?: string;
        example?: string;
    }): SlangEntry | null;
    /**
     * 删除指定黑话词条
     */
    deleteSlangEntry(term: string): boolean;
    /**
     * 查询黑话列表（支持按标题、标签、释义、例句关键词模糊反查，支持可选 limit）
     */
    querySlangEntries(options?: {
        keyword?: string;
        offset?: number;
        limit?: number;
    }): {
        entries: SlangEntry[];
        total: number;
    };
    /**
     * 获取用于常驻 L1 Prompt 渲染的轻量索引列表
     */
    getAllSlangEntriesForContext(): Array<{
        term: string;
        tags: string;
    }>;
    /**
     * 获取黑话总条数
     */
    getSlangCount(): number;
    /**
     * LRU 淘汰策略：淘汰被模型查询次数最少且最久未被查询的词条
     */
    evictSlangEntryLru(): SlangEntry | null;
}
