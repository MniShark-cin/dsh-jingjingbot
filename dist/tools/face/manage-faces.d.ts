/**
 * dsh-napcat-bridge: 表情管理工具 (manage_faces)
 * 专职负责表情库生命周期治理：修改标签/情绪、按 ID 删除表情、查询存储配额占用、淘汰冷门表情。
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { ManageFacesParams, ManageFacesResult } from '../../types/index.js';
import { type ToolExecutionContext, type ContextSource } from '../common/context.js';
export type { ManageFacesParams, ManageFacesResult };
export declare function manageFaces(params: ManageFacesParams, context?: ToolExecutionContext): Promise<ManageFacesResult>;
export declare function createManageFacesTool(context?: ContextSource): ToolDefinition;
