/**
 * Agent 间内部通信工具 (send_agent_message)
 */
import { type ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { SendAgentMessageParams, SendAgentMessageResult } from '../../types/index.js';
import type { ToolExecutionContext } from '../common/context.js';
export declare const SEND_AGENT_MESSAGE_DESCRIPTION = "\u5411\u6307\u5B9A Session ID \u7684\u76EE\u6807 Agent \u53D1\u9001\u5185\u90E8\u534F\u4F5C\u6D88\u606F\uFF08\u7528\u4E8E\u5E03\u7F6E\u4EFB\u52A1\u3001\u540C\u6B65\u4E0A\u4E0B\u6587\u6216\u56DE\u4F20\u6210\u679C\uFF09\u3002\u8BE5\u4FE1\u9053\u4E3A\u7CFB\u7EDF\u5185\u90E8\u603B\u7EBF\uFF0C\u5916\u90E8\u771F\u5B9E QQ \u7528\u6237\u5B8C\u5168\u4E0D\u53EF\u89C1\u3001\u96F6\u6253\u6270\u3002\u534F\u4F5C\u9075\u5FAA\u300C\u56DE\u6267\u5373\u6B62\u300D\uFF1A\u88AB\u6D3E\u53D1\u65B9\u5B8C\u6210\u4EFB\u52A1\u540E\u56DE\u6267\u4E00\u6B21\u5373\u53EF\uFF1B\u53D1\u8D77\u65B9\u6536\u5230\u56DE\u6267\u540E\uFF0C\u82E5\u7528\u6237\u6CA1\u6709\u65B0\u7684\u660E\u786E\u8981\u6C42\uFF0C\u4E0D\u8981\u518D\u56DE\u590D\u786E\u8BA4\u3001\u81F4\u8C22\u6216\u8FFD\u95EE\u3002";
export declare function sendAgentMessage(params: SendAgentMessageParams, ctx: ToolExecutionContext): Promise<SendAgentMessageResult>;
export declare function createSendAgentMessageTool(contextGetter: () => ToolExecutionContext): ToolDefinition;
