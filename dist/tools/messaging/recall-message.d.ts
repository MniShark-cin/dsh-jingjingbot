/**
 * dsh-napcat-bridge: 撤回 QQ 消息工具 (recall_message)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import { type ToolExecutionContext, type ContextSource } from '../common/context.js';
export interface RecallMessageParams {
    message_id: number | string;
}
export interface RecallMessageResult {
    success: boolean;
    message?: string;
    error?: string;
}
/**
 * 6.13 撤回 QQ 消息工具 (recall_message)
 * 撤回当前 QQ 会话中的指定消息。
 * 依托 QQ / NapCat 原生时效（2分钟）与群管权限校验，如实反馈执行结果。
 * 执行时经由 per-peer 串行队列下发，确保出站时序严谨。
 */
export declare function recallMessage(params: RecallMessageParams, context?: ToolExecutionContext): Promise<RecallMessageResult>;
export declare function createRecallMessageTool(context?: ContextSource): ToolDefinition;
