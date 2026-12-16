/**
 * dsh-napcat-bridge: 等待用户消息工具 (wait_for_user_messages)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { WaitCollectedMessage } from '../../gateway/server.js';
import { type ToolExecutionContext, type ContextSource } from '../common/context.js';
export interface WaitForUserMessagesParams {
    timeout?: number;
    user_id?: string;
}
export type WaitForUserMessagesResult = {
    messages: WaitCollectedMessage[];
    total: number;
} | {
    success: false;
    error: string;
};
/**
 * EN-005: wait_for_user_messages 工具
 * Agent 在一轮内挂起，收集一段时间内到达的当前会话新消息后返回，实现单轮多消息交互。
 */
export declare function waitForUserMessages(params: WaitForUserMessagesParams, context?: ToolExecutionContext): Promise<WaitForUserMessagesResult>;
/** EN-005: 等待结果渲染文本（成功列出收集消息；失败显示 error） */
export declare function renderWaitResultText(value: WaitForUserMessagesResult): string;
export declare function createWaitForUserMessagesTool(context?: ContextSource): ToolDefinition;
