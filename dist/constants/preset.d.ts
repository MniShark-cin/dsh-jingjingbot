/**
 * QQ 会话专属预设定义规范与单一真相源 (Single Source of Truth, SSOT)
 * 供运行时注册 (src/index.ts) 与构建期 YAML 同步 (scripts/sync-patch.ts) 统一消费
 */
export declare const QQ_PRESET_ID = "qq-session";
export declare const QQ_PRESET_NAME = "QQ \u667A\u80FD\u52A9\u624B";
export declare const QQ_PRESET_DESCRIPTION = "QQ \u4F1A\u8BDD\u4E13\u5C5E\u9884\u8BBE\uFF0C\u5305\u542B\u5DE5\u4F5C\u533A\u6587\u4EF6\u4E0E\u8DE8\u5E73\u53F0 Shell\u3001\u5B98\u65B9 Web \u641C\u7D22\u4E0E NapCat QQ \u4EA4\u4E92\u80FD\u529B";
export declare const QQ_PRESET_ORDER = 10;
export declare const QQ_PRESET_PERSONA_PREFIX: string;
export interface PresetPluginItem {
    id: string;
    name: string;
    comment?: string;
    group?: boolean;
    isolate?: Record<string, boolean>;
    config?: Record<string, any> | Array<PresetPluginItem>;
    disabled?: boolean;
    yamlDisabledExpr?: string;
    yamlConfigExpr?: Record<string, string>;
}
export declare const QQ_PRESET_PLUGINS: PresetPluginItem[];
/** 获取供运行时 agentPresetsSvc.register(...) 使用的纯运行时定义对象 */
export declare function getRuntimePresetDefinition(): {
    id: string;
    name: string;
    description: string;
    order: number;
    plugins: any[];
};
