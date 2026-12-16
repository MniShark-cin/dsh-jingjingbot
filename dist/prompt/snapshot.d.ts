/**
 * dsh-napcat-bridge: 多通道独立运行时快照管理器 (MultiChannelSnapshotHub)
 * 集中管理所有注入到会话的动态上下文与快照，
 * 基于 DSH agent/pre-step 瀑布流实现多通道独立状态追踪 (Multi-Channel Independent Snapshots)，
 * 并统一贯彻 Fail-Closed 白名单防御，彻底杜绝黑话、表情包、记忆、人设等泄露至 Web UI 与非 QQ 会话。
 */
import type { Context } from '@deepseek-ai/cordis';
import type { MessageDatabase } from '../storage/database.js';
import type { MemoryStorage } from '../memory/storage.js';
import type { SlangStorage } from '../slang/storage.js';
export * from './formatter.js';
export interface QQSessionContext {
    peer: string;
    qq: string;
    isGroup: boolean;
    isPrivate: boolean;
}
export interface SnapshotProvider {
    name: string;
    order: number;
    /**
     * 提供动态上下文文本。
     * 当 qqOnly 为 true（默认）时，入参保证必定为已验证的 QQSessionContext。
     */
    provide: (session: QQSessionContext, assembleCtx: any) => string | null | undefined;
    /** 是否仅限 QQ 会话注入。默认为 true（贯彻 Fail-Closed 白名单防护） */
    qqOnly?: boolean;
    /** 兼容性/快捷调用接口：直接传入 assembleCtx 解析 session 并生成文本 */
    text?: (assembleCtx: any) => string;
}
export interface SnapshotManagerOptions {
    getCurrentSpeaker?: (peer: string) => string | undefined;
    logger?: {
        warn?: (message: string, ...args: any[]) => void;
        info?: (message: string, ...args: any[]) => void;
    };
}
/**
 * 判断 assembleCtx 是否属于明确的非 QQ 会话 (如 Web UI 会话、Coding 沙箱等)
 */
export declare function isExplicitNonQQSession(assembleCtx?: unknown): boolean;
/**
 * 严格 Fail-Closed: 从 assembleCtx 解析合法的 QQ 会话上下文。
 * 无法提取或属于非 QQ 会话（Web、沙箱、未知格式、空上下文）时坚决返回 null。
 */
export declare function resolveQQSessionContext(assembleCtx?: unknown, getCurrentSpeaker?: (peer: string) => string | undefined): QQSessionContext | null;
/**
 * 多通道独立快照注入管理器 (MultiChannelSnapshotHub)
 */
export declare class SnapshotManager {
    private ctx;
    private options;
    private providers;
    /** 会话维度的独立快照缓存：sessionId -> (channelName -> lastRenderedText) */
    private retained;
    private preStepDisposer?;
    constructor(ctx: Context, options?: SnapshotManagerOptions);
    /**
     * 注册 agent/pre-step 瀑布流钩子，实现各通道独立增量注入
     */
    private setupPreStepListener;
    /**
     * 执行 pre-step 多通道独立快照检查与注入
     */
    handlePreStep(args: any, next?: any): Promise<any>;
    /**
     * 构造通道独立快照 UserMessage
     */
    createChannelSnapshotMessage(channelName: string, text: string): any;
    /**
     * 尝试从历史消息恢复 retained 状态（服务重启或断线重连场景）
     */
    private restoreSessionRetained;
    /**
     * 注册一个动态上下文通道 Provider
     */
    registerProvider(provider: SnapshotProvider): () => void;
    unregisterProvider(name: string): void;
    getProvider(name: string): SnapshotProvider | undefined;
    getRetained(sessionId: string, channelName: string): string | undefined;
    clearRetained(sessionId?: string): void;
    dispose(): void;
}
export interface SetupSnapshotHubOptions {
    ctx: Context;
    db: MessageDatabase;
    memoryStorage?: MemoryStorage;
    slangStorage?: SlangStorage;
    getCurrentSpeaker?: (peer: string) => string | undefined;
    getGroupMemoryBudget?: () => number;
    getSlangEnabled?: () => boolean;
    getFaceEnabled?: () => boolean;
    getFaceStoreMax?: () => number;
    getPersona?: () => string;
    getBehavior?: () => string;
    logger?: {
        warn?: (message: string, ...args: any[]) => void;
        info?: (message: string, ...args: any[]) => void;
    };
}
/**
 * 在插件装配入口装配 6 大独立动态快照通道 (Multi-Channel Snapshot Hub)
 */
export declare function setupSnapshotHub(options: SetupSnapshotHubOptions): SnapshotManager;
