/**
 * 查询活跃 Agent 列表工具 (list_active_agents)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { ListActiveAgentsParams, ListActiveAgentsResult } from '../../types/index.js';
import type { ToolExecutionContext } from '../common/context.js';
export declare const LIST_ACTIVE_AGENTS_DESCRIPTION = "\u6309 offset \u5206\u9875\u67E5\u8BE2\u5F53\u524D\u7CFB\u7EDF\u5185\u5904\u4E8E\u6D3B\u8DC3\u6216\u5DF2\u5B9E\u4F8B\u5316\u7684 Agent \u4F1A\u8BDD\u5217\u8868\u3002\u6BCF\u6761\u7ED3\u679C\u8FD4\u56DE\u8FDE\u7EED\u884C\u53F7\u3001\u4F1A\u8BDD\u7684 Session ID\u3001\u7ED1\u5B9A\u7684\u76EE\u6807 Peer\u3001\u76EE\u6807\u7C7B\u578B (user/group)\u3001\u76EE\u6807 QQ \u53F7\u6216\u7FA4\u53F7\uFF0C\u4EE5\u53CA\u5F53\u524D\u662F\u5426\u6B63\u5904\u4E8E\u7E41\u5FD9\u601D\u8003\u72B6\u6001\u3002\u7528\u4E8E\u5728\u53D1\u8D77\u8DE8\u4F1A\u8BDD\u534F\u540C\u524D\u63A2\u67E5\u5BFB\u5740\uFF1B\u7FFB\u9875\u65F6\u6309\u5DF2\u5C55\u793A\u6761\u6570\u81EA\u884C\u63A8\u7B97 offset\uFF08\u4F8B\u5982\u5DF2\u5C55\u793A 1~20\uFF0C\u5219\u4F20 offset: 20\uFF09\u3002";
export declare function queryActiveAgents(params: ListActiveAgentsParams, ctx: ToolExecutionContext): Promise<ListActiveAgentsResult>;
export declare function createListActiveAgentsTool(contextGetter: () => ToolExecutionContext): ToolDefinition;
