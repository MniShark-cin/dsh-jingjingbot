/**
 * dsh-napcat-bridge: 黑话学习套件核心模块
 * 组合 SlangStorage, SlangTools 与 SystemPrompt 动态段注入。
 */
import type { Context } from '@deepseek-ai/cordis';
import type { ToolDefinition } from '@deepseek-ai/dsh-tools';
import { SlangStorage } from './storage.js';
import type { MessageDatabase } from '../storage/database.js';
export * from './storage.js';
export * from '../tools/slang/index.js';
export interface SlangServiceOptions {
    db?: MessageDatabase;
    storagePath?: string;
    dshHome?: string;
    maxEntries?: number | (() => number);
    getMaxEntries?: () => number;
    evictPolicy?: 'reject' | 'evict_lru' | (() => 'reject' | 'evict_lru');
    getEvictPolicy?: () => 'reject' | 'evict_lru';
    enabled?: boolean | (() => boolean);
    getEnabled?: () => boolean;
    /** 是否向 root ctx.tools 注册全局 Slang 工具（默认 true） */
    registerGlobalTools?: boolean;
    /** 是否向 root ctx 注册动态提示词段（默认 true；在配合统一 SnapshotHub 装配时传入 false） */
    registerPromptContext?: boolean;
}
/**
 * 装配并启动 Slang 服务
 */
export declare function setupSlangService(ctx: Context, options?: SlangServiceOptions): {
    storage: SlangStorage;
    tools: ToolDefinition[];
    dispose: () => void;
};
