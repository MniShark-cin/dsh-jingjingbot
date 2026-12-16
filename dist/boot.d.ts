/**
 * dsh-napcat-bridge: DSH 真实服务装配运行时 (Boot Helper)
 * 通过 @deepseek-ai/dsh-app-boot 装配真实的 DeepSeek Harness 基础环境，
 * 加载 storage, agents, llm, user-questions, user-approval, permission-presets 等官方服务，
 * 并支持挂载 dsh-napcat-bridge 插件。
 */
import { Context } from '@deepseek-ai/cordis';
import { evaluatePluginCompatibility, prepareProfileEntries } from '@deepseek-ai/dsh-app-boot';
import type { BridgePluginConfig } from './types/index.js';
export interface BootDshOptions {
    dshHome?: string;
    configPath?: string;
    config?: BridgePluginConfig;
    extraPatches?: any[];
    prepare?: (ctx: Context) => Promise<void> | void;
    mountPlugin?: boolean;
}
export interface BootedDsh {
    ctx: Context;
    dshHome: string;
    dispose: () => Promise<void>;
}
export declare function resolveDshHome(customHome?: string): string;
/**
 * 装配并启动真实的 DeepSeek Harness 服务栈。
 */
export { evaluatePluginCompatibility, prepareProfileEntries };
export declare function bootDshNapcatBridge(options?: BootDshOptions): Promise<BootedDsh>;
