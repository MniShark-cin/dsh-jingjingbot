/**
 * dsh-napcat-bridge: 系统内部事件与统一唤醒领域模型契约
 *
 * 严格区隔“外部真实用户输入”与“系统内部合成/触发事件”，从类型定义层面杜绝：
 * 1. 虚假系统名称进入 from_name 导致会话标题污染；
 * 2. 系统事件携带虚假 from_user 导致特权审批漏洞；
 * 3. 散装弱类型 Payload 导致的提示词格式脱节与出站上下文追踪失效。
 */
export {};
//# sourceMappingURL=system-event.js.map