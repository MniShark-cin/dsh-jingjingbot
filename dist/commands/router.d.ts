/**
 * dsh-napcat-bridge: 斜杠命令分发路由模块
 */
import type { CommandContext, CommandResult } from './types.js';
/**
 * 分发执行斜杠命令
 */
export declare function dispatchCommand(command: string, args: string, context: CommandContext): Promise<CommandResult>;
