/**
 * 附件分类与段内事实提取（唯一判定入口）。
 *
 * 入站 / 出站 / 离线同步 / 自记录都必须走这里，禁止各自再写一套
 * `sub_type` / `emoji_package_id` / `file_id` 推导。
 */
import type { AttachmentDescriptor, AttachmentKind, AttachmentOrigin } from './types.js';
export interface SegmentContext {
    isGroup: boolean;
}
export interface DescribeContext extends SegmentContext {
    origin: AttachmentOrigin;
}
export interface MessageDescription {
    /** 与既有落库口径一致的主导类型。 */
    type: string;
    /** 按消息段顺序排列的附件描述符。 */
    attachments: AttachmentDescriptor[];
}
export interface MessageMediaFields {
    type: string;
    file_id: string | null;
    busid: number | null;
    local_path: string | null;
    fingerprint: string | null;
}
/** 图片段是否为表情包（既有落库口径）。 */
export declare function isStickerSegment(data: any): boolean;
/**
 * 是否像 OneBot / NapCat 的远端媒体标识（而非本地路径、URL、base64）。
 * 注意：`file:///` 是本地路径，不能当作远端 file_id。
 */
export declare function isRemoteMediaId(value: unknown): value is string;
/**
 * 把 file:// URI 或本地绝对路径解析为可读 OS 路径。
 * URL / base64 / 相对路径一律返回 null，绝不伪造本地路径。
 */
export declare function resolveLocalMediaPath(value: unknown): string | null;
/** 统一的文件名推导：本地路径取 basename，URL 取 pathname 尾段，远端伪名原样。 */
export declare function resolveAttachmentFileName(data: any): string | undefined;
/** 唯一的附件 kind 判定。 */
export declare function classifySegment(seg: Record<string, any> | null | undefined, ctx: SegmentContext): AttachmentKind | null;
/** 从单个消息段提取附件描述符；非附件段返回 null。 */
export declare function describeSegment(seg: Record<string, any> | null | undefined, ctx: DescribeContext): AttachmentDescriptor | null;
/** 按消息段顺序提取全部附件描述符。 */
export declare function describeSegments(segments: ReadonlyArray<Record<string, any>>, ctx: DescribeContext): AttachmentDescriptor[];
/**
 * 推导消息主导类型，保持既有落库口径：
 * 首个有意义的非文本段决定类型；file / forward / record / video / poke / shake /
 * json / xml 无条件覆盖，reply / at / image 仅在仍为 text 时生效。
 */
export declare function inferDominantType(segments: ReadonlyArray<Record<string, any>>, ctx: SegmentContext): string;
/** 一次性得到主导类型与附件描述符。 */
export declare function describeMessage(segments: ReadonlyArray<Record<string, any>>, ctx: DescribeContext): MessageDescription;
/** 描述符 → messages 表的媒体字段（file_id / busid / local_path / fingerprint）。 */
export declare function toMessageMediaFields(description: MessageDescription): MessageMediaFields;
