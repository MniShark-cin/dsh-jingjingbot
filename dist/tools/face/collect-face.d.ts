/**
 * dsh-napcat-bridge: 偷表情/收藏工具 (collect_face)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { CollectFaceParams, CollectFaceResult } from '../../types/index.js';
import { type ToolExecutionContext, type ContextSource } from '../common/context.js';
export type { CollectFaceParams, CollectFaceResult };
/**
 * 6.11 偷表情/收藏工具 (collect_face)
 * 从指定消息（或当前正在回复的入站消息）中提取图片并收录进本地表情库。
 * 修改已有表情标签或删除表情请使用 manage_faces。
 */
export declare function collectFace(params: CollectFaceParams, context?: ToolExecutionContext & {
    faceDir?: string;
}): Promise<CollectFaceResult>;
export declare function createCollectFaceTool(context?: ContextSource): ToolDefinition;
