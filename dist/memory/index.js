/**
 * dsh-napcat-bridge: Memory 插件核心模块
 * 组合 MemoryStorage 与 MemoryTools。
 * 动态提示词快照统一接入 SnapshotManager，全面贯彻 Fail-Closed 白名单防御。
 */
import { MemoryStorage } from './storage.js';
import { MemoryTools, createMemoryToolDefinitions } from '../tools/memory/index.js';
import { SnapshotManager, formatSessionRulesContext, formatUserProfilesContext, } from '../prompt/snapshot.js';
import { DEFAULT_USER_PROFILE_BUDGET_CHARS, DEFAULT_SESSION_MEMORY_BUDGET_CHARS, DEFAULT_GROUP_MEMORY_TOTAL_BUDGET_CHARS, } from '../constants/index.js';
import { resolveDshPath } from '../utils/path.js';
export * from './types.js';
export * from './storage.js';
export * from '../tools/memory/index.js';
export function setupMemoryService(ctx, options) {
    const effectiveDshHome = resolveDshPath(options.dshHome);
    const storage = new MemoryStorage(options.storageDir, effectiveDshHome);
    const getUserProfileBudget = () => options.getUserProfileBudgetChars?.() ??
        options.userProfileBudgetChars ??
        DEFAULT_USER_PROFILE_BUDGET_CHARS;
    const getSessionMemoryBudget = () => options.getSessionMemoryBudgetChars?.() ??
        options.sessionMemoryBudgetChars ??
        DEFAULT_SESSION_MEMORY_BUDGET_CHARS;
    const getGroupUserProfilesBudget = () => options.getGroupMemoryTotalBudgetChars?.() ??
        options.groupMemoryTotalBudgetChars ??
        DEFAULT_GROUP_MEMORY_TOTAL_BUDGET_CHARS;
    const tools = new MemoryTools(storage, ctx, {
        getUserProfileLimit: getUserProfileBudget,
        getSessionLimit: getSessionMemoryBudget,
    });
    const unregisters = [];
    // 1. 注册 3 个 Memory Agent 工具到 DSH ctx.tools
    const doRegisterTools = (toolsService) => {
        if (!toolsService || typeof toolsService.register !== 'function')
            return;
        const defs = createMemoryToolDefinitions(tools);
        for (const def of defs) {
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
    // 2. 统一通过 SnapshotManager 挂载会话规则与用户画像独立动态通道 (Fail-Closed 安全白名单防护)
    if (options.registerPromptContext !== false) {
        const snapshotManager = new SnapshotManager(ctx, {
            getCurrentSpeaker: options.getCurrentSpeaker,
        });
        unregisters.push(() => snapshotManager.dispose());
        const rulesDisposer = snapshotManager.registerProvider({
            name: 'napcat:session_rules',
            order: 40,
            provide: (session) => {
                const raw = storage.getSessionRulesSnapshotSync(session.peer);
                return raw ? formatSessionRulesContext(raw) : '';
            },
        });
        unregisters.push(rulesDisposer);
        const profilesDisposer = snapshotManager.registerProvider({
            name: 'napcat:user_profiles',
            order: 42,
            provide: (session) => {
                const peer = session.peer;
                const currentQQ = session.qq !== 'default' ? session.qq : undefined;
                let raw = '';
                if (session.isPrivate) {
                    raw = storage.getUserProfilesSnapshotSync(peer, [{ qq: session.qq, name: session.qq }], DEFAULT_GROUP_MEMORY_TOTAL_BUDGET_CHARS, currentQQ);
                }
                else {
                    let activeUsers = [];
                    if (options.db) {
                        try {
                            const rows = options.db.getActiveUsers(peer, 7, 15);
                            activeUsers = rows.map((r) => ({ qq: r.user_id, name: r.sender_name }));
                        }
                        catch { }
                    }
                    raw = storage.getUserProfilesSnapshotSync(peer, activeUsers, getGroupUserProfilesBudget(), currentQQ);
                }
                return raw ? formatUserProfilesContext(raw) : '';
            },
        });
        unregisters.push(profilesDisposer);
    }
    return {
        storage,
        tools,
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