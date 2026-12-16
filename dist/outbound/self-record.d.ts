/**
 * dsh-napcat-bridge: 出站消息自记录 (Outbound Self Record)
 *
 * 出站消息不依赖 NapCat 的 `reportSelfMessage` 上报：只要 OneBot 应答成功且返回
 * message_id，就立即把这条自身消息写入本地 messages 表（self = 1）。
 * 发送失败或无有效 message_id 时不落库，避免写入无法寻址的幽灵记录。
 *
 * 附件事实统一来自 `src/attachment/`：发送方可通过 `attachments` 旁路携带
 * face_id / 情绪 / 本地真实格式；未携带时从消息段推导。
 */
import { resolveLocalMediaPath } from '../attachment/classify.js';
import { normalizeOutboundSegments } from '../attachment/outbound.js';
import type { MessageRecord } from '../types/index.js';
import type { OutboundSentEvent, NapCatGatewayServer } from '../gateway/server.js';
export interface SelfRecordDeps {
    db: {
        saveMessageIfNotExists(record: MessageRecord): boolean;
        updateMessageMedia?(msgId: number, patch: Record<string, any>): void;
    };
    botQQ: string;
    senderName: string;
    getFaceByMd5?: (md5: string) => any;
    logger?: {
        debug?: (...args: any[]) => void;
        warn?: (...args: any[]) => void;
    };
}
export interface BuildSelfRecordOptions {
    botQQ: string;
    senderName: string;
    getFaceByMd5?: (md5: string) => any;
}
export interface OutboundMediaMeta {
    file_id: string | null;
    busid: number | null;
    local_path: string | null;
}
export { normalizeOutboundSegments, resolveLocalMediaPath };
/** 出站消息是否携带需要异步补全元数据的媒体段 */
export declare function hasOutboundMedia(segments: Array<Record<string, any>>): boolean;
/** 从出站消息段提取媒体元数据（payload 版本）。 */
export declare function extractOutboundMediaMeta(segments: Array<Record<string, any>>): OutboundMediaMeta;
/** 推导出站消息主导类型（与入站落库口径共用同一规则）。 */
export declare function inferOutboundMessageType(segments: Array<Record<string, any>>, isGroup: boolean): string;
/**
 * 由出站发送事件构造 self = 1 的消息记录。
 * 无有效内容时返回 null（不落库）。
 */
export declare function buildSelfMessageRecord(event: OutboundSentEvent, options: BuildSelfRecordOptions): MessageRecord | null;
/**
 * 出站发送成功后的落库入口。
 * 使用 saveMessageIfNotExists 保证与可能的 `message_sent` 上报幂等。
 */
export declare function recordOutboundSelfMessage(event: OutboundSentEvent, deps: SelfRecordDeps): MessageRecord | null;
/**
 * 异步回查 get_msg 补全出站媒体元数据（file_id / busid / raw / attachments.remote）。
 *
 * - 仅对含媒体段的消息触发；
 * - 5s 超时，任何失败只记 debug；
 * - 只补 remote；local_path 仅在 payload 版本缺失时兜底；
 * - 绝不覆盖发送方旁路携带的 local / face / kind。
 */
export declare function enrichOutboundMediaRecord(gateway: Pick<NapCatGatewayServer, 'getMsg'>, db: SelfRecordDeps['db'], record: MessageRecord, logger?: SelfRecordDeps['logger']): Promise<void>;
