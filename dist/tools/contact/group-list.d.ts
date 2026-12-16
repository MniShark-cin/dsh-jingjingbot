/**
 * 群聊列表查询工具 (get_group_list)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { GetGroupListParams, GetGroupListResult } from '../../types/index.js';
import type { ToolExecutionContext } from '../common/context.js';
export declare const GET_GROUP_LIST_DESCRIPTION = "\u6309 offset \u5206\u9875\u67E5\u8BE2\u5F53\u524D\u673A\u5668\u4EBA\u52A0\u5165\u7684 QQ \u7FA4\u804A\u5217\u8868\uFF0C\u7ED3\u679C\u6309\u7FA4\u53F7\u5347\u5E8F\u6392\u5217\u3002\u652F\u6301\u901A\u8FC7 query \u5173\u952E\u8BCD\u6A21\u7CCA\u641C\u7D22\u7FA4\u540D\u79F0\u6216\u7FA4\u5907\u6CE8\u3002\u6BCF\u6761\u7ED3\u679C\u8FD4\u56DE\u8FDE\u7EED\u884C\u53F7\u3001\u7FA4\u53F7\u3001\u7FA4\u540D\u79F0\u4E0E\u7FA4\u5907\u6CE8\uFF08\u5982\u6709\uFF09\uFF1B\u7FA4\u4EBA\u6570\u3001\u4EBA\u6570\u4E0A\u9650\u3001\u7FA4\u4ECB\u7ECD\u3001\u5EFA\u7FA4\u65F6\u95F4\u7B49\u8BE6\u7EC6\u4FE1\u606F\u8BF7\u4F7F\u7528 get_group_info \u67E5\u8BE2\u3002\u7528\u4E8E\u5B9A\u4F4D\u7279\u5B9A\u7FA4\u804A\u3001\u6838\u5BF9\u7FA4\u53F7\u3002\u7FFB\u9875\u65F6\u6309\u5DF2\u5C55\u793A\u6761\u6570\u81EA\u884C\u4F20\u5165 offset\uFF08\u4F8B\u5982\u5DF2\u5C55\u793A 1~20\uFF0C\u5219\u4F20 offset: 20\uFF09\u3002";
export declare function queryGroupList(params: GetGroupListParams, ctx: ToolExecutionContext): Promise<GetGroupListResult>;
export declare function createGetGroupListTool(contextGetter: () => ToolExecutionContext): ToolDefinition;
