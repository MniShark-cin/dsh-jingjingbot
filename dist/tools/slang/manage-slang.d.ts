/**
 * dsh-napcat-bridge: 管理黑话工具 (manage_slang)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { SlangStorage } from '../../slang/storage.js';
import type { ManageSlangParams, ManageSlangResult } from '../../types/index.js';
export type { ManageSlangParams, ManageSlangResult };
/**
 * 管理黑话核心函数 (list / edit / delete)
 */
export declare function manageSlang(params: ManageSlangParams, storage: SlangStorage): Promise<ManageSlangResult>;
/**
 * 创建 manage_slang 工具声明
 */
export declare function createManageSlangTool(storage: SlangStorage): ToolDefinition;
