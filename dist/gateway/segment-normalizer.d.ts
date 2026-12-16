/**
 * dsh-napcat-bridge: 消息段归一化模块
 * 专职 OneBot 消息段 AST 归一化、表情/附件渲染与 MD5 提取。
 */
import type { OneBotMessageEvent, FaceRecord } from '../types/index.js';
export interface MatchedFaceInfo {
    id: string;
    mood?: string | null;
    tags?: string[] | null;
}
/**
 * 格式化已收藏表情包在聊天上下文中的语义占位符。
 * 格式示例：[表情包: face_12345678 (情绪: 嘲讽)] 或 [表情包: face_12345678]
 * 说明：SystemPrompt 中已全量注入表情库各 ID 对应的详细标签，入站仅需保留 face_id 与情绪意图，避免重复注入标签。
 */
export declare function formatFacePlaceholder(face: MatchedFaceInfo, localPath?: string | null): string;
export interface ParseNormalizedContentOptions {
    getFaceByMd5?: (md5: string) => FaceRecord | null | undefined;
}
/**
 * EN-001: 把 at 段归一化文本中的裸 @QQ号 替换为 @昵称(QQ号)。
 * - 仅替换由 at 段产生的 "@<qq>" 字面（纯文本手敲的 "@昵称" 不含数字，保持原样）；
 * - 同一 qq 去重，一次解析多次替换；
 * - 解析器缺失/失败/查无昵称时保持裸 @QQ号，绝不中断或抛错。
 */
export declare function resolveAtNicknames(content: string, atQQs: string[], groupId: number | string | undefined, resolveNickname?: (groupId: number | string, qq: string) => Promise<string | undefined>): Promise<string>;
export declare function parseNormalizedContent(event: OneBotMessageEvent, options?: ParseNormalizedContentOptions): {
    content: string;
    images: string[];
    replyId?: number;
    atQQs: string[];
};
