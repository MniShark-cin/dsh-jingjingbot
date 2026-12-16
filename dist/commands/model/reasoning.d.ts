/**
 * dsh-napcat-bridge: 思考深度探测与元数据解析模块
 */
import type { Context } from '@deepseek-ai/cordis';
import type { ModelReasoningMetadata } from './types.js';
/**
 * 从 DSH LLM 服务动态获取指定模型的思考深度能力与支持的档位列表
 */
export declare function getModelReasoningInfo(ctx: Context, provider: string, model: string, explicitEffort?: string): Promise<ModelReasoningMetadata>;
