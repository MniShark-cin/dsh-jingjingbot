/**
 * 群公告列表查询工具 (get_group_notice)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { GetGroupNoticeParams, GetGroupNoticeResult } from '../../types/index.js';
import type { ToolExecutionContext } from '../common/context.js';
export declare const GET_GROUP_NOTICE_DESCRIPTION = "\u6309 offset \u5206\u9875\u67E5\u8BE2\u6307\u5B9A QQ \u7FA4\u7684\u5386\u53F2\u516C\u544A\u5217\u8868\u3002\u6BCF\u6761\u7ED3\u679C\u8FD4\u56DE\u8FDE\u7EED\u884C\u53F7\u3001\u516C\u544A ID\u3001\u53D1\u5E03\u8005 QQ\u3001\u53D1\u5E03\u65F6\u95F4\u6233\u3001\u7EAF\u6587\u672C\u516C\u544A\u5185\u5BB9\u3001\u5DF2\u9605\u4EBA\u6570\u53CA\u662F\u5426\u7F6E\u9876\u3002\u7528\u4E8E\u4E86\u89E3\u7FA4\u5185\u89C4\u7EA6\u6216\u6700\u65B0\u7FA4\u52A1\u52A8\u6001\u3002\u7FFB\u9875\u65F6\u6309\u5DF2\u5C55\u793A\u6761\u6570\u81EA\u884C\u4F20\u5165 offset\u3002";
export declare function queryGroupNotice(params: GetGroupNoticeParams, ctx: ToolExecutionContext): Promise<GetGroupNoticeResult>;
export declare function createGetGroupNoticeTool(contextGetter: () => ToolExecutionContext): ToolDefinition;
