/**
 * 群基础信息查询工具 (get_group_info)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { GetGroupInfoParams, GetGroupInfoResult } from '../../types/index.js';
import type { ToolExecutionContext } from '../common/context.js';
export declare const GET_GROUP_INFO_DESCRIPTION = "\u67E5\u8BE2\u6307\u5B9A QQ \u7FA4\u7684\u57FA\u7840\u4FE1\u606F\u4E0E\u5143\u6570\u636E\uFF08\u5982\u7FA4\u540D\u79F0\u3001\u7FA4\u5907\u6CE8\u3001\u7FA4\u4EBA\u6570\u3001\u4EBA\u6570\u4E0A\u9650\u3001\u7FA4\u516C\u544A\u6458\u8981\u53CA\u5EFA\u7FA4\u65F6\u95F4\uFF09\u3002\u7528\u4E8E\u6838\u5B9E\u7FA4\u89C4\u6A21\u4E0E\u57FA\u672C\u8BBE\u7F6E\u3002";
export declare function queryGroupInfo(params: GetGroupInfoParams, ctx: ToolExecutionContext): Promise<GetGroupInfoResult>;
export declare function createGetGroupInfoTool(contextGetter: () => ToolExecutionContext): ToolDefinition;
