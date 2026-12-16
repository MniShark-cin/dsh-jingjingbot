/**
 * dsh-napcat-bridge: 离线消息同步与去重引擎 (Offline Message Syncer)
 * 当插件连接或重连 NapCat 网关时，自动联网检测最近活跃会话并增量拉取插件离线期间的消息记录，
 * 幂等写入 SQLite 数据库以补全历史记录与记忆上下文，纯后台静默同步，绝不唤醒 Agent。
 */
import type { NapCatGatewayServer } from './server.js';
import type { MessageDatabase } from '../storage/database.js';
import type { MessageRecord } from '../types/index.js';
export interface OfflineSyncerOptions {
    gateway: NapCatGatewayServer;
    db: MessageDatabase;
    botQQ?: string;
    logger?: {
        info?: (...args: any[]) => void;
        warn?: (...args: any[]) => void;
        error?: (...args: any[]) => void;
        debug?: (...args: any[]) => void;
    };
    /** 探测最近联系人数量，默认 30 */
    recentCount?: number;
    /** 单个会话最大补全拉取条数，默认 100 */
    maxPerPeer?: number;
    /** 单次分页拉取条数，默认 30 */
    pageSize?: number;
}
export interface OfflineSyncResult {
    peersChecked: number;
    peersSynced: number;
    messagesInserted: number;
    errors: Array<{
        peer: string;
        error: string;
    }>;
}
/**
 * 将 OneBot 11 原始消息格式转换为规范化的 MessageRecord
 */
export declare function convertOneBotToRecord(event: any, botQQ?: string, targetPeer?: string, options?: {
    getFaceByMd5?: (md5: string) => any;
}): MessageRecord | null;
export declare class OfflineMessageSyncer {
    private isSyncing;
    private readonly gateway;
    private readonly db;
    private readonly botQQ;
    private readonly logger;
    private readonly recentCount;
    private readonly maxPerPeer;
    private readonly pageSize;
    constructor(options: OfflineSyncerOptions);
    /**
     * 执行离线历史消息检测与增量补全
     */
    sync(): Promise<OfflineSyncResult>;
}
