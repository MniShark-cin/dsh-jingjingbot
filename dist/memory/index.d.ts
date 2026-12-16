/**
 * dsh-napcat-bridge: Memory 插件核心模块
 * 组合 MemoryStorage 与 MemoryTools。
 * 动态提示词快照统一接入 SnapshotManager，全面贯彻 Fail-Closed 白名单防御。
 */
import type { Context } from '@deepseek-ai/cordis';
import type { MessageDatabase } from '../storage/database.js';
import type { SessionManager } from '../gateway/session.js';
import { MemoryStorage } from './storage.js';
import { MemoryTools } from '../tools/memory/index.js';
export * from './types.js';
export * from './storage.js';
export * from '../tools/memory/index.js';
export interface MemoryBudgetOptions {
    /** 群聊注入时所有活跃用户画像合计的总预算 */
    getGroupUserProfilesBudget?: () => number;
}
export interface MemoryServiceOptions {
    storageDir?: string;
    dshHome?: string;
    /** 单个用户画像文件的写入上限 */
    userProfileBudgetChars?: number;
    /** 单个 Session 规则文件的写入上限 */
    sessionMemoryBudgetChars?: number;
    /** 群聊注入时所有活跃用户画像合计的总预算 */
    groupMemoryTotalBudgetChars?: number;
    getUserProfileBudgetChars?: () => number;
    getSessionMemoryBudgetChars?: () => number;
    getGroupMemoryTotalBudgetChars?: () => number;
    getCurrentSpeaker?: (peer: string) => string | undefined;
    db?: MessageDatabase;
    sessionManager?: SessionManager;
    /** 是否向 root ctx.tools 注册全局 Memory 工具（默认 true；在配合预设架构时传入 false 隔离 Web 会话） */
    registerGlobalTools?: boolean;
    /** 是否向 root ctx 注册动态提示词段（默认 true；在配合统一 SnapshotHub 装配时传入 false） */
    registerPromptContext?: boolean;
}
export declare function setupMemoryService(ctx: Context, options: MemoryServiceOptions): {
    storage: MemoryStorage;
    tools: MemoryTools;
    dispose: () => void;
};
