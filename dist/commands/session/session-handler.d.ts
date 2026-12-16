/**
 * dsh-napcat-bridge: /会话 命令处理器
 */
import type { CommandContext, CommandResult } from '../types.js';
export declare function handleSessionCommand(args: string, context: CommandContext): Promise<CommandResult>;
