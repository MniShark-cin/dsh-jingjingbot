/**
 * dsh-napcat-bridge: 发送 QQ 消息工具 (send_qq_message)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { SendQqMessageParams, SendQqMessageResult } from '../../types/index.js';
import { type ToolExecutionContext, type ContextSource } from '../common/context.js';
export type { SendQqMessageParams, SendQqMessageResult };
/**
 * 将文本按最大长度分段（默认 1500 字符），优先在换行处断句，其次在空格处断句。
 */
export declare function splitMessageText(text: string, maxLength?: number): string[];
/**
 * 6.9 发送 QQ 消息工具 (send_qq_message)
 * 向当前 QQ 会话发送普通文本消息。
 * 支持显式引用消息 (reply_to) 与艾特用户 (at_user)，超长自动分段，透明重试。
 * 执行成功后绝不调用 concludeTurn()，回合保持开放供后续顺手维护。
 */
export declare function sendQqMessage(params: SendQqMessageParams, context?: ToolExecutionContext): Promise<SendQqMessageResult>;
export declare function createSendQqMessageTool(context?: ContextSource): ToolDefinition;
