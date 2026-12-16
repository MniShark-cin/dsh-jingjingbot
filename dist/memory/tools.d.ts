/**
 * dsh-napcat-bridge: Memory Agent 工具集
 * 实现 read_memory, create_memory, edit_memory 及其 DSH defineTool 声明与上下文绑定。
 */
import type { Context } from '@deepseek-ai/cordis';
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { MemoryStorage } from './storage.js';
import type { MemoryOperationResult, MemoryType } from './types.js';
export interface ReadMemoryArgs {
    type?: MemoryType;
    user_id?: string;
    qq?: string;
    peer?: string;
}
export interface CreateMemoryArgs {
    type: MemoryType;
    content: string;
    user_id?: string;
    qq?: string;
    peer?: string;
}
export interface EditMemoryArgs {
    type: MemoryType;
    old_string: string;
    new_string?: string;
    user_id?: string;
    qq?: string;
    peer?: string;
}
/**
 * 从 SessionId 或 Context 中解析 Peer (group_xxx / user_xxx) 与 QQ 号
 */
export declare function resolveContextPeerAndQQ(context?: unknown, getCurrentSpeaker?: (peer: string) => string | undefined): {
    peer: string;
    qq: string;
};
export interface MemoryToolsLimits {
    /** 单个用户画像文件的写入上限 */
    getUserProfileLimit?: () => number;
    /** 单个 Session 规则文件的写入上限 */
    getSessionLimit?: () => number;
}
export declare class MemoryTools {
    private storage;
    private ctx?;
    private limits?;
    constructor(storage: MemoryStorage, ctx?: Context | undefined, limits?: MemoryToolsLimits | undefined);
    private getUserProfileLimit;
    private getSessionLimit;
    /**
     * 归一化 user 类型的记忆 identity（目标用户的 QQ 号）。
     * 优先级：显式 user_id / qq > peer 的 user_ 前缀派生 > 报错（不再退回 default）。
     */
    private resolveUserTarget;
    readMemory(args: ReadMemoryArgs): Promise<MemoryOperationResult>;
    createMemory(args: CreateMemoryArgs): Promise<MemoryOperationResult>;
    editMemory(args: EditMemoryArgs): Promise<MemoryOperationResult>;
}
/**
 * 创建 DSH ToolDefinition 数组
 */
export declare function createMemoryToolDefinitions(tools: MemoryTools): ToolDefinition[];
