/**
 * dsh-napcat-bridge: 主插件入口 (Cordis Plugin)
 * 接入 NapCat (OneBot 11)，让 DeepSeek Harness Agent 在 QQ 群聊/私聊中对话、检索历史与收发文件。
 */
import { Context } from '@deepseek-ai/cordis';
import { type BridgePluginConfig } from './types/index.js';
export * from './memory/index.js';
export * from './slang/index.js';
export declare const name = "dsh-napcat-bridge";
export declare const inject: string[];
export declare const Config: any;
export declare function apply(ctx: Context, config?: BridgePluginConfig): void;
