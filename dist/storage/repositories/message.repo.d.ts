/**
 * dsh-napcat-bridge: 消息记录与群文件持久化仓库 (messages)
 */
import type { ListGroupFilesParams, ListGroupFilesResult, MessageRecord, ReadChatHistoryParams, ReadChatHistoryResult, FaceRecord } from '../../types/index.js';
export declare class MessageRepository {
    private getDb;
    private getFaceById?;
    constructor(getDb: () => any, getFaceById?: ((id: string, options?: {
        includeDeleted?: boolean;
    }) => FaceRecord | null) | undefined);
    saveMessage(record: MessageRecord): void;
    /**
     * 检查指定消息 ID 是否已存在
     */
    hasMessage(msgId: number): boolean;
    /**
     * 获取指定会话 peer 在本地数据库中的最新一条消息时间戳（毫秒）
     * 若该 peer 尚无任何历史消息，返回 null
     */
    getLatestMessageTime(peer: string): number | null;
    /**
     * 离线补全安全入库：仅在消息不存在时插入，已存在时幂等忽略且绝不覆盖已有记录（保护已有 local_path 等）
     * @returns true 表示成功插入新记录，false 表示已存在而忽略
     */
    saveMessageIfNotExists(record: MessageRecord): boolean;
    readHistory(peer: string, params?: ReadChatHistoryParams): ReadChatHistoryResult;
    listGroupFiles(peer: string, params?: ListGroupFilesParams): ListGroupFilesResult;
    /**
     * 查找同一次群文件上传产生的消息段兄弟记录（file_id 为 /uuid 形态）。
     * 用于 SnowLuma 兼容垫片：notice 事件只带 32 位 hex file_id，需换回可用形态。
     */
    findGroupFileSibling(peer: string, fileName: string, time: number, size?: number): MessageRecord | null;
    /**
     * 获取指定 peer 在过去特定时间内（默认 7 天）活跃发言的非机器人用户列表，按最后发言时间降序排列
     */
    getActiveUsers(peer: string, days?: number, limit?: number): Array<{
        user_id: string;
        sender_name: string;
        last_active: number;
    }>;
    /**
     * 检查指定 peer 在特定 msg_id 之后是否有新到达的用户图片/贴图消息 (严格限制 self = 0)
     */
    hasNewImageMessages(peer: string, sinceMsgId?: number): {
        hasNew: boolean;
        latestMsgId: number;
    };
    /**
     * 获取指定 peer 的最大 msg_id (用于初始化最后巡检位置)
     */
    getLatestMsgId(peer: string): number;
    /**
     * 标记消息已撤回。
     * - 机器人自身消息：仅置 recalled=1，保留原文（上下文压缩后仍能回溯自己说过什么）；
     * - 他人消息：内容替换为占位符（不保留被撤回者原文）。
     */
    markRecalled(msgId: number): void;
    getMessage(msgId: number): MessageRecord | null;
    getByFileId(fileId: string): MessageRecord | null;
    getByFingerprint(fingerprint: string): MessageRecord | null;
    updateLocalPath(msgId: number, localPath: string, fingerprint?: string | null): void;
    /**
     * 出站媒体元数据补全：仅更新传入的字段（file_id / busid / local_path / raw / attachments），
     * 绝不覆盖未传入的已有值，保证 get_msg 回填失败时 payload 版本仍然可用。
     */
    updateMessageMedia(msgId: number, patch: {
        file_id?: string | null;
        busid?: number | null;
        local_path?: string | null;
        raw?: string;
        attachments?: string | null;
    }): void;
    updateLocalPathByFileId(fileId: string, localPath: string, fingerprint?: string | null): void;
    clearLocalPath(localPath: string): void;
}
