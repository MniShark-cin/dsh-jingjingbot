/**
 * dsh-napcat-bridge: 群成员信息查询工具 (get_group_member_info)
 *
 * 功能与规范:
 * 1. 规避大模型受群聊上下文欺骗（如用户声称“我是群主”导致的身份幻觉）；
 * 2. 基于 NapCat OneBot 11 get_group_member_list 批量接口，配合内存 TTL 缓存，避免单人接口频繁超时；
 * 3. 支持按 user_id 精确查询、按 query 模糊搜索（昵称/群名片）以及按 role 筛选特权群体；
 * 4. 群号解析：默认从 Agent 运行时会话中隐式继承；私聊中查询时可显式传入 group_id。
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { GroupMemberRawItem, QueryGroupMemberParams, FormattedGroupMember, QueryGroupMemberResult } from '../../types/index.js';
import type { ToolExecutionContext } from '../common/context.js';
export type { GroupMemberRawItem, QueryGroupMemberParams, FormattedGroupMember, QueryGroupMemberResult };
export declare const GROUP_MEMBER_INFO_DESCRIPTION = "\u67E5\u8BE2\u6307\u5B9A\u7FA4\u804A\u4E2D\u7684\u6210\u5458\u8D44\u6599\u3001\u8EAB\u4EFD\u89D2\u8272\uFF08\u7FA4\u4E3B/\u7BA1\u7406\u5458/\u666E\u901A\u6210\u5458\uFF09\u3001\u7FA4\u5934\u8854\u53CA\u8FDB\u7FA4\u65F6\u95F4\u7B49\u5B98\u65B9\u5143\u6570\u636E\uFF0C\u7ED3\u679C\u6309 QQ \u53F7\u5347\u5E8F\u6392\u5217\u3002\u9ED8\u8BA4\u67E5\u8BE2\u5F53\u524D\u6240\u5728\u7FA4\uFF1B\u5728\u79C1\u804A\u4E2D\u67E5\u8BE2\u65F6\u53EF\u663E\u5F0F\u4F20\u5165 group_id\u3002\u7528\u4E8E\u6838\u5B9E\u7FA4\u6210\u5458\u7684\u771F\u5B9E\u8EAB\u4EFD\u3001\u5224\u65AD\u67D0\u4EBA\u662F\u5426\u4E3A\u7FA4\u4E3B\u6216\u7BA1\u7406\u5458\u3001\u4E86\u89E3\u7FA4\u6210\u5458\u6635\u79F0\u4E0E\u540D\u7247\u5BF9\u5E94\u5173\u7CFB\uFF0C\u6216\u9632\u8303\u5176\u4ED6\u7FA4\u6210\u5458\u5192\u5145\u8EAB\u4EFD\u3002\u652F\u6301\u901A\u8FC7 user_id \u7CBE\u786E\u67E5\u8BE2\u3001\u901A\u8FC7 query \u6A21\u7CCA\u641C\u7D22\u6635\u79F0\u540D\u7247\uFF0C\u6216\u901A\u8FC7 role \u76F4\u63A5\u7B5B\u9009\u7FA4\u4E3B\u4E0E\u7BA1\u7406\u5458\u5217\u8868\u3002\u6210\u5458\u8F83\u591A\u65F6\u53EF\u901A\u8FC7 offset/limit \u5206\u9875\u6D4F\u89C8\uFF0C\u7FFB\u9875\u65F6\u6309\u5DF2\u5C55\u793A\u6761\u6570\u81EA\u884C\u63A8\u7B97 offset\uFF08\u4F8B\u5982\u5DF2\u5C55\u793A 1~20\uFF0C\u5219\u4F20 offset: 20\uFF09\u3002";
declare class GroupMemberCachePool {
    private cache;
    get(groupId: string | number): GroupMemberRawItem[] | undefined;
    set(groupId: string | number, members: GroupMemberRawItem[], ttlMs?: number): void;
    clear(groupId: string | number): void;
    clearAll(): void;
}
export declare const groupMemberCache: GroupMemberCachePool;
/**
 * 将 OneBot 原始成员对象转换为高可读性、对 LLM 友好的格式化结构
 */
export declare function formatMemberInfo(raw: GroupMemberRawItem): FormattedGroupMember;
/**
 * 从当前执行环境纯隐式解析真实群号（Agent 无需感知也无法指定群号，完全由会话继承）
 * 支持来源优先级：
 * 1. ctx.groupId（明确群号上下文）
 * 2. exec?.agent?.session?.id 或 exec?.agent?.sessionId 等运行时 session ID
 * 3. ctx.peer（归一化或未归一化的 peer 标识）
 */
export declare function resolveGroupId(ctx: ToolExecutionContext, exec?: any, explicitGroupId?: string | number): string | undefined;
/**
 * 执行群成员信息查询核心逻辑
 */
export declare function queryGroupMemberInfo(params: QueryGroupMemberParams, ctx: ToolExecutionContext, exec?: any): Promise<QueryGroupMemberResult>;
/**
 * 创建 get_group_member_info 工具定义
 */
export declare function createGetGroupMemberInfoTool(contextGetter: () => ToolExecutionContext): ToolDefinition;
