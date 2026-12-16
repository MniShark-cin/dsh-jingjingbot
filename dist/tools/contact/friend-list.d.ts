/**
 * 好友列表查询工具 (get_friend_list)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { GetFriendListParams, GetFriendListResult } from '../../types/index.js';
import type { ToolExecutionContext } from '../common/context.js';
export declare const GET_FRIEND_LIST_DESCRIPTION = "\u6309 offset \u5206\u9875\u67E5\u8BE2\u5F53\u524D\u673A\u5668\u4EBA\u7684 QQ \u597D\u53CB\u5217\u8868\uFF0C\u7ED3\u679C\u6309 QQ \u53F7\u5347\u5E8F\u6392\u5217\u3002\u652F\u6301\u901A\u8FC7 query \u5173\u952E\u8BCD\u6A21\u7CCA\u641C\u7D22\u597D\u53CB\u7684\u6635\u79F0\u6216\u5907\u6CE8\u540D\u3002\u6BCF\u6761\u7ED3\u679C\u8FD4\u56DE\u8FDE\u7EED\u884C\u53F7\u3001QQ \u53F7\u3001\u6635\u79F0\u4E0E\u5907\u6CE8\uFF08\u5982\u6709\uFF09\uFF1B\u4E2A\u6027\u7B7E\u540D\u3001\u6027\u522B\u3001\u5E74\u9F84\u3001QQ \u7B49\u7EA7\u7B49\u8BE6\u7EC6\u8D44\u6599\u8BF7\u4F7F\u7528 get_user_profile \u67E5\u8BE2\u3002\u7528\u4E8E\u67E5\u627E\u597D\u53CB QQ\u3001\u6838\u5BF9\u5907\u6CE8\u6216\u5BFB\u627E\u7279\u5B9A\u8054\u7CFB\u4EBA\u3002\u7FFB\u9875\u65F6\u6309\u5DF2\u5C55\u793A\u6761\u6570\u81EA\u884C\u4F20\u5165 offset\uFF08\u4F8B\u5982\u5DF2\u5C55\u793A 1~20\uFF0C\u5219\u4F20 offset: 20\uFF09\u3002";
export declare function queryFriendList(params: GetFriendListParams, ctx: ToolExecutionContext): Promise<GetFriendListResult>;
export declare function createGetFriendListTool(contextGetter: () => ToolExecutionContext): ToolDefinition;
