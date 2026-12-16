/**
 * 附件描述符的序列化与存量回填。
 *
 * - `messages.attachments` 存精简描述符 JSON（不含原始段，raw 已保存）；
 * - 存量记录在一次性迁移中尽量回填：优先从 raw 消息段解析，raw 不可用时
 *   再用结构化列（type / file_id / busid / local_path）保守合成；
 * - 确实无法回填的记录保持 NULL，绝不编造事实；
 * - 任意非法 JSON 一律回退空数组，绝不抛错阻断历史读取。
 */
import type { AttachmentDescriptor, AttachmentKind, AttachmentOrigin } from './types.js';
/** 可回填的落库主导类型（text / reply / at 等非附件类型不在其中）。 */
export declare function isAttachmentKind(value: unknown): value is AttachmentKind;
/** 序列化描述符数组；空数组返回 null（DB 列保持 NULL）。 */
export declare function serializeAttachments(descriptors: ReadonlyArray<AttachmentDescriptor>): string | null;
/** 反序列化描述符数组；非法输入返回空数组。 */
export declare function deserializeAttachments(value: string | null | undefined): AttachmentDescriptor[];
/** 从 raw 消息段解析描述符（用于 `attachments` 列缺失的旧记录）。 */
export declare function descriptorsFromRaw(raw: string | null | undefined, ctx: {
    origin: AttachmentOrigin;
    isGroup: boolean;
}): AttachmentDescriptor[];
export interface AttachmentBackfillRow {
    peer: string;
    /** 0/1；存量记录可能为数字或布尔 */
    self?: number | boolean | null;
    type?: string | null;
    content?: string | null;
    raw?: string | null;
    file_id?: string | null;
    busid?: number | null;
    local_path?: string | null;
}
/**
 * 为一条存量记录生成可回填的描述符 JSON。
 *
 * 回填顺序：
 * 1. raw 能解析出至少一个附件描述符 → 直接使用（信息最全，含 face）；
 * 2. raw 不可用 → 用结构化列保守合成（仅在确有 file_id / busid / local_path 时）；
 * 3. 两者都拿不到事实 → 返回 null，DB 列保持 NULL。
 */
export declare function backfillAttachmentJson(row: AttachmentBackfillRow): string | null;
