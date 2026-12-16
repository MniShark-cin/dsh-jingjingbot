/**
 * dsh-napcat-bridge: 获取群文件列表工具 (list_group_files)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { ListGroupFilesParams, ListGroupFilesResult } from '../../types/index.js';
import { type ToolExecutionContext, type ContextSource } from '../common/context.js';
export type { ListGroupFilesParams, ListGroupFilesResult };
/**
 * 格式化群文件列表输出为清晰的 Markdown 文本
 */
export declare function renderGroupFilesText(result: ListGroupFilesResult): string;
/**
 * 6.6 获取群文件列表工具 (list_group_files)
 * 从 SQLite 按 type='group_file' + peer 筛选群文件记录。
 */
export declare function listGroupFiles(params?: ListGroupFilesParams, context?: ToolExecutionContext): Promise<ListGroupFilesResult>;
export declare function createListGroupFilesTool(context?: ContextSource): ToolDefinition;
