/**
 * QQ 空间发布动态工具 (publish_qzone_feed)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { PublishQzoneFeedParams, PublishQzoneFeedResult } from '../../types/index.js';
import { type ContextSource } from '../common/context.js';
import { type QzoneToolContext } from './rate-limiter.js';
export type { PublishQzoneFeedParams, PublishQzoneFeedResult };
/**
 * 2. 发布动态工具 (publish_qzone_feed)
 */
export declare function publishQzoneFeed(params: PublishQzoneFeedParams, ctx: QzoneToolContext): Promise<PublishQzoneFeedResult>;
export declare function createPublishQzoneFeedTool(context?: ContextSource): ToolDefinition;
