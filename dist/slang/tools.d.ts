/**
 * dsh-napcat-bridge: 黑话学习与管理 Agent 工具集
 * 实现 query_slang, record_slang 与 manage_slang 及其 DSH defineTool 声明。
 * 遵循四参数体系：标题 (term) + 标签 (tags) + 释义 (definition) + 例句 (example)。
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { SlangStorage } from './storage.js';
import type { QuerySlangParams, QuerySlangResult, RecordSlangParams, RecordSlangResult, ManageSlangParams, ManageSlangResult } from '../types/index.js';
/**
 * 清洗对象以确保严格符合 DSH Lossless JSON 约束 (递归剥离所有 undefined 字段)
 * 彻底避免 DSH snapshotJsonValue 抛出 "value is not lossless JSON" 错误
 */
export declare function toLosslessJson<T>(val: T): T;
/**
 * 查询黑话完整释义与例句
 */
export declare function querySlang(params: QuerySlangParams, storage: SlangStorage): Promise<QuerySlangResult>;
/**
 * 记录黑话核心函数（强制四参数必填）
 */
export declare function recordSlang(params: RecordSlangParams, storage: SlangStorage): Promise<RecordSlangResult>;
/**
 * 管理黑话核心函数 (list / edit / delete)
 */
export declare function manageSlang(params: ManageSlangParams, storage: SlangStorage): Promise<ManageSlangResult>;
/**
 * 创建供 DSH 注册的黑话 ToolDefinition 列表
 */
export declare function createSlangToolDefinitions(storage: SlangStorage): ToolDefinition[];
