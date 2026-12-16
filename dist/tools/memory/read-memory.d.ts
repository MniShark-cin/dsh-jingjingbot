/**
 * dsh-napcat-bridge: 读取记忆工具 (read_memory)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { MemoryType } from '../../memory/types.js';
import { type MemoryTools } from './common.js';
export interface ReadMemoryArgs {
    type?: MemoryType;
    user_id?: string;
    qq?: string;
    peer?: string;
}
/**
 * 创建 read_memory 工具声明
 */
export declare function createReadMemoryTool(tools: MemoryTools): ToolDefinition;
