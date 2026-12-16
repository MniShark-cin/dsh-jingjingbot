/**
 * QQ 空间读动态工具 (read_qzone_feeds)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { ReadQzoneFeedsParams, ReadQzoneFeedsResult } from '../../types/index.js';
import { type ContextSource } from '../common/context.js';
import { type QzoneToolContext } from './rate-limiter.js';
export type { ReadQzoneFeedsParams, ReadQzoneFeedsResult };
/**
 * 1. 读动态工具 (read_qzone_feeds)
 */
export declare function readQzoneFeeds(params: ReadQzoneFeedsParams, ctx: QzoneToolContext): Promise<ReadQzoneFeedsResult>;
export declare function createReadQzoneFeedsTool(context?: ContextSource): ToolDefinition;
