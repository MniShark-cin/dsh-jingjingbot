/**
 * dsh-napcat-bridge: NapCat WebSocket 网关服务端
 * 作为 OneBot 11 反向 WebSocket 服务端，处理 NapCat 客户端连接、Token 鉴权、事件分发与 API Action 调用。
 */
import type { OneBotActionResponse, OneBotMessageEvent, OneBotMetaEvent, OneBotNoticeEvent, OneBotRequestEvent } from '../types/index.js';
import type { AttachmentDescriptor } from '../attachment/types.js';
/** 出站消息成功发送后的事件（供插件自记录落库，不依赖 reportSelfMessage） */
export interface OutboundSentEvent {
    action: 'send_group_msg' | 'send_private_msg' | 'send_msg';
    /** 目标会话 peer (group_xxx / user_xxx) */
    peer: string;
    /** NapCat 返回的消息 ID（群聊可能为负数） */
    msgId: number;
    /** 发送时的 OneBot 消息段或纯文本 */
    message: unknown;
    /** 发送完成时间（毫秒时间戳） */
    time: number;
    /**
     * 发送方旁路携带的附件描述符（不进入发给 NapCat 的消息段）。
     * 适合携带仅本地可知的事实：face_id / 情绪 / 本地真实格式等。
     */
    attachments?: AttachmentDescriptor[];
}
export interface GatewayServerOptions {
    host?: string;
    port: number;
    token?: string;
    logger?: {
        info?: (...args: any[]) => void;
        warn?: (...args: any[]) => void;
        error?: (...args: any[]) => void;
        debug?: (...args: any[]) => void;
    };
    /**
     * 出站消息发送成功且拿到有效 message_id 后的回调。
     * 用于插件自身落库，避免完全依赖 NapCat 的 message_sent 上报。
     */
    onMessageSent?: (event: OutboundSentEvent) => void;
}
export type MessageHandler = (event: OneBotMessageEvent) => void | Promise<void>;
export type NoticeHandler = (event: OneBotNoticeEvent) => void | Promise<void>;
export type RequestHandler = (event: OneBotRequestEvent) => void | Promise<void>;
export type MetaHandler = (event: OneBotMetaEvent) => void | Promise<void>;
export declare class NapCatGatewayServer {
    readonly options: GatewayServerOptions;
    private wss;
    private activeSocket;
    private echoCounter;
    private pendingActions;
    private messageHandlers;
    private noticeHandlers;
    private requestHandlers;
    private metaHandlers;
    private connectHandlers;
    constructor(options: GatewayServerOptions);
    get isConnected(): boolean;
    onConnect(handler: () => void | Promise<void>): () => void;
    onMessage(handler: MessageHandler): () => void;
    onNotice(handler: NoticeHandler): () => void;
    onRequest(handler: RequestHandler): () => void;
    onMeta(handler: MetaHandler): () => void;
    private authenticate;
    start(): Promise<void>;
    private handleIncomingRaw;
    sendAction<T = any>(action: string, params?: Record<string, any>, timeoutMs?: number, attachments?: AttachmentDescriptor[]): Promise<OneBotActionResponse<T>>;
    /**
     * 出站发送成功（status ok / retcode 0 且有有效 message_id）时触发 onMessageSent。
     * 失败或无 message_id 的应答一律不触发，避免写入无法寻址的记录。
     */
    private notifyOutboundSent;
    sendGroupMsg(groupId: number | string, message: any, attachments?: AttachmentDescriptor[]): Promise<OneBotActionResponse>;
    sendPrivateMsg(userId: number | string, message: any, attachments?: AttachmentDescriptor[]): Promise<OneBotActionResponse>;
    sendMsg(peer: string, message: any, attachments?: AttachmentDescriptor[]): Promise<OneBotActionResponse>;
    /**
     * OneBot 11 get_msg: 根据 message_id 获取单条消息详情
     */
    getMsg(messageId: number | string, timeoutMs?: number): Promise<OneBotActionResponse>;
    /**
     * OneBot 11 delete_msg: 撤回单条消息
     */
    deleteMsg(messageId: number | string): Promise<OneBotActionResponse>;
    /**
     * OneBot 11 get_image: 取图片在 NapCat 侧的本机路径。
     * NapCat 源码实证 (GetImage.ts): GetImagePayloadSchema {file}，返回 data.{file, url, file_size, file_name}，
     * data.file 为 NapCat 本机原图路径 —— 入站图片四段式取图的首选段（QQ 直链对第三方进程不可用）。
     */
    getImage(file: string, timeoutMs?: number): Promise<OneBotActionResponse>;
    getForwardMsg(forwardId: string): Promise<OneBotActionResponse>;
    getGroupFileUrl(groupId: number | string, fileId: string, busid?: number): Promise<OneBotActionResponse>;
    /**
     * OneBot 11 / NapCat / SnowLuma: 获取群根目录文件与文件夹列表。
     * 用于 SnowLuma 兼容垫片：notice 事件只带 32 位 hex file_id，需换回消息段的 /uuid。
     */
    getGroupRootFiles(groupId: number | string, timeoutMs?: number): Promise<OneBotActionResponse<{
        files?: any[];
        folders?: any[];
    }>>;
    /**
     * OneBot 11 / NapCat / SnowLuma: 获取群子目录文件列表（垫片递归匹配用）。
     */
    getGroupFilesByFolder(groupId: number | string, folderId: string, timeoutMs?: number): Promise<OneBotActionResponse<{
        files?: any[];
        folders?: any[];
    }>>;
    /**
     * PF-001: OneBot 11 get_private_file_url —— 获取私聊文件下载直链。
     * NapCat 源码实证 (GetPrivateFileUrl.ts): PayloadSchema 仅 {file_id}，返回 data.url (HTTP 直链)；
     * 依赖 packet 后端 (GetPacketStatusDepends)，QQ 9.9.30-48762 起 packet 不可用会失败 ——
     * 作为私聊文件入站落盘「首选」，失败由 downloadPrivateFile 回退 get_file（任务包 §3.1 用户拍板）。
     */
    getPrivateFileUrl(fileId: string): Promise<OneBotActionResponse>;
    /**
     * PF-001: OneBot 11 get_file —— 获取文件的 NapCat 侧本地路径（不依赖 packet 后端）。
     * NapCat 源码实证 (GetFile.ts): GetFilePayloadSchema {file?, file_id?}（私聊消息标记以 file_id 传入），
     * 返回 data.{file, url, file_size, file_name}，data.file 为 NapCat 本机本地路径 ——
     * 作为私聊文件入站落盘「回退」路径（packet 不可用时仍可靠，任务包 §3.1）。
     */
    getFile(fileId: string, timeoutMs?: number): Promise<OneBotActionResponse>;
    /**
     * OneBot 11 get_group_member_info (EN-001)：获取群成员信息（含 nickname/card），
     * 用于 at 段被@者昵称归一化（NapCat at 段只有 qq）。
     */
    getGroupMemberInfo(groupId: number | string, userId: number | string): Promise<OneBotActionResponse>;
    /**
     * OneBot 11 get_group_member_list: 获取群全量成员列表
     * @param groupId 群号
     * @param noCache 是否强制穿透 NapCat 缓存 (默认 false)
     */
    getGroupMemberList(groupId: number | string, noCache?: boolean): Promise<OneBotActionResponse<any[]>>;
    /**
     * OneBot 11 get_group_info: 获取群基础信息（群名称等）
     */
    getGroupInfo(groupId: number | string): Promise<OneBotActionResponse>;
    /**
     * OneBot 11 / NapCat 扩展 get_group_detail_info: 获取群详细信息（建群时间、群介绍等）
     */
    getGroupDetailInfo(groupId: number | string): Promise<OneBotActionResponse>;
    /**
     * OneBot 11 get_stranger_info: 获取陌生人/好友信息（昵称等）
     */
    getStrangerInfo(userId: number | string): Promise<OneBotActionResponse>;
    /**
     * OneBot 11 get_friend_list: 获取好友列表
     */
    getFriendList(): Promise<OneBotActionResponse<any[]>>;
    /**
     * OneBot 11 get_group_list: 获取群列表
     */
    getGroupList(noCache?: boolean): Promise<OneBotActionResponse<any[]>>;
    /**
     * OneBot 11 / NapCat _get_group_notice: 获取群公告列表
     */
    getGroupNotice(groupId: number | string): Promise<OneBotActionResponse<any[]>>;
    /**
     * OneBot 11 / NapCat: 获取群历史消息记录 (get_group_msg_history)
     */
    getGroupMsgHistory(groupId: number | string, count?: number, messageSeq?: number | string): Promise<OneBotActionResponse<{
        messages?: any[];
    }>>;
    /**
     * OneBot 11 / NapCat: 获取好友历史消息记录 (get_friend_msg_history)
     */
    getFriendMsgHistory(userId: number | string, count?: number, messageSeq?: number | string): Promise<OneBotActionResponse<{
        messages?: any[];
    }>>;
    /**
     * NapCat 扩展 API: 获取最近活跃会话列表 (get_recent_contact)
     */
    getRecentContact(count?: number): Promise<OneBotActionResponse<any[]>>;
    /**
     * IS-S3 (v2 预留)：上传文件到群文件系统 (upload_group_file)。
     * v1 决策走消息附件（send_group_msg 带 file 段，Spec §6.2），本方法为 v2「上传到群文件
     * 系统」预留接入点（NapCat 支持该 action），文档标注 v2 预留，当前未被 send_file 调用。
     */
    uploadGroupFile(groupId: number | string, file: string, name?: string, folder?: string): Promise<OneBotActionResponse>;
    /**
     * IS-S3 (v2 预留)：上传文件到私聊会话 (upload_private_file)。
     * v1 走消息附件；本方法为 v2 预留接入点，当前未被 send_file 调用。
     */
    uploadPrivateFile(userId: number | string, file: string, name?: string): Promise<OneBotActionResponse>;
    sendPoke(userId: string | number, groupId?: string | number): Promise<OneBotActionResponse>;
    /**
     * OneBot 11 扩展 set_msg_emoji_like: 为消息贴表情回应
     */
    setMsgEmojiLike(messageId: number | string, emojiId: string | number, set?: boolean): Promise<OneBotActionResponse>;
    restart(options?: Partial<GatewayServerOptions>): Promise<void>;
    stop(): Promise<void>;
}
export * from './wait-registry.js';
export { NapCatGatewayServer as GatewayServer };
