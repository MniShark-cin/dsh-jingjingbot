/**
 * dsh-napcat-bridge: 黑话学习与管理 Agent 工具集聚合导出
 */
import { createQuerySlangTool } from './query-slang.js';
import { createRecordSlangTool } from './record-slang.js';
import { createManageSlangTool } from './manage-slang.js';
export * from './query-slang.js';
export * from './record-slang.js';
export * from './manage-slang.js';
/**
 * 创建供 DSH 注册的黑话 ToolDefinition 列表
 */
export function createSlangToolDefinitions(storage) {
    return [
        createQuerySlangTool(storage),
        createRecordSlangTool(storage),
        createManageSlangTool(storage),
    ];
}
//# sourceMappingURL=index.js.map