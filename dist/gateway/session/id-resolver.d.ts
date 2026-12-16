/**
 * dsh-napcat-bridge: 会话标识解析、编解码、空缺填补与哈希计算模块
 * 纯函数逻辑，零外部服务依赖。
 */
import type { ParsedSessionId } from './types.js';
/**
 * 解析 DSH SessionId（支持基础版本 qq-user-123 / qq-user-123-2、多轮归档版本 qq-user-123-r1-1 及带短哈希防撞版本）
 */
export declare function parseSessionId(sessionId: string): ParsedSessionId | null;
/**
 * 生成 6 位十六进制短哈希防撞后缀
 */
export declare function generateSessionHash(): string;
/**
 * 从当前未归档活跃会话的版本列表中，寻找最小未占用正整数编号 (First Missing Positive)
 * 例如活跃集合为 [3]，返回 1；活跃集合为 [1, 3]，返回 2；活跃集合为 [1, 2, 3]，返回 4。
 */
export declare function findSmallestAvailableVersion(activeVersions: Iterable<number>): number;
/**
 * 构造符合命名规范的 SessionId (支持短哈希后缀)
 */
export declare function buildSessionId(baseId: string, round: number, version: number, hash?: string): string;
/**
 * 将 QQ peer 转换为 SessionId 基础前缀 baseId
 */
export declare function peerToBaseId(peer: string): string;
/**
 * 将 DSH SessionId 反向解析为 QQ Peer（支持自动剥离版本/轮次后缀）
 */
export declare function sessionIdToPeer(sessionId: string): string;
/**
 * 判断 SessionId 是否属于 QQ 会话
 */
export declare function isQQSession(sessionId: string): boolean;
/**
 * 从会话标题中反向提取显示名称（用于“名字未知时不得降级覆盖已有标题”）。
 * 兼容 "群聊: 名称 8000000001 #1" 与 "群聊: 8000000001 #1" 两种形态；
 * 无法提取出名称时返回 undefined。
 */
export declare function extractNameFromSessionTitle(title: string | undefined, peer: string): string | undefined;
/**
 * 根据 peer、sessionId 与群名/昵称格式化会话标题 (支持多轮归档格式如 #1 (1))
 */
export declare function formatSessionTitle(peer: string, sessionId: string, name?: string): string;
export { formatTimeOnly, formatSenderString, resolveChannelInfo, formatMsgIdString, formatQuotedString, formatMessageBody, formatExternalPrompt, formatWakeupPrompt, } from '../external-prompt.js';
