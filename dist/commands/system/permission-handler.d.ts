/**
 * dsh-napcat-bridge: /权限 命令处理器
 */
import type { CommandContext, CommandResult } from '../types.js';
export declare function handlePermissionCommand(args: string, context: CommandContext): Promise<CommandResult>;
