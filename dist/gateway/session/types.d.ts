/**
 * dsh-napcat-bridge: Session 领域公共类型与异常定义
 */
/**
 * 结构化 RemoteError 类（对齐 DSH typert-protocol 远程调用失败契约）
 */
export declare class RemoteError extends Error {
    readonly code: string;
    readonly details: any;
    readonly isDSHRemoteError = true;
    constructor(code: string, message: string, details?: any, options?: ErrorOptions);
}
/**
 * DSH 0.2.x 文件级排他锁 (session.lock) 冲突异常
 */
export declare class SessionAlreadyOwnedError extends Error {
    readonly sessionId: string;
    constructor(sessionId: string, message?: string);
}
export interface ParsedSessionId {
    peer: string;
    id: string;
    round: number;
    version: number;
    hash?: string;
    isGroup: boolean;
}
export interface OutboundBridgeLike {
    trackInboundContext(peer: string, context: any): void;
    trackPendingMessage?(messageId: string, peer: string, context: any): void;
}
import type { BridgePluginConfig } from '../../types/index.js';
export interface SessionManagerOptions {
    retryDelays?: number[];
    configGetter?: () => BridgePluginConfig;
}
