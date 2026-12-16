/**
 * dsh-napcat-bridge: NapCat 工具集 Cordis 插件
 * 供 DSH 预设 (@deepseek-ai/dsh-agent-preset) 或 Agent 作用域作为独立 row 挂载。
 */
import type { Context } from '@deepseek-ai/cordis';
export declare const name = "napcat-tools";
export declare const inject: string[];
export interface NapCatBridgeToolsProvider {
    registerTools(ctx: Context): () => void;
}
export declare function setGlobalBridgeToolsProvider(provider: NapCatBridgeToolsProvider | undefined): void;
export declare function getGlobalBridgeToolsProvider(): NapCatBridgeToolsProvider | undefined;
export declare function apply(ctx: Context): void;
declare const _default: {
    name: string;
    inject: string[];
    apply: typeof apply;
};
export default _default;
