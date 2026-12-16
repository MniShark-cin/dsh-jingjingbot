/**
 * dsh-napcat-bridge: 插件通用键值持久化仓库 (plugin_kv)
 */
export declare class KvRepository {
    private getDb;
    constructor(getDb: () => any);
    getPluginConfig(key: string): string | null;
    setPluginConfig(key: string, value: string): void;
}
