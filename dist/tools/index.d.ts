/**
 * dsh-napcat-bridge: Agent 工具集聚合门面
 *
 * 聚合导出所有领域工具工厂、执行逻辑及类型定义，
 * 并提供 registerAgentTools 统一装配管线。
 */
import type { Context } from '@deepseek-ai/cordis';
export * from './common/context.js';
export * from '../utils/lossless-json.js';
export * from './pagination.js';
export { normalizePeer } from './common/context.js';
export * from './messaging/index.js';
export * from './chat-history/index.js';
export * from './face/index.js';
export * from './qzone/index.js';
export * from './contact/index.js';
export * from './agent-ipc/index.js';
export * from './resource/index.js';
export * from './file-source.js';
export * from './private-file.js';
export * from './group-file-resolve.js';
export * from './scheduler.js';
export * from './memory/index.js';
export * from './slang/index.js';
export { SlangStorage } from '../slang/index.js';
import { type AgentToolsOptions } from './common/context.js';
/**
 * 注册 Agent 工具集至 DSH 工具运行时 (ctx.tools)
 */
export declare function registerAgentTools(ctx: Context, options: AgentToolsOptions): () => void;
