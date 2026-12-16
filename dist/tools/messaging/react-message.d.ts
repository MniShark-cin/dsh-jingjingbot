/**
 * dsh-napcat-bridge: 贴表情回应工具 (react_message)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { ReactMessageParams, ReactMessageResult } from '../../types/index.js';
import { EMOJI_MAP } from '../../types/index.js';
import { type ToolExecutionContext, type ContextSource } from '../common/context.js';
export type { ReactMessageParams, ReactMessageResult };
export { EMOJI_MAP };
/**
 * 6.8 贴表情回应工具 (react_message)
 * 通过 NapCat OneBot 11 扩展接口 set_msg_emoji_like 对群聊消息添加表情回应。
 */
export declare function reactMessage(params: ReactMessageParams, context?: ToolExecutionContext): Promise<ReactMessageResult>;
export declare function createReactMessageTool(context?: ContextSource): ToolDefinition;
