/**
 * dsh-napcat-bridge: 表情包资产库持久化仓库 (faces)
 */
import type { FaceRecord, FaceQueryOptions, FaceMoodSummary } from '../../types/index.js';
export declare class FaceRepository {
    private getDb;
    constructor(getDb: () => any);
    private mapFaceRow;
    insertFace(record: {
        id: string;
        file_path: string;
        md5: string;
        source: 'curate' | 'manual' | 'collect';
        tags: string[];
        mood?: string;
        enabled?: boolean;
        size: number;
        format: string;
    }, options?: {
        max?: number;
        evictPolicy?: 'reject' | 'evict_lru';
    }): FaceRecord & {
        duplicated?: boolean;
        restored?: boolean;
    };
    getFaceById(id: string, options?: {
        includeDeleted?: boolean;
    }): FaceRecord | null;
    getFaceByMd5(md5: string, options?: {
        includeDeleted?: boolean;
    }): FaceRecord | null;
    /**
     * 获取表情包库容概览与情绪统计 (按情绪频次降序)
     */
    getFaceMoodSummary(limitMoods?: number): FaceMoodSummary;
    /**
     * 获取供动态上下文注入的活跃表情包列表 (默认最多 DEFAULT_FACE_STORE_MAX 张)
     */
    getActiveFacesForContext(limit?: number): {
        faces: FaceRecord[];
        total: number;
    };
    queryFaces(options?: FaceQueryOptions): {
        faces: FaceRecord[];
        total: number;
        has_more: boolean;
    };
    updateFace(id: string, updates: {
        tags?: string[];
        mood?: string;
    }): FaceRecord | null;
    updateFaceFilePath(id: string, filePath: string): void;
    deleteFace(id: string): boolean;
    restoreFace(id: string): boolean;
    purgeExpiredFaces(graceDays?: number): string[];
    recordFaceUsage(id: string): void;
}
