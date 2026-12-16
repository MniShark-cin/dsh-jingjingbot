/**
 * dsh-napcat-bridge: 本地资源下载、两级去重与 7 天 TTL 清理模块
 * 管理图片、表情包与文件的本地缓存落盘、两级去重（file_id 索引 + SHA-256 指纹）以及过期文件清理。
 */
import type { Context } from '@deepseek-ai/cordis';
import type { MessageDatabase } from './database.js';
export interface MediaStorageOptions {
    dshHome?: string;
    downloadDir?: string;
    db?: MessageDatabase | null;
    ttlDays?: number;
}
export interface SaveResourceOptions {
    type?: 'image' | 'sticker' | 'files' | 'file';
    sessionId?: string;
    fileId?: string | null;
    filename?: string;
    ext?: string;
}
export interface SaveResourceResult {
    localPath: string;
    fingerprint: string;
    deduplicated: boolean;
    level?: 1 | 2;
    md5?: string;
}
/**
 * 根据文件头魔数推断文件扩展名
 * 支持: GIF (GIF89a/GIF87a), PNG (\x89PNG), JPEG (\xFF\xD8), WebP (RIFF....WEBP)
 */
/**
 * 计算 Buffer 的 MD5 十六进制字符串
 */
export declare function computeBufferMd5(buffer: Buffer): string;
/**
 * 计算本地文件的 MD5 十六进制字符串（若文件不存在或读取失败返回 null）
 */
export declare function computeFileMd5(filePath: string): string | null;
/**
 * 检测 Buffer 是否为 NTQQ 本地缓存的商城表情 (marketface) 混淆加密数据
 *
 * 机制：NTQQ 在本地 Emoji/marketface 目录下缓存的动图主文件，
 * 会采用 50 字节周期异或混淆（每 50 字节前 20 字节异或 0xFF，后 30 字节明文不变）。
 * 导致标准 GIF89a / GIF87a 头被混淆为：
 *   'G'(0x47) ^ 0xFF = 0xB8
 *   'I'(0x49) ^ 0xFF = 0xB6
 *   'F'(0x46) ^ 0xFF = 0xB9
 *   '8'(0x38) ^ 0xFF = 0xC7
 *   '9'(0x39) ^ 0xFF = 0xC6  或  '7'(0x37) ^ 0xFF = 0xC8
 *   'a'(0x61) ^ 0xFF = 0x9E
 */
export declare function isEncryptedNtqqMarketFace(buffer: Buffer): boolean;
/**
 * 解密 NTQQ 商城表情 (marketface) 混淆数据为标准 GIF89a/GIF87a
 *
 * 算法：(offset % 50 < 20) ? (byte ^ 0xFF) : byte
 * 注：该变换为对合运算（Involution），解密与加密操作完全同构且对称。
 */
export declare function decryptNtqqMarketFace(buffer: Buffer): Buffer;
export declare function detectBufferExt(buffer: Buffer): string | undefined;
export declare class MediaStorageManager {
    readonly downloadRoot: string;
    readonly ttlDays: number;
    private db;
    constructor(options?: MediaStorageOptions);
    setDatabase(db: MessageDatabase): void;
    getDownloadDir(type: 'image' | 'sticker' | 'files' | 'file', sessionId?: string): string;
    computeHash(buffer: Buffer): string;
    /**
     * 一级去重只读查询：file_id 命中且文件仍在 → 返回现有落盘路径。
     * 供入站图片解析在调用 NapCat 之前短路（避免重复取图）。
     */
    lookupCached(fileId?: string | null): {
        localPath: string;
        fingerprint: string;
    } | null;
    /**
     * 两级去重并落盘保存 Buffer 数据
     */
    saveBuffer(buffer: Buffer, options?: SaveResourceOptions): Promise<SaveResourceResult>;
    /**
     * 从 URL 或现有本地路径下载并落盘
     */
    downloadAndSave(urlOrPath: string, options?: SaveResourceOptions): Promise<SaveResourceResult>;
    /**
     * 7 天 TTL 清理任务
     */
    cleanExpired(ttlDays?: number): Promise<{
        deletedFiles: number;
        freedBytes: number;
    }>;
}
/**
 * 递归扫描并清理过期媒体文件
 */
export declare function cleanExpiredMedia(downloadRoot: string, ttlDays?: number, db?: MessageDatabase): Promise<{
    deletedFiles: number;
    freedBytes: number;
}>;
/**
 * 启动媒体 TTL 清理定时任务
 * @param ctx 上下文对象
 * @param manager 媒体存储管理器
 * @param intervalMs 周期性清理间隔，默认 24 小时 (24 * 60 * 60 * 1000)
 * @param initialDelayMs 启动后初次执行延迟（毫秒），默认 5000ms（5 秒后自动执行首轮清理，清理离线停机期间积累的超期文件）
 */
export declare function startMediaCleanupTask(ctx: Context | any, manager: MediaStorageManager, intervalMs?: number, initialDelayMs?: number): () => void;
