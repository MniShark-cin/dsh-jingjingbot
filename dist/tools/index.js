/**
 * dsh-napcat-bridge: Agent 工具集聚合门面
 *
 * 聚合导出所有领域工具工厂、执行逻辑及类型定义，
 * 并提供 registerAgentTools 统一装配管线。
 */
import { resolveDshPath } from '../utils/path.js';
import { DEFAULT_FACE_STORE_DIR } from '../constants/index.js';
// 1. 公共基础设施
export * from './common/context.js';
export * from '../utils/lossless-json.js';
export * from './pagination.js';
export { normalizePeer } from './common/context.js';
// 2. 领域工具集 Re-export
export * from './messaging/index.js';
export * from './chat-history/index.js';
export * from './face/index.js';
export * from './qzone/index.js';
export * from './contact/index.js';
export * from './agent-ipc/index.js';
import { createFollowUpTool } from './follow-up.js';
import { createSendVoiceTool } from './voice/send-voice.js';
import { createSingTool, createFetchTool, createSingSnippetTool, createSingEngineTool } from './sing.js';
import { createMuteMemberTool } from './contact/mute-member.js';
import { createSetAvatarTool } from './avatar.js';
import { createRunShellTool } from './run-shell.js';
import { createServerCmdTool } from './server-cmd.js';
import { createDiaryTool } from './diary.js';
import { createServerPowerTool } from './server-power.js';
import { createServerStatusTool } from './server-status.js';
import { createMachinePowerTool } from './machine-power.js';
import { createGuideSearchTool } from './guide-search.js';
import { createMcChatTool } from './mc-chat.js';
import { createRecipeSearchTool } from './recipe-search.js';
import { createGroupPollTool } from './group-poll.js';
import { createEvolutionTools } from '../evolution/tools.js';
export * from './resource/index.js';
export * from './file-source.js';
export * from './private-file.js';
export * from './group-file-resolve.js';
export * from './scheduler.js';
export * from './memory/index.js';
export * from './slang/index.js';
export { SlangStorage } from '../slang/index.js';
// 3. 内部装配依赖
import { setGlobalToolContext, getGlobalToolContext, } from './common/context.js';
import { createReadChatHistoryTool, createExpandForwardMessageTool, createWaitForUserMessagesTool, } from './chat-history/index.js';
import { createFetchChatResourceTool, createSendFileTool, createListGroupFilesTool, } from './resource/index.js';
import { createSendQqMessageTool, createRecallMessageTool, createReactMessageTool, createPokeUserTool, } from './messaging/index.js';
import { createListFacesTool, createSendFaceTool, createCollectFaceTool, createManageFacesTool, } from './face/index.js';
import { createScheduleTaskTool, createManageScheduledTasksTool, } from './scheduler.js';
import { createSlangToolDefinitions } from './slang/index.js';
import { SlangStorage } from '../slang/index.js';
import { createReadQzoneFeedsTool, createPublishQzoneFeedTool, createCommentQzoneFeedTool, createDeleteQzoneFeedTool, } from './qzone/index.js';
import { createGetFriendListTool, createGetGroupListTool, createGetUserProfileTool, createGetGroupInfoTool, createGetGroupNoticeTool, createGetGroupMemberInfoTool, } from './contact/index.js';
import { createListActiveAgentsTool, createCreateTargetAgentTool, createSendAgentMessageTool, } from './agent-ipc/index.js';
/**
 * 注册 Agent 工具集至 DSH 工具运行时 (ctx.tools)
 */
