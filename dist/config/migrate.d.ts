/**
 * dsh-napcat-bridge: 旧版配置静默迁移
 *
 * 将 0.1.5 时代的 settings.yaml 中的 dsh-napcat-bridge 配置
 * 迁移至 0.2.1 Profile Patch / Volatile Settings 体系。
 * 迁移过程不阻断应用启动，迁移后内部不再保留任何对旧配置文件的读写技术债。
 */
import type { Context } from '@deepseek-ai/cordis';
import type { BridgePluginConfig } from '../types/index.js';
export declare function resolveDshHome(explicitHome?: string): string;
/**
 * 探测并读取旧版配置文件中的 dsh-napcat-bridge 配置字典。
 * 用于首次启动且 profile 配置尚未持久化时的内存兼容。
 */
export declare function readLegacyConfig(explicitHome?: string): BridgePluginConfig | undefined;
/** 供测试隔离重置使用 */
export declare function _resetMigrationExecutedForTesting(): void;
/**
 * 探测旧版配置文件并静默迁移 dsh-napcat-bridge 配置到当前 profile。
 * 必须在应用 ready 或异步非阻塞状态下调用，避免死锁。
 */
export declare function migrateLegacyConfig(ctx: Context, currentConfig: BridgePluginConfig): Promise<void>;
