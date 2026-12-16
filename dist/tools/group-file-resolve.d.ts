/**
 * SnowLuma 群文件 file_id 兼容垫片
 *
 * 背景：SnowLuma 的 group_upload notice 事件落库为 32 位 hex file_id，而它的
 * get_group_file_url 只接受消息段里的 /uuid 形态；直接拿 notice file_id 请求会报
 * `文件 file_id 错误`。本模块只在原始请求失败后触发，按以下顺序换回可用引用：
 *   1. 本地消息库中同一次上传的消息段兄弟记录（零额外协议端请求）；
 *   2. 群根目录 / 子目录文件列表按文件名（与大小、上传时间）匹配。
 *
 * NapCat 主路径（首次请求即成功）不会调用本模块，保证既有业务零回归。
 */
import type { MessageRecord } from '../types/index.js';
export interface GroupFileResolverGateway {
    getGroupRootFiles(groupId: number | string, timeoutMs?: number): Promise<{
        status?: string;
        retcode?: number;
        data?: {
            files?: any[];
            folders?: any[];
        };
    }>;
    getGroupFilesByFolder(groupId: number | string, folderId: string, timeoutMs?: number): Promise<{
        status?: string;
        retcode?: number;
        data?: {
            files?: any[];
            folders?: any[];
        };
    }>;
}
export interface GroupFileResolverDb {
    getByFileId?(fileId: string): MessageRecord | null;
    findGroupFileSibling?(peer: string, fileName: string, time: number, size?: number): MessageRecord | null;
}
export interface ResolveGroupFileOptions {
    gateway: GroupFileResolverGateway;
    db?: GroupFileResolverDb | null;
    groupId: number | string;
    fileId: string;
    fileName?: string;
    time?: number;
    size?: number;
    busid?: number;
}
export interface ResolvedGroupFileReference {
    fileId: string;
    busid?: number;
}
/** 清空目录快照缓存（测试隔离与配置变更时调用） */
export declare function clearGroupFileResolverCache(): void;
/**
 * 将不可用的群文件 file_id 解析为协议端可接受的引用。
 * 返回 null 表示无法解析，调用方应保留原始请求的报错。
 */
export declare function resolveGroupFileReference(options: ResolveGroupFileOptions): Promise<ResolvedGroupFileReference | null>;
