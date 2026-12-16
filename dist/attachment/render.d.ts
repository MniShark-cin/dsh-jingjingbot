/**
 * 唯一附件文本渲染入口。
 *
 * 入站、出站、引用重解析、历史重放共用同一套文案：
 * - 命中表情库 → `[表情包: <face_id> (情绪: <mood>) 路径: <local_path>]`（入站/出站完全一致）；
 * - 未命中表情库表情包 → `[表情包: <clean_summary> 路径: <local_path>]`；
 * - 普通图片 → `[图片:<local_path>]`；
 * - 一律展示 OS 路径，绝不把 `file:///` URI 暴露给模型或历史；
 * - 远端 file_id 与本地格式互不推断。
 */
import type { AttachmentDescriptor } from './types.js';
/** 与既有 formatFacePlaceholder 保持完全一致的文案，支持附带本地路径。 */
export declare function formatFacePlaceholder(face: {
    id: string;
    mood?: string | null;
}, localPath?: string | null): string;
/** 清洗表情包 summary，去除 NapCat 原生携带的外层方括号，如 "[动画表情]" -> "动画表情"。 */
export declare function cleanStickerSummary(summary?: string | null): string;
/**
 * 渲染单个附件描述符；未知 kind 返回 null（由调用方兜底占位）。
 */
export declare function renderAttachment(descriptor: AttachmentDescriptor | null | undefined): string | null;
/** 批量渲染；null 项直接跳过。 */
export declare function renderAttachments(descriptors: ReadonlyArray<AttachmentDescriptor>): string[];
