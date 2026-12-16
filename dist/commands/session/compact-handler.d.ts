/**
 * dsh-napcat-bridge: /压缩 命令处理器
 */
import type { CommandContext, CommandResult } from '../types.js';
/**
 * /压缩 失败文案映射表（对齐 DSH 官方 ManualCompactionErrorCode 语义）
 */
export declare const COMPACT_FAIL_TEXT: Record<string, string>;
export declare function handleCompactCommand(args: string, context: CommandContext): Promise<CommandResult>;
