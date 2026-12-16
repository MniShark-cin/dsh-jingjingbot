/**
 * 个人公开资料卡查询工具 (get_user_profile)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { GetUserProfileParams, GetUserProfileResult } from '../../types/index.js';
import type { ToolExecutionContext } from '../common/context.js';
export declare const GET_USER_PROFILE_DESCRIPTION = "\u67E5\u8BE2\u4EFB\u610F\u6307\u5B9A QQ \u7528\u6237\u7684\u516C\u5F00\u8D44\u6599\u5361\u4FE1\u606F\uFF08\u597D\u53CB\u4E0E\u975E\u597D\u53CB\u5747\u53EF\u67E5\u8BE2\uFF09\u3002\u8FD4\u56DE\u6635\u79F0\u3001\u5907\u6CE8\u3001\u6027\u522B\u3001\u5E74\u9F84\u3001QQ \u7B49\u7EA7\u3001\u4E2A\u6027\u7B7E\u540D\u3001QID \u53CA\u6CE8\u518C\u65F6\u95F4\u6233\u7B49\u5B57\u6BB5\u3002\u7528\u4E8E\u4E86\u89E3\u964C\u751F\u4EBA\u8EAB\u4EFD\u6216\u67E5\u8BE2\u8054\u7CFB\u4EBA\u8D44\u6599\u3002";
export declare function queryUserProfile(params: GetUserProfileParams, ctx: ToolExecutionContext): Promise<GetUserProfileResult>;
export declare function createGetUserProfileTool(contextGetter: () => ToolExecutionContext): ToolDefinition;
