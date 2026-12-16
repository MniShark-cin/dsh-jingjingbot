/**
 * src/storage/slang-migration.ts
 * 负责在插件启动时平滑迁移存量黑话 Markdown 文件 (.dsh/napcat/slang/slang.md) 至 SQLite 数据库。
 * 遵循原则：
 * 1. 启动时自动将现有的标题+释义+例句平滑迁移到 SQLite 表；
 * 2. 存量词条标签 (tags) 保持为空，不通过程序自作聪明地机械提取，留待后续模型/用户在自然交互中维护；
 * 3. 绝不自动删除旧文件夹、旧目录及旧 Markdown 文件，保留物理资产安全底线。
 */
import type { MessageDatabase } from './database.js';
export interface SlangMigrationOptions {
    db: MessageDatabase;
    dshHome?: string;
    storagePath?: string;
}
export interface SlangMigrationResult {
    migratedCount: number;
    totalFound: number;
}
/**
 * 解析紧凑 Markdown 中的旧版黑话词条
 * 格式: - **{term}**：{definition}（例：{example}）
 */
export declare function parseLegacySlangMarkdown(content: string): Array<{
    term: string;
    definition: string;
    example: string;
}>;
/**
 * 执行黑话存量数据平滑迁移
 */
export declare function migrateSlangStorage(options: SlangMigrationOptions): SlangMigrationResult;
