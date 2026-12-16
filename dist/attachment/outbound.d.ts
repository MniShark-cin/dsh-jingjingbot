/**
 * 出站附件描述符构造。
 *
 * 发送路径允许通过方法可选参数旁路传入描述符（不塞进发给 NapCat 的消息段，
 * 避免依赖「NapCat 忽略未知字段」这一未证实假设）。未提供时从消息段推导。
 */
import type { AttachmentDescriptor } from './types.js';
import type { FaceRecord } from '../types/index.js';
export declare function isGroupPeer(peer: string): boolean;
/** 把出站 payload（纯文本或 OneBot 消息段数组）归一化为消息段数组。 */
export declare function normalizeOutboundSegments(message: unknown): Array<Record<string, any>>;
/** 从出站消息段构造描述符（无旁路信息时的回退路径）。 */
export declare function buildOutboundAttachments(message: unknown, options: {
    peer: string;
}): AttachmentDescriptor[];
/** 由已收藏表情构造出站描述符（face 元信息直接来自本地事实）。 */
export declare function buildOutboundFaceAttachment(face: FaceRecord, localPath: string, subType: number): AttachmentDescriptor;
