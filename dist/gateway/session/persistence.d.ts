/**
 * dsh-napcat-bridge: 会话持久化与物理磁盘有效性探查模块
 * 负责与 SQLite 数据库同步会话状态，并双向校验磁盘物理会话日志存活性。
 */
import type { Context } from '@deepseek-ai/cordis';
import type { MessageDatabase } from '../../storage/database.js';
import type { SessionWorkspaceManager } from './workspace.js';
export declare class SessionPersistenceManager {
    private readonly db?;
    private readonly ctx?;
    private readonly workspace?;
    constructor(db?: (MessageDatabase | null) | undefined, ctx?: Context | undefined, workspace?: SessionWorkspaceManager | undefined);
    getPluginConfig(key: string): string | null | undefined;
    setPluginConfig(key: string, value: string): void;
    getAllSessionStates(): any[];
    getSessionState(peer: string): any;
    saveSessionState(state: any): void;
    /**
     * 判断指定 SessionId 是否已被 DSH Web UI / workspaceRegistry 归档
     */
    isSessionArchived(sessionId: string): boolean;
    /**
     * 检查指定 Session 是否有效存在于物理磁盘上（以真实日志文件为准，严禁以内存对象伪造物理存在）
     */
    isSessionPhysicallyPresent(sessionId: string): boolean;
    /**
     * 异步精确检查物理会话状态（利用 DSH 0.2.x sessionPersistence.stat API）
     */
    isSessionPhysicallyPresentAsync(sessionId: string): Promise<boolean>;
}
