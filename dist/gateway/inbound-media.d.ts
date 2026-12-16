/**
 * dsh-napcat-bridge: 入站图片/表情包解析落盘（四段式主路）
 *
 * 背景（devlog/修复方案-媒体直链失效与回退落盘_261030.md）：
 *   QQ 消息段里的 `gchat.qpic.cn/download?appid=…&fileid=…&rkey=…` 直链对第三方进程不成立，
 *   即使刚收到消息也立刻返回 `{"retcode":-5503007,"retmsg":"download url has expired"}`；
 *   而 NapCat 的 get_image / get_file 走 QQ 客户端自己的取图链路，稳定返回本机原图路径。
 *
 * 因此取图不再是「直链失败后顺手探测一下」，而是四段式主路（串行、首个成功即返回）：
 *   1. get_image({file})              → NapCat 本机路径（最可靠，优先）
 *   2. get_file({file_id})            → 同上，兼容不同 NapCat 版本
 *   3. HTTP 直链（段内 url）          → multimedia.nt.qq.com.cn / gchatpic_new 这类仍可用的 host
 *   4. get_msg({message_id}) 刷新直链 → 最后兜底，同时验证「新签发的 rkey 是否可用」
 *
 * 任一路拿到字节后一律经 MediaStorageManager 复制进我们自己的 downloads/<type>/<peer>/，
 * 绝不把 NapCat 缓存路径直接写进消息记录（QQ 清缓存/升级会让它变成死链，且绕过 TTL 与去重体系）。
 */
import type { OneBotActionResponse } from '../types/index.js';
import type { MediaStorageManager } from '../storage/media.js';
/** 只用到的 NapCat Action 子集（便于测试注入） */
export interface InboundImageGateway {
    getImage?: (file: string) => Promise<OneBotActionResponse>;
    getFile?: (fileId: string) => Promise<OneBotActionResponse>;
    getMsg?: (messageId: number | string) => Promise<OneBotActionResponse>;
}
export interface InboundImageLogger {
    info?: (...args: any[]) => void;
    warn?: (...args: any[]) => void;
    debug?: (...args: any[]) => void;
    error?: (...args: any[]) => void;
}
export interface ResolveInboundImageInput {
    /** 落盘 peer 目录（group_<群号> / user_<QQ>） */
    peer: string;
    isSticker: boolean;
    /** 段内 data.url（QQ 直链，可能对第三方不可用） */
    url?: string;
    /** 段内 data.file（QQ 的 MD5 伪文件名，同时是 get_image 的入参） */
    file?: string;
    /** 段内 data.file_id（部分版本无此字段，缺省用 data.file 代替） */
    fileId?: string;
    /** 段内 data.file_size（用于核对拿到的是否原图） */
    declaredSize?: number | string;
    /** 段内 data.local_path（NapCat 已解析到本机的路径，最优先，且不再重复问 NapCat） */
    localPath?: string;
    /** 段内消息 ID（get_msg 刷新直链用） */
    msgId?: number;
    emojiPackageId?: number | string;
    emojiId?: string;
    /** NapCat / NTQQ 数据存储根目录 (同机部署直读缓存) */
    dataDir?: string;
    /** Bot 自身 QQ 号 (用于精准匹配 NTQQ 目录) */
    botQQ?: string;
    gateway?: InboundImageGateway | null;
    mediaManager: MediaStorageManager;
    logger?: InboundImageLogger;
}
export type InboundImageVia = 'cache' | 'nt_cache' | 'segment_local_path' | 'get_image' | 'get_file' | 'url' | 'get_msg_url';
export interface InboundImageAttempt {
    via: InboundImageVia;
    ok: boolean;
    error?: string;
}
export interface InboundImageResult {
    ok: boolean;
    localPath?: string;
    fingerprint?: string;
    md5?: string;
    via?: InboundImageVia;
    /** 本地字节数与消息段声明 file_size 不一致（疑似缩略图），仅告警不改选路 */
    sizeMismatch?: boolean;
    attempts: InboundImageAttempt[];
    error?: string;
}
export declare function setLearnedNtqqDir(dir: string | null): void;
export declare function getLearnedNtqqDir(): string | null;
export declare function extractNtqqRoot(p: string): string | null;
export declare function learnNtqqDirFromPath(filePath: string): void;
export declare function detectNtqqUserDataDir(configuredDir?: string): string | null;
export interface FindNtqqCachedImageOptions {
    dataDir?: string;
    botQQ?: string;
    file: string;
    emojiPackageId?: number | string;
    emojiId?: string;
    isSticker?: boolean;
}
export declare function findNtqqCachedImage(options: FindNtqqCachedImageOptions): string | null;
/**
 * 入站图片/表情包解析：四段式取图 + 统一复制落盘。
 * 任何一段失败都只记录原因并继续下一段；四段全失败返回 ok:false（调用方保持既有基线行为）。
 */
export declare function resolveInboundImage(input: ResolveInboundImageInput): Promise<InboundImageResult>;
