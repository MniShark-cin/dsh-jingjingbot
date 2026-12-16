/**
 * dsh-napcat-bridge: 动态提示词与上下文注入模块
 * 统一委托至 SnapshotManager，全面贯彻 Fail-Closed 白名单防御。
 */
import type { Context } from '@deepseek-ai/cordis';
import type { MessageDatabase } from '../storage/database.js';
import { SnapshotManager } from './snapshot.js';
export * from './snapshot.js';
/**
 * 注册 QQ 会话专属动态提示词段 (napcat:qq_scenario)
 * 保留空实现以兼容干净度契约断言 (不产生脏注入)
 */
export declare function registerQQScenarioDynamicPrompt(_ctx: Context): () => void;
/**
 * 注册 NapCat 动态上下文快照 (委托至 SnapshotManager)
 */
export declare function registerNapCatDynamicPrompt(ctx: Context, getPersona: () => string, getBehavior: () => string, snapshotManager?: SnapshotManager): () => void;
/**
 * 注册表情包动态 System Prompt 上下文锚点 (委托至 SnapshotManager)
 */
export declare function registerFacePromptContext(ctx: Context, db: MessageDatabase, getEnabled?: () => boolean, getFaceStoreMax?: () => number, snapshotManager?: SnapshotManager): () => void;
