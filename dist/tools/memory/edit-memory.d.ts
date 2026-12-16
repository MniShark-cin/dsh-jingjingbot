/**
 * dsh-napcat-bridge: 编辑记忆工具 (edit_memory)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { MemoryType } from '../../memory/types.js';
import { type MemoryTools } from './common.js';
export interface EditMemoryArgs {
    type: MemoryType;
    old_string: string;
    new_string?: string;
    user_id?: string;
    qq?: string;
    peer?: string;
}
/**
 * 创建 edit_memory 工具声明
 */
export declare function createEditMemoryTool(tools: MemoryTools): ToolDefinition;
