/**
 * dsh-napcat-bridge: 发送表情包工具 (send_face)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { SendFaceParams, SendFaceResult } from '../../types/index.js';
import { type ToolExecutionContext, type ContextSource } from '../common/context.js';
export type { SendFaceParams, SendFaceResult };
/**
 * 6.10 发送表情包工具 (send_face)
 * 凭 face_id 构造带有 sub_type=1 的 image 消息段，并通过共享串行队列出站。
 */
export declare function sendFace(params: SendFaceParams, context?: ToolExecutionContext): Promise<SendFaceResult>;
export declare function createSendFaceTool(context?: ContextSource): ToolDefinition;
