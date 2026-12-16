/**
 * dsh-napcat-bridge: 黑话学习套件核心模块
 * 组合 SlangStorage, SlangTools 与 SystemPrompt 动态段注入。
 */
import { SlangStorage } from './storage.js';
import { createSlangToolDefinitions } from '../tools/slang/index.js';
import { DEFAULT_SLANG_MAX_ENTRIES, DEFAULT_SLANG_EVICT_POLICY, DEFAULT_SLANG_STORAGE_PATH, DEFAULT_DATABASE_PATH, } from '../constants/index.js';
import { resolveDshPath } from '../utils/path.js';
import { migrateSlangStorage } from '../storage/slang-migration.js';
import { SnapshotManager, formatSlangContext } from '../prompt/snapshot.js';
export * from './storage.js';
export * from '../tools/slang/index.js';
/**
 * 装配并启动 Slang 服务
 */
export function setupSlangService(ctx, options = {}) {
    const effectiveDshHome = resolveDshPath(options.dshHome);
    const getMaxEntries = () => options.getMaxEntries?.() ??
        (typeof options.maxEntries === 'function' ? options.maxEntries() : options.maxEntries) ??
        DEFAULT_SLANG_MAX_ENTRIES;
    const getEvictPolicy = () => options.getEvictPolicy?.() ??
        (typeof options.evictPolicy === 'function' ? options.evictPolicy() : options.evictPolicy) ??
        DEFAULT_SLANG_EVICT_POLICY;
    const getEnabled = () => options.getEnabled?.() ??
        (typeof options.enabled === 'function' ? options.enabled() : options.enabled) ??
        true;
    // 1. 初始化 Storage
    const storage = new SlangStorage(options.db || options.storagePath || DEFAULT_DATABASE_PATH, getMaxEntries, getEvictPolicy, effectiveDshHome);
    // 2. 存量旧版 Markdown 平滑迁移（若有且不删物理文件）
    try {
        migrateSlangStorage({
            db: storage.getDatabase(),
            dshHome: effectiveDshHome,
            storagePath: options.storagePath || DEFAULT_SLANG_STORAGE_PATH,
        });
    }
    catch { }
    const toolDefs = createSlangToolDefinitions(storage);
    const unregisters = [];
    // 3. 注册 Slang 工具到 DSH ctx.tools
    const doRegisterTools = (toolsService) => {
        if (!toolsService || typeof toolsService.register !== 'function')
            return;
        for (const def of toolDefs) {
            if (typeof toolsService.get === 'function' && toolsService.get(def.name)) {
                continue;
            }
            unregisters.push(toolsService.register(def));
        }
    };
    if (options.registerGlobalTools !== false) {
        const initialTools = typeof ctx.get === 'function' ? ctx.get('tools') : undefined;
        if (initialTools) {
            doRegisterTools(initialTools);
        }
        const checkReadyTools = () => {
            const readyTools = typeof ctx.get === 'function' ? ctx.get('tools') : undefined;
            if (readyTools)
                doRegisterTools(readyTools);
        };
        const appReady = typeof ctx.get === 'function' ? ctx.get('appReady') : undefined;
        if (appReady && typeof appReady.onReady === 'function') {
            appReady.onReady(checkReadyTools);
        }
        ctx.on?.('ready', checkReadyTools);
    }
    // 4. 注册 systemPrompt.context 动态黑话段，统一通过 SnapshotManager 享受严格 Fail-Closed 白名单防护
    if (options.registerPromptContext !== false) {
        const snapshotManager = new SnapshotManager(ctx);
        const promptDisposer = snapshotManager.registerProvider({
            name: 'napcat:slang',
            order: 45,
            provide: () => {
                if (!getEnabled()) {
                    return '';
                }
                const rawMarkdown = storage.getRawMarkdownSync();
                if (!rawMarkdown || !rawMarkdown.trim()) {
                    return '';
                }
                return formatSlangContext(rawMarkdown.trim());
            },
        });
        unregisters.push(promptDisposer);
    }
    return {
        storage,
        tools: toolDefs,
        dispose: () => {
            for (const unreg of unregisters) {
                try {
                    unreg();
                }
                catch { }
            }
        },
    };
}
//# sourceMappingURL=index.js.map