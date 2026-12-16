/**
 * dsh-napcat-bridge: 主动回复排除规则模块
 * 专职判定群聊普通消息是否应排除主动概率唤醒（表情/卡片/视频/语音过滤）。
 */
import type { OneBotMessageEvent } from '../types/index.js';
/**
 * 判定群聊普通消息是否应排除主动概率唤醒。
 * 排除规则：
 * 1. 纯单个表情（纯 face、纯 mface/marketface、纯单个 sticker 表情包且无实质文字）；
 * 2. 包含视频 (video)；
 * 3. 包含语音 (record)；
 * 4. 结构化卡片或小组件 (json, xml, share, lightapp, music, location, contact, rps, dice)。
 * 注意：合并转发 (forward)、普通图片 (image)、文字+表情、图文混排、群文件等正常允许主动回复。
 */
export declare function isExcludedFromProactive(event: OneBotMessageEvent, onlyText?: boolean): boolean;
