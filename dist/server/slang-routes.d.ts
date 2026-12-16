/**
 * dsh-jingjingbot: 黑话管理 HTTP REST API 路由
 * 为 Web UI 设置卡提供黑话列表获取、二次编辑与删除。
 * 遵循四参数体系：标题 (term) + 标签 (tags) + 释义 (definition) + 例句 (example)。
 */
import type { Context } from '@deepseek-ai/cordis';
import type { SlangStorage } from '../slang/storage.js';
export declare const SLANG_API_PATH = "/plugins/dsh-jingjingbot/slang";
export interface SlangRoutesOptions {
    ctx: Context;
    storage: SlangStorage;
}
export declare function registerSlangRoutes(options: SlangRoutesOptions): () => void;
