/**
 * dsh-napcat-bridge: 唤醒门控模块
 * 实现 OneBot 11 入方向消息与通知事件的唤醒条件判定与唤醒包组装。
 */
import type { BridgePluginConfig, OneBotMessageEvent, OneBotNoticeEvent, WakeupPayload, WakeupTriggerType, FaceRecord } from '../types/index.js';
import type { ProactiveManager } from './proactive.js';
import type { FriendNoticeTracker } from './friend-tracker.js';
export * from './card-parser.js';
export * from './segment-normalizer.js';
export * from './proactive-filter.js';
export interface WakeupOptions {
    bot_qq: string;
    bot_nickname?: string;
    aliases?: string[];
    isQuotingBot?: (replyMsgId: number) => Promise<boolean>;
    getQuotedMessage?: (replyMsgId: number) => Promise<{
        user_id: string;
        sender_name?: string;
        content: string;
        self?: number;
        images?: string[];
    } | null | undefined>;
    /** EN-001: 被@者昵称解析器（NapCat at 段只有 qq，昵称经 get_group_member_info 获取） */
    resolveNickname?: (groupId: number | string, qq: string) => Promise<string | undefined>;
    /** 主动回复插件配置 */
    proactive?: BridgePluginConfig;
    /** 主动回复管理器实例 */
    proactiveManager?: ProactiveManager;
    /** 好友申请与通知跟踪器 */
    friendTracker?: FriendNoticeTracker;
    /** 入站图片匹配本地表情库查询器 */
    getFaceByMd5?: (md5: string) => FaceRecord | null | undefined;
}
export interface WakeupDecision {
    wakeup: boolean;
    trigger?: WakeupTriggerType | 'direct';
    payload?: WakeupPayload;
}
export declare function shouldWakeup(event: OneBotMessageEvent | OneBotNoticeEvent, options: WakeupOptions): Promise<WakeupDecision>;
