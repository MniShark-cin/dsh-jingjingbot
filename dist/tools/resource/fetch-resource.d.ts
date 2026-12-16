/**
 * dsh-napcat-bridge: 抓取文件/资源工具 (fetch_chat_resource)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { FetchChatResourceParams, FetchChatResourceResult, FetchResourceItem, FetchChatResourceItemResult } from '../../types/index.js';
import { type ToolExecutionContext, type ContextSource } from '../common/context.js';
export type { FetchChatResourceParams, FetchChatResourceResult, FetchResourceItem, FetchChatResourceItemResult, };
/**
 * 飞行中下载任务去重 Map：相同 file_id 在拉取期间共享同一个 Promise，
 * 彻底防止并发击穿、重复拉取与文件覆盖竞争。
 */
export declare const inFlightDownloads: Map<string, Promise<FetchChatResourceItemResult>>;
/**
 * 内部单文件下载执行单元
 */
export declare function fetchSingleChatResourceItem(item: FetchResourceItem, ctx: ToolExecutionContext): Promise<FetchChatResourceItemResult>;
export declare function fetchChatResource(params: FetchChatResourceParams, context?: ToolExecutionContext): Promise<FetchChatResourceResult>;
export declare function createFetchChatResourceTool(context?: ContextSource): ToolDefinition;
