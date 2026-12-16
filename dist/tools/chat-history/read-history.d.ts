/**
 * dsh-napcat-bridge: 读历史记录工具 (read_chat_history)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { ReadChatHistoryParams, ReadChatHistoryResult } from '../../types/index.js';
import type { MessageDatabase } from '../../storage/database.js';
import { type ContextSource, normalizePeer } from '../common/context.js';
export type { ReadChatHistoryParams, ReadChatHistoryResult };
export { normalizePeer };
/**
 * 6.1 读历史记录工具 (read_chat_history)
 * 检索当前群聊或私聊的历史聊天记录，支持多维度组合筛选。
 */
export declare function readChatHistory(peerOrParams: string | (ReadChatHistoryParams & {
    peer?: string;
}), paramsOrDb?: ReadChatHistoryParams | MessageDatabase, maybeDb?: MessageDatabase): Promise<ReadChatHistoryResult>;
/**
 * 格式化聊天记录为带跨页连续序号的 Markdown 文本
 */
export declare function renderChatHistoryText(result: ReadChatHistoryResult): string;
export declare function createReadChatHistoryTool(context?: ContextSource): ToolDefinition;
