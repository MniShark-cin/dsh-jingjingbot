/**
 * dsh-napcat-bridge: LLM 模型发现与探测模块
 */
import type { Context } from '@deepseek-ai/cordis';
import type { DiscoveredModelInfo } from './types.js';
export declare function getDiscoveredModels(ctx: Context): Promise<DiscoveredModelInfo[]>;
