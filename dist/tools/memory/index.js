/**
 * dsh-napcat-bridge: Memory Agent 工具集聚合导出
 */
import { createReadMemoryTool } from './read-memory.js';
import { createCreateMemoryTool } from './create-memory.js';
import { createEditMemoryTool } from './edit-memory.js';
export * from './common.js';
export * from './read-memory.js';
export * from './create-memory.js';
export * from './edit-memory.js';
/**
 * 创建全量 Memory Agent 工具定义
 */
export function createMemoryToolDefinitions(tools) {
    return [
        createReadMemoryTool(tools),
        createCreateMemoryTool(tools),
        createEditMemoryTool(tools),
    ];
}
//# sourceMappingURL=index.js.map