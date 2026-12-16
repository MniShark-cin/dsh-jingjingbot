/**
 * dsh-napcat-bridge: 群文件记录解析与双记录合并去重辅助
 */
/** 同一次群文件上传在 notice 与消息段两条记录间允许的最大时间差 */
export declare const GROUP_FILE_DEDUPE_WINDOW_MS = 30000;
export interface GroupFileRowInfo {
    fileName: string;
    size?: number;
}
export interface MergedGroupFileEntry extends GroupFileRowInfo {
    row: any;
    fileId: string;
    busid: number;
    userId: string;
}
/**
 * 从群文件消息行解析文件名与大小。
 * 兼容两类历史落库形态：
 * - notice 事件：raw 为对象，文件名在 file.name / 大小在 file.size；
 * - 消息段：raw 为段数组，文件名在 file 段的 data.file / 大小在 data.file_size。
 */
export declare function parseGroupFileRowInfo(row: any): GroupFileRowInfo;
/**
 * 合并同一次群文件上传产生的双记录（notice/group_upload + 消息段）。
 * 判定条件：同 peer（调用方保证）、同文件名、时间差 ≤ 30s、上传者与大小兼容。
 * 合并策略：保留首次出现（notice）的 msg_id/time；file_id 优先 /uuid 形态；busid 优先正数。
 */
export declare function mergeDuplicateGroupFileRows(rows: any[]): MergedGroupFileEntry[];
