/**
 * dsh-napcat-bridge: Memory Agent 工具集通用辅助与业务类
 */
import type { Context } from '@deepseek-ai/cordis';
import type { MemoryStorage } from '../../memory/storage.js';
import type { MemoryOperationResult } from '../../memory/types.js';
import type { ReadMemoryArgs } from './read-memory.js';
import type { CreateMemoryArgs } from './create-memory.js';
import type { EditMemoryArgs } from './edit-memory.js';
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
