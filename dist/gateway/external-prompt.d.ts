/**
 * dsh-napcat-bridge: 外部唤醒提示词统一管理模块 (ExternalPromptFormatter)
 *
 * 核心规范与原则：
 * 1. 严格区分外部真实用户消息与内部系统事件：外部消息绝不添加「系统事件：」前缀；
 * 2. 真实聊天语义自然连贯：发件人与消息正文通过冒号行内连接，移除多余的「发送者: 」字样；
 * 3. 引用回复行内结构化：发送者中文冒号紧跟 [引用回复 被引用者: "原文"]，空格后承接当前内容；
 * 4. 多模态附件统一承接：图片 [图片:path]、表情包 [表情包:...]、合并转发 [合并转发 (ID:...)] 自然落在冒号后；
 * 5. 群聊滑动窗口未回复聚合：采用「背景信息：」「历史消息：」「当前消息：」规范排版，双换行分段，
 *    彻底淘汰 ASCII --- 伪分割线，置底行为说明动态读取配置项条数。
 */
import type { WakeupPayload } from '../types/index.js';
export interface ExternalPromptOptions {
    /** 主动回复/群聊滑动窗口历史未回复消息最大展示条数 (默认 10) */
    bufferSize?: number;
}
/** 格式化仅时间部分 [HH:mm:ss] */
export declare function formatTimeOnly(timestamp: number): string;
/** 规范化发送者身份描述（方案 2: 统一采用方括号闭合消息头） */
export declare function formatSenderString(fromName?: string, fromUser?: string): string;
/** 解析会话渠道元信息 */
export declare function resolveChannelInfo(peer: string): {
    isGroup: boolean;
    channelStr: string;
    groupId?: string;
};
/** 格式化消息 ID 标签（支持正负整数安全 ID，非有效 ID 返回空串） */
export declare function formatMsgIdString(msgId: unknown): string;
/** 格式化引用回复信息块 */
export declare function formatQuotedString(quoted?: WakeupPayload['quoted']): string;
/**
 * 组装发送者与消息正文（普通消息 vs 引用消息）
 */
export declare function formatMessageBody(senderStr: string, content: string, quoted?: WakeupPayload['quoted']): string;
/**
 * 外部唤醒提示词格式化唯一主入口
 */
export declare function formatExternalPrompt(payload: WakeupPayload, options?: ExternalPromptOptions): string;
/**
 * 保持向后兼容的统一导出
 */
export declare function formatWakeupPrompt(payload: WakeupPayload, options?: ExternalPromptOptions): string;
