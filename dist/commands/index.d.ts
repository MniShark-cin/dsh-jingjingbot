/**
 * dsh-napcat-bridge: 斜杠命令门面模块
 * 管理员白名单门控与命令调度对外入口。
 */
import type { CommandContext, CommandResult } from './types.js';
export type { CommandContext, CommandResult, CommandHandler } from './types.js';
export type { DiscoveredModelInfo, ModelReasoningMetadata } from './model/types.js';
export { getDiscoveredModels } from './model/discovery.js';
export { safeSyncSessionModel } from './model/sync.js';
export { getModelReasoningInfo } from './model/reasoning.js';
export { formatTokens, getContextUsageBrief } from './utils/usage.js';
export { COMPACT_FAIL_TEXT } from './session/compact-handler.js';
/**
 * 判断输入文本是否为斜杠命令（兼容全半角斜杠）
 */
export declare function isSlashCommand(text: string): boolean;
/**
 * 处理斜杠命令并执行管理员门控
 */
export declare function handleSlashCommand(commandText: string, context: CommandContext): Promise<CommandResult>;
