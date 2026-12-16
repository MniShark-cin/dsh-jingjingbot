/**
 * dsh-napcat-bridge: 检索表情包工具 (list_faces)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { ListFacesParams, ListFacesResult, FaceSummaryItem } from '../../types/index.js';
import { type ToolExecutionContext, type ContextSource } from '../common/context.js';
export type { ListFacesParams, ListFacesResult, FaceSummaryItem };
/**
 * 6.9 检索表情包工具 (list_faces)
 * 按情绪 (mood) 或内容标签 (tag) 检索本地可用表情包。
 * 强制分页，仅返回语义元数据 (id, tags, mood, format)，坚决不出 URL。
 */
export declare function listFaces(params: ListFacesParams, context?: ToolExecutionContext): Promise<ListFacesResult>;
export declare function createListFacesTool(context?: ContextSource): ToolDefinition;