export function registerAgentTools(ctx, options) {
    const getConfig = () => {
        if (typeof options.config === 'function') {
            return options.config() || {};
        }
        if (typeof options.configGetter === 'function') {
            return options.configGetter() || {};
        }
        if (options.config && typeof options.config === 'object') {
            return options.config;
        }
        return {};
    };
    const currentCfg = getConfig();
    setGlobalToolContext({
        db: options.db,
        gateway: options.gateway,
        mediaManager: options.mediaManager,
        sender: options.sender,
        dshHome: options.dshHome,
        waitRegistry: options.waitRegistry,
        inboundMsgIdGetter: options.inboundMsgIdGetter,
        faceDir: resolveDshPath(options.dshHome, currentCfg.face_store_dir, DEFAULT_FACE_STORE_DIR),
        faceSubType: currentCfg.face_sub_type,
        faceStoreMax: currentCfg.face_store_max,
        faceEvictPolicy: currentCfg.face_evict_policy,
        scheduler: options.scheduler,
        speakerHintGetter: options.speakerHintGetter,
        mcChat: options.mcChat,
        sessionManager: options.sessionManager || ctx.sessionManager || ctx.get?.('sessionManager'),
        followUpStore: options.followUpStore,
        config: options.config,
    });
    const unregisters = [];
    const doRegister = (tools) => {
        if (!tools || typeof tools.register !== 'function' || unregisters.length > 0) {
            return;
        }
        // 1. read_chat_history
        unregisters.push(tools.register(createReadChatHistoryTool(options)));
        // 2. fetch_chat_resource
        unregisters.push(tools.register(createFetchChatResourceTool(options)));
        // 3. expand_forward_message
        unregisters.push(tools.register(createExpandForwardMessageTool(options)));
        // 4. send_file
        unregisters.push(tools.register(createSendFileTool(options)));
        // 5. poke_user
        unregisters.push(tools.register(createPokeUserTool(options)));
        // 6. list_group_files
        unregisters.push(tools.register(createListGroupFilesTool(options)));
        // 7. wait_for_user_messages (EN-005)
        unregisters.push(tools.register(createWaitForUserMessagesTool(options)));
        // 8. react_message
        unregisters.push(tools.register(createReactMessageTool(options)));
        // 9. send_qq_message
        unregisters.push(tools.register(createSendQqMessageTool(options)));
        // 10. recall_message
        unregisters.push(tools.register(createRecallMessageTool(options)));
        // 11. 表情包能力 (由 face_enabled 总开关前置门控)
        if (getConfig().face_enabled) {
            unregisters.push(tools.register(createListFacesTool(options)));
            unregisters.push(tools.register(createSendFaceTool(options)));
            unregisters.push(tools.register(createCollectFaceTool(options)));
            unregisters.push(tools.register(createManageFacesTool(options)));
        }
        // 12. schedule_task
        unregisters.push(tools.register(createScheduleTaskTool(() => {
            const g = getGlobalToolContext();
            return {
                scheduler: options.scheduler || g.scheduler,
                peer: g.peer,
            };
        })));
        // 13. 黑话学习工具集 (由 slang_enabled 总开关前置门控，默认开启)
        if (getConfig().slang_enabled !== false) {
            const storage = options.slangStorage ||
                new SlangStorage(options.db || getConfig().slang_storage_path, () => getConfig().slang_max_entries ?? 300, () => getConfig().slang_evict_policy ?? 'reject', options.dshHome);
            const slangDefs = createSlangToolDefinitions(storage);
            for (const def of slangDefs) {
                unregisters.push(tools.register(def));
            }
        }
        // 14. manage_scheduled_tasks
        unregisters.push(tools.register(createManageScheduledTasksTool(() => {
            const g = getGlobalToolContext();
            return {
                scheduler: options.scheduler || g.scheduler,
                peer: g.peer,
            };
        })));
        // 15. QQ 空间动态工具集
        unregisters.push(tools.register(createReadQzoneFeedsTool(options)));
        unregisters.push(tools.register(createPublishQzoneFeedTool(options)));
        unregisters.push(tools.register(createCommentQzoneFeedTool(options)));
        unregisters.push(tools.register(createDeleteQzoneFeedTool(options)));
        // 16. 社交关系链探查与群信息只读工具集
        const contactContextGetter = () => {
            const g = getGlobalToolContext();
            return {
                ...g,
                gateway: options.gateway || g.gateway,
            };
        };
        unregisters.push(tools.register(createGetFriendListTool(contactContextGetter)));
        unregisters.push(tools.register(createGetGroupListTool(contactContextGetter)));
        unregisters.push(tools.register(createGetUserProfileTool(contactContextGetter)));
        unregisters.push(tools.register(createGetGroupInfoTool(contactContextGetter)));
        unregisters.push(tools.register(createGetGroupNoticeTool(contactContextGetter)));
        // 17. 跨 Agent 内部协同工具集 (Agent IPC)
        const ipcContextGetter = () => {
            const g = getGlobalToolContext();
            return {
                ...g,
                sessionManager: options.sessionManager ||
                    g.sessionManager ||
                    ctx.sessionManager ||
                    (typeof ctx.get === 'function' ? ctx.get('sessionManager') : undefined),
            };
        };
        unregisters.push(tools.register(createListActiveAgentsTool(ipcContextGetter)));
        unregisters.push(tools.register(createCreateTargetAgentTool(ipcContextGetter)));
        unregisters.push(tools.register(createSendAgentMessageTool(ipcContextGetter)));
        // 18. get_group_member_info (群成员信息查询)
        unregisters.push(tools.register(createGetGroupMemberInfoTool(() => {
            const g = getGlobalToolContext();
            return {
                ...g,
                gateway: options.gateway || g.gateway,
            };
        })));
        // 19. follow_up
        unregisters.push(tools.register(createFollowUpTool({ store: options.followUpStore, getConfig })));
        // 19.1 人格进化：关系记忆 / 模式切换（whale_memory、whale_mode）
        if (options.evolution) {
            for (const def of createEvolutionTools(options.evolution)) {
                unregisters.push(tools.register(def));
            }
        }
        // 20. send_voice
        unregisters.push(tools.register(createSendVoiceTool({ store: options.followUpStore })));
        // 21. sing / sing_fetch / sing_snippet / sing_engine
        unregisters.push(tools.register(createSingTool(getConfig)));
        unregisters.push(tools.register(createFetchTool(getConfig)));
        unregisters.push(tools.register(createSingSnippetTool(getConfig)));
        unregisters.push(tools.register(createSingEngineTool(getConfig)));
        // 22. mute_member
        unregisters.push(tools.register(createMuteMemberTool(getConfig)));
        // 23. set_avatar
        unregisters.push(tools.register(createSetAvatarTool(getConfig)));
        // 24. run_shell
        unregisters.push(tools.register(createRunShellTool(getConfig)));
        // 25. server_power
        // 26. server_cmd
        unregisters.push(tools.register(createServerCmdTool(getConfig)));
        // 27. diary
        unregisters.push(tools.register(createDiaryTool(getConfig)));
        // 28. server_power
        unregisters.push(tools.register(createServerPowerTool(getConfig)));
        // 33. server_status
        unregisters.push(tools.register(createServerStatusTool(getConfig)));
        // 34. machine_power
        unregisters.push(tools.register(createMachinePowerTool(getConfig)));
        // 29. guide_search
        unregisters.push(tools.register(createGuideSearchTool(getConfig)));
        // 30. mc_chat
        unregisters.push(tools.register(createMcChatTool({ mcChat: options.mcChat, getConfig })));
        // 31. recipe_search
        unregisters.push(tools.register(createRecipeSearchTool(getConfig)));
        // 32. group_poll
        unregisters.push(tools.register(createGroupPollTool(getConfig)));
    };
    const initialTools = ctx.tools || (typeof ctx.get === 'function' ? ctx.get('tools') : undefined);
    if (initialTools) {
        doRegister(initialTools);
    }
    const checkReadyTools = () => {
        if (unregisters.length === 0) {
            const readyTools = ctx.tools || (typeof ctx.get === 'function' ? ctx.get('tools') : undefined);
            if (readyTools)
                doRegister(readyTools);
        }
    };
    const appReady = typeof ctx.get === 'function' ? ctx.get('appReady') : undefined;
    if (appReady && typeof appReady.onReady === 'function') {
        appReady.onReady(checkReadyTools);
    }
    ctx.on?.('ready', checkReadyTools);
    return () => {
        for (const unreg of unregisters) {
            try {
                unreg();
            }
            catch { }
        }
    };
}
//# sourceMappingURL=index.js.map
