/**
 * dsh-napcat-bridge: 查询黑话工具 (query_slang)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { SlangStorage } from '../../slang/storage.js';
import type { QuerySlangParams, QuerySlangResult } from '../../types/index.js';
export type { QuerySlangParams, QuerySlangResult };
/**
 * 查询黑话完整释义与例句
 */
export declare function querySlang(params: QuerySlangParams, storage: SlangStorage): Promise<QuerySlangResult>;
/**
 * 创建 query_slang 工具声明
 */
export declare function createQuerySlangTool(storage: SlangStorage): ToolDefinition;
