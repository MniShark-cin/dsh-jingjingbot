/**
 * dsh-napcat-bridge: 创建记忆工具 (create_memory)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { MemoryType } from '../../memory/types.js';
import { type MemoryTools } from './common.js';
export interface CreateMemoryArgs {
    type: MemoryType;
    content: string;
    user_id?: string;
    qq?: string;
    peer?: string;
}
/**
 * 创建 create_memory 工具声明
 */
export declare function createCreateMemoryTool(tools: MemoryTools): ToolDefinition;
