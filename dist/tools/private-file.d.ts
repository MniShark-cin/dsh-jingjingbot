/**
 * dsh-napcat-bridge: 私聊文件入站即时落盘助手 (PF-001)
 *
 * 私聊文件「占位假成功」接线整改核心助手（任务包《私聊文件入站落盘整改》§3.1 用户拍板两级退化）：
 *   首选 get_private_file_url：拿 data.url（HTTP 直链）→ mediaManager.downloadAndSave 落盘
 *       （NapCat 源码实证该接口依赖 packet 后端，QQ 9.9.30-48762 起可能不可用，见 GetPrivateFileUrl.ts）；
 *   回退 get_file：拿 NapCat 侧本地路径 → windowsPathToWsl 翻译为 /mnt/<drive>/… → 校验存在 →
 *       拷入 napcat/downloads/files/<peer>/（不依赖 packet，见 GetFile.ts）；
 *   两路都失败：返回清晰错误（文件下载失败: <具体环节原因>…），绝不返回占位假路径。
 *
 * 目录约定（任务包 §3.2，沿用现有体系不新建）：落盘到 files/<peer>/（peer=user_<qq>）。
 */
import type { NapCatGatewayServer } from '../gateway/server.js';
import type { MediaStorageManager } from '../storage/media.js';
export interface DownloadPrivateFileLogger {
    info?: (...args: any[]) => void;
    warn?: (...args: any[]) => void;
    error?: (...args: any[]) => void;
    debug?: (...args: any[]) => void;
}
export interface DownloadPrivateFileOptions {
    fileId: string;
    /** 落盘 peer（user_<qq>），缺失时回退 common（仅工具缺上下文场景） */
    peer?: string;
    /**
     * 消息上下文 busid（NapCat GetPrivateFileUrl/GetFile 的 PayloadSchema 均不消费该字段，
     * 保留为调用上下文与后续 NapCat 版本兼容预留）
     */
    busid?: number | null;
    /** 保存文件名建议（入站时取段内 file_name/file，外部来源不可信，统一 basename 规整） */
    filename?: string;
    gateway: NapCatGatewayServer | null | undefined;
    mediaManager: MediaStorageManager | null | undefined;
    logger?: DownloadPrivateFileLogger;
}
export interface DownloadPrivateFileResult {
    ok: boolean;
    localPath: string | null;
    fingerprint?: string | null;
    /** 具体环节原因（双失败时呈现完整两路原因，绝不占位） */
    error?: string;
    /** 成功路径: 'url' = get_private_file_url 直链；'local' = get_file 本地路径 |
     *  null = 未成功 */
    via: 'url' | 'local' | null;
}
export declare function downloadPrivateFile(options: DownloadPrivateFileOptions): Promise<DownloadPrivateFileResult>;
