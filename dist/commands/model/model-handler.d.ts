/**
 * dsh-napcat-bridge: /模型 命令处理器
 */
import type { CommandContext, CommandResult } from '../types.js';
export declare function handleModelCommand(args: string, context: CommandContext): Promise<CommandResult>;
