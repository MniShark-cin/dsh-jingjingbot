/**
 * QQ 空间删除动态工具 (delete_qzone_feed)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { DeleteQzoneFeedParams, DeleteQzoneFeedResult } from '../../types/index.js';
import { type ContextSource } from '../common/context.js';
import { type QzoneToolContext } from './rate-limiter.js';
export type { DeleteQzoneFeedParams, DeleteQzoneFeedResult };
/**
 * 4. 删除动态工具 (delete_qzone_feed)
 */
export declare function deleteQzoneFeed(params: DeleteQzoneFeedParams, ctx: QzoneToolContext): Promise<DeleteQzoneFeedResult>;
export declare function createDeleteQzoneFeedTool(context?: ContextSource): ToolDefinition;
