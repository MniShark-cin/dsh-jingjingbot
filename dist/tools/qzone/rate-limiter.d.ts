/**
 * QQ 空间基础设施：限流器、上下文与辅助函数
 */
import type { NapCatGatewayServer } from '../../gateway/server.js';
import type { MediaStorageManager } from '../../storage/media.js';
import type { QzoneCommentItem } from '../../types/index.js';
/**
 * 判定一条动态是否为真实好友动态
 * 1. 过滤广告/推广占位卡: uin <= 0 或 feed_id 带 advertisement_
 * 2. 过滤 QQ 空间官方账号: uin === 20050606 (空间上线日系统保留固定号，非好友关系链)
 */
export declare function isRealUserFeed(item: any, defaultUin?: number): boolean;
/**
 * QQ 空间风控限流器：防止频繁调用写操作触发腾讯滑块验证码或账号异常
 */
export declare class QzoneRateLimiter {
    private publishCooldownMs;
    private commentCooldownMs;
    private lastPublishTime;
    private lastCommentTime;
    constructor(publishCooldownMs?: number, commentCooldownMs?: number);
    checkPublish(): {
        allowed: boolean;
        remainingSecs: number;
    };
    recordPublish(): void;
    checkComment(): {
        allowed: boolean;
        remainingSecs: number;
    };
    recordComment(): void;
}
/** 默认单例限流器 */
export declare const defaultQzoneRateLimiter: QzoneRateLimiter;
export interface QzoneToolContext {
    gateway?: NapCatGatewayServer | null;
    mediaManager?: MediaStorageManager | null;
    botQq?: string | number | null;
    rateLimiter?: QzoneRateLimiter | null;
}
export declare function formatTimestamp(ts?: number): string;
export declare function normalizeImageUri(img: string): string;
export declare function invokeGatewayAction(gateway: any, action: string, params?: Record<string, any>): Promise<any>;
/**
 * 统一获取单条说说的精简评论区（前 5 条）
 * 跨平台兼容垫片：若网关或环境不支持 get_qzone_msg_detail，静默降级为空数组，绝不打断主体列表
 */
export declare function fetchFeedComments(gateway: any, feedId: string, authorUin: number, botUin: number): Promise<QzoneCommentItem[]>;
