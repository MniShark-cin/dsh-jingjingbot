/**
 * dsh-napcat-bridge: 展开合并转发工具 (expand_forward_message)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { ExpandForwardMessageParams, ExpandForwardMessageResult, ForwardNode } from '../../types/index.js';
import { type ToolExecutionContext, type ContextSource } from '../common/context.js';
export type { ExpandForwardMessageParams, ExpandForwardMessageResult, ForwardNode };
/** 归一化节点 content 为 OneBot 消息段数组；非 JSON 数组形态（纯文本等）返回 null */
export declare function normalizeForwardSegments(content: unknown): any[] | null;
/** 仅接受可作为下载源的 http(s) url（QQ 上报的 data.file 常是伪后缀文件名，不可当下载源） */
export declare function isDirectMediaUrl(url: unknown): url is string;
/** 从 url 显式后缀推断扩展名（QQ 的 data.file 常被无脑命名为 MD5.jpg，只有 url 才可信） */
export declare function inferForwardUrlExt(url: string): string | undefined;
/**
 * 6.3 展开合并转发工具 (expand_forward_message)
 * 根据 forward_id 调 NapCat get_forward_msg 展开合并转发消息内容。
 */
export declare function expandForwardMessage(params: ExpandForwardMessageParams, context?: ToolExecutionContext): Promise<ExpandForwardMessageResult>;
export declare function createExpandForwardMessageTool(context?: ContextSource): ToolDefinition;
