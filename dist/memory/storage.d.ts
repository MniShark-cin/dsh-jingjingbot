/**
 * dsh-napcat-bridge: Memory 存储管理器
 * 管理 .dsh/napcat/napcat_memory/ 下的 Session 记忆与 User Profile 纯 Markdown 文件读写。
 */
import type { ActiveUserInfo } from './types.js';
export declare class MemoryStorage {
    private baseDir;
    private dshHome?;
    private sessionCache;
    private userCache;
    private updateLocks;
    constructor(storageDir?: string, dshHome?: string);
    setBaseDir(storageDir?: string, dshHome?: string): void;
    getBaseDir(): string;
    invalidateCache(key?: string): void;
    private sanitizeName;
    getSessionMemoryPath(peer: string): string;
    getUserProfilePath(qq?: string): string;
    readSessionMemory(peer: string): Promise<string>;
    writeSessionMemory(peer: string, content: string): Promise<void>;
    /**
     * 线程安全 CAS / 原子更新 Session 记忆 (B10)
     */
    updateSessionMemory(peer: string, updater: (current: string) => Promise<string> | string): Promise<{
        success: boolean;
        content: string;
        error?: string;
    }>;
    readSessionMemoryRaw(peer: string): Promise<string>;
    existsSessionMemory(peer: string): Promise<boolean>;
    readUserProfileRaw(qq?: string): Promise<string>;
    existsUserProfile(qq?: string): Promise<boolean>;
    readUserProfile(qq?: string): Promise<string>;
    writeUserProfile(qq: string, content: string): Promise<void>;
    /**
     * 线程安全 CAS / 原子更新 User Profile (B10)
     */
    updateUserProfile(qq: string, updater: (current: string) => Promise<string> | string): Promise<{
        success: boolean;
        content: string;
        error?: string;
    }>;
    readSessionMemorySync(peer: string): string;
    writeSessionMemorySync(peer: string, content: string): void;
    readUserProfileSync(qq?: string): string;
    writeUserProfileSync(qq: string, content: string): void;
    /**
     * 单独提取 Session 规则与长程记忆快照
     */
    getSessionRulesSnapshotSync(peer: string): string;
    /**
     * 单独提取用户画像快照（遵循预算控制与截断保护）
     */
    getUserProfilesSnapshotSync(peer: string, activeUsers?: ActiveUserInfo[], groupUserProfilesBudget?: number, currentQQ?: string): string;
    /**
     * 组装 System Prompt 动态记忆上下文快照
     * - Session 规则全量注入，永不切割；
     * - 私聊用户画像全量注入，永不切割；
     * - 群聊用户画像按总预算整块装填：放完当前画像后达到/超过预算时，
     *   后续用户不再注入，并追加截断提示。预算只统计用户画像，不包含 Session 规则。
     */
    getPromptSnapshotSync(peer: string, activeUsers?: ActiveUserInfo[], groupUserProfilesBudget?: number, currentQQ?: string): string;
}
