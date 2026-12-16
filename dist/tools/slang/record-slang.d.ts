/**
 * dsh-napcat-bridge: 记录黑话工具 (record_slang)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { SlangStorage } from '../../slang/storage.js';
import type { RecordSlangParams, RecordSlangResult } from '../../types/index.js';
export type { RecordSlangParams, RecordSlangResult };
/**
 * 记录黑话核心函数（强制四参数必填）
 */
export declare function recordSlang(params: RecordSlangParams, storage: SlangStorage): Promise<RecordSlangResult>;
/**
 * 创建 record_slang 工具声明
 */
export declare function createRecordSlangTool(storage: SlangStorage): ToolDefinition;
