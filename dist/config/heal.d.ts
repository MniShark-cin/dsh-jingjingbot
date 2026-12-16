/**
 * dsh-napcat-bridge: 配置动态校验与自愈模块 (Self-Healing Configuration Engine)
 *
 * 核心设计：以 src/config/schema.ts 中的 BridgeConfigSchema 为单一真相源（SSOT），
 * 提供运行时配置清洗与物理配置文件主动自愈能力：
 *   1. getValidConfigKeys: 动态提取当前 Schema 支持的全量有效 volatile 键集合；
 *   2. sanitizeConfigPayload: 纯函数，分离有效配置与无效/过期字段；
 *   3. healProfileConfigFile: 物理级安全自愈，扫描并移除 profile patch 中残留的已废弃死配置；
 *   4. 一次改造，终身受益：无论后续如何增删配置，自愈机制全生命周期自洽运作。
 */
import type { BridgePluginConfig } from '../types/index.js';
/**
 * 动态获取当前配置 Schema 定义的所有有效键集合 (单一真相源)
 */
export declare function getValidConfigKeys(): Set<string>;
export interface SanitizeResult {
    valid: BridgePluginConfig;
    removed: string[];
}
/**
 * 纯函数：根据当前 Schema 清洗配置对象，分离出干净合法的配置项与脏键/过期键。
 * 清洗前先将历史配置键的值搬运到当前键，避免升级后用户配置丢失。
 */
export declare function sanitizeConfigPayload<T extends Record<string, any>>(raw: T): SanitizeResult;
/**
 * 外科手术式行级 YAML 清洗：
 * 仅定位指定 pluginId 下的 config 节点，精确删除其中的 staleKeys，
 * 并将 renameMap 中指定的历史键原地重命名为当前键（保留原值与其子块），
 * 绝不重排整个文件，严格保留用户的缩进、注释、空行与 !!js 等特殊语法。
 */
export declare function surgicalCleanYamlConfig(yamlContent: string, pluginId: string, staleKeys: Set<string>, renameMap?: Map<string, string>): {
    newContent: string;
    removedKeys: string[];
    renamedKeys: Array<{
        from: string;
        to: string;
    }>;
};
export interface HealResult {
    healed: boolean;
    removedKeys: string[];
    renamedKeys?: Array<{
        from: string;
        to: string;
    }>;
    filePath?: string;
}
/**
 * 物理级自愈：探测并清洗 profile 目录下的 cordis.patch.yml 中残留的过期死键
 */
export declare function healProfileConfigFile(explicitDshHome?: string, explicitProfile?: string, logger?: any): HealResult;
