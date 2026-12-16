/**
 * dsh-jingjingbot Server Configuration REST Routes
 *
 * 为 DSH 桌面端与 Web 端客户端提供独立的 HTTP 配置读取与更新通道。
 * 遵循 DSH 0.2.1 规范：
 *   - GET  /plugins/dsh-jingjingbot/config: 获取当前配置（脱敏秘钥）
 *   - POST /plugins/dsh-jingjingbot/config: 保存新配置，防误清空秘钥，触发热更新与持久化
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Context } from '@deepseek-ai/cordis';
import type { BridgePluginConfig } from '../types/index.js';
export declare const CONFIG_ROUTE_PATH = "/plugins/dsh-jingjingbot/config";
export declare const DEFAULT_BASE_CONFIG: Partial<BridgePluginConfig>;
export declare function sendJson(res: ServerResponse, status: number, data: unknown): void;
export declare function parseJsonBody<T = any>(req: IncomingMessage): Promise<T>;
/**
 * 校验请求是否来自可信宿主身份 (DSH Connection 门控)
 * 遵循方案 B：对接 ctx.connection.requestRejection，防御 CSRF、DNS Rebinding 与非授权访问。
 * 若鉴权未通过，向 res 输出 401/403 响应并返回 false；若通过或宿主未提供 connection（独立测试场景），返回 true 放行。
 */
export declare function assertHostAuthentication(ctx: Context, req: IncomingMessage, res: ServerResponse): boolean;
export declare function registerConfigRoute(ctx: Context, currentConfigGetter: () => BridgePluginConfig, queueReconcile: (cfg?: BridgePluginConfig) => Promise<void>): () => void;
