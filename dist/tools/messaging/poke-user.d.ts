/**
 * dsh-napcat-bridge: 戳一戳互动工具 (poke_user)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { PokeUserParams, PokeUserResult } from '../../types/index.js';
import { type ToolExecutionContext, type ContextSource } from '../common/context.js';
export type { PokeUserParams, PokeUserResult };
/**
 * 6.5 戳一戳互动工具 (poke_user)
 * 主动在群内戳指定用户或在私聊窗口抖动用户。
 */
export declare function pokeUser(params: PokeUserParams, context?: ToolExecutionContext): Promise<PokeUserResult>;
export declare function createPokeUserTool(context?: ContextSource): ToolDefinition;
