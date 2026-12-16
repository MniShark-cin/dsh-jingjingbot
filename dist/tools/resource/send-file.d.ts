/**
 * dsh-napcat-bridge: 主动发送文件/图片工具 (send_file)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { SendFileParams, SendFileResult } from '../../types/index.js';
import { type ToolExecutionContext, type ContextSource } from '../common/context.js';
export type { SendFileParams, SendFileResult };
/**
 * 6.4 主动发送文件/图片工具 (send_file)
 * Agent 主动向当前会话发送本地生成的文件、报告或图片产物。
 */
export declare function sendFile(params: SendFileParams, context?: ToolExecutionContext): Promise<SendFileResult>;
export declare function createSendFileTool(context?: ContextSource): ToolDefinition;
