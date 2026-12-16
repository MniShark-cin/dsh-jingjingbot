/**
 * QQ 空间评论动态工具 (comment_qzone_feed)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { CommentQzoneFeedParams, CommentQzoneFeedResult } from '../../types/index.js';
import { type ContextSource } from '../common/context.js';
import { type QzoneToolContext } from './rate-limiter.js';
export type { CommentQzoneFeedParams, CommentQzoneFeedResult };
/**
 * 3. 评论动态工具 (comment_qzone_feed)
 */
export declare function commentQzoneFeed(params: CommentQzoneFeedParams, ctx: QzoneToolContext): Promise<CommentQzoneFeedResult>;
export declare function createCommentQzoneFeedTool(context?: ContextSource): ToolDefinition;
