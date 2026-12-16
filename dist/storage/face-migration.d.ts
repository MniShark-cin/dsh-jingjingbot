/**
 * src/storage/face-migration.ts
 * 负责在插件启动时平滑迁移存量表情包的相对路径至规范的绝对路径，
 * 并在工作区发生 cwd 漂移时自动从 profiles 目录寻回物理文件，实现全自动自愈。
 */
import type { MessageDatabase } from './database.js';
export interface FaceMigrationOptions {
    db: MessageDatabase;
    dshHome?: string;
    faceStoreDir?: string;
}
export interface FaceMigrationResult {
    migratedCount: number;
    fixedFilesCount: number;
}
export declare function migrateFaceStoragePaths(options: FaceMigrationOptions): FaceMigrationResult;
