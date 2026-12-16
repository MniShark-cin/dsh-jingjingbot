/**
 * dsh-napcat-bridge: 黑话学习与管理 Agent 工具集聚合导出
 */
import type { ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { SlangStorage } from '../../slang/storage.js';
export * from './query-slang.js';
export * from './record-slang.js';
export * from './manage-slang.js';
/**
 * 创建供 DSH 注册的黑话 ToolDefinition 列表
 */
export declare function createSlangToolDefinitions(storage: SlangStorage): ToolDefinition[];
