/**
 * dsh-napcat-bridge: SQLite 消息存储模块 (Facade 门面)
 * 管理数据库生命周期并将具体的领域操作委托给专职 Repository
 */
import type { SlangEntry, ListGroupFilesParams, ListGroupFilesResult, MessageRecord, ReadChatHistoryParams, ReadChatHistoryResult, FaceRecord, FaceQueryOptions, FaceMoodSummary, ScheduledTaskRecord, ScheduledTaskStatus } from '../types/index.js';
import { KvRepository, SessionRepository, type SessionStateRecord, TaskRepository, SlangRepository, FaceRepository, MessageRepository } from './repositories/index.js';
export { formatDateTime, parseTimeValue } from './time-parser.js';
export type { SessionStateRecord } from './repositories/session.repo.js';
export declare class MessageDatabase {
    readonly dbPath: string;
    private db;
    readonly kvRepo: KvRepository;
    readonly sessionRepo: SessionRepository;
    readonly taskRepo: TaskRepository;
    readonly slangRepo: SlangRepository;
    readonly faceRepo: FaceRepository;
    readonly messageRepo: MessageRepository;
    constructor(dbPath: string);
    init(): void;
    private ensureDb;
    saveMessage(record: MessageRecord): void;
    hasMessage(msgId: number): boolean;
    getLatestMessageTime(peer: string): number | null;
    saveMessageIfNotExists(record: MessageRecord): boolean;
    readHistory(peer: string, params?: ReadChatHistoryParams): ReadChatHistoryResult;
    listGroupFiles(peer: string, params?: ListGroupFilesParams): ListGroupFilesResult;
    findGroupFileSibling(peer: string, fileName: string, time: number, size?: number): MessageRecord | null;
    getActiveUsers(peer: string, days?: number, limit?: number): Array<{
        user_id: string;
        sender_name: string;
        last_active: number;
    }>;
    hasNewImageMessages(peer: string, sinceMsgId?: number): {
        hasNew: boolean;
        latestMsgId: number;
    };
    getLatestMsgId(peer: string): number;
    markRecalled(msgId: number): void;
    getMessage(msgId: number): MessageRecord | null;
    getByFileId(fileId: string): MessageRecord | null;
    getByFingerprint(fingerprint: string): MessageRecord | null;
    updateLocalPath(msgId: number, localPath: string, fingerprint?: string | null): void;
    updateMessageMedia(msgId: number, patch: {
        file_id?: string | null;
        busid?: number | null;
        local_path?: string | null;
        raw?: string;
        attachments?: string | null;
    }): void;
    updateLocalPathByFileId(fileId: string, localPath: string, fingerprint?: string | null): void;
    clearLocalPath(localPath: string): void;
    saveSessionState(state: SessionStateRecord): void;
    getSessionState(peer: string): SessionStateRecord | null;
    getAllSessionStates(): SessionStateRecord[];
    getPluginConfig(key: string): string | null;
    setPluginConfig(key: string, value: string): void;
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
    getFaceMoodSummary(limitMoods?: number): FaceMoodSummary;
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
    createScheduledTask(task: ScheduledTaskRecord): void;
    getScheduledTask(id: string): ScheduledTaskRecord | null;
    listScheduledTasks(peer: string, status?: ScheduledTaskStatus): ScheduledTaskRecord[];
    updateScheduledTask(id: string, updates: Partial<Pick<ScheduledTaskRecord, 'prompt' | 'next_run_at' | 'recurring_rule' | 'type'>>): boolean;
    cancelScheduledTask(id: string): boolean;
    completeScheduledTask(id: string, nextRunAt?: number): boolean;
    getPendingScheduledTasks(thresholdTime?: number): ScheduledTaskRecord[];
    getSlangEntry(term: string, incrementQueryCount?: boolean): SlangEntry | null;
    insertSlangEntry(entry: {
        term: string;
        tags?: string;
        definition: string;
        example?: string;
    }): SlangEntry;
    updateSlangEntry(term: string, updates: {
        new_term?: string;
        tags?: string;
        definition?: string;
        example?: string;
    }): SlangEntry | null;
    deleteSlangEntry(term: string): boolean;
    querySlangEntries(options?: {
        keyword?: string;
        offset?: number;
        limit?: number;
    }): {
        entries: SlangEntry[];
        total: number;
    };
    getAllSlangEntriesForContext(): Array<{
        term: string;
        tags: string;
    }>;
    getSlangCount(): number;
    evictSlangEntryLru(): SlangEntry | null;
    close(): void;
}
