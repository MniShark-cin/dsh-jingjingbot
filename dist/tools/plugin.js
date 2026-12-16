/**
 * dsh-napcat-bridge: NapCat 工具集 Cordis 插件
 * 供 DSH 预设 (@deepseek-ai/dsh-agent-preset) 或 Agent 作用域作为独立 row 挂载。
 */
export const name = 'napcat-tools';
export const inject = ['tools'];
let globalBridgeToolsProvider;
export function setGlobalBridgeToolsProvider(provider) {
    globalBridgeToolsProvider = provider;
}
export function getGlobalBridgeToolsProvider() {
    return globalBridgeToolsProvider;
}
export function apply(ctx) {
    const getProvider = () => {
        return ((typeof ctx.get === 'function' ? ctx.get('napcatBridgeTools') : undefined) ||
            ctx.napcatBridgeTools ||
            ctx.root?.napcatBridgeTools ||
            globalBridgeToolsProvider);
    };
    const provider = getProvider();
    if (provider && typeof provider.registerTools === 'function') {
        const unregister = provider.registerTools(ctx);
        if (typeof ctx.effect === 'function') {
            ctx.effect(() => () => {
                try {
                    unregister();
                }
                catch { }
            }, 'napcat-tools.effect');
        }
        else {
            ctx.on?.('dispose', () => {
                try {
                    unregister();
                }
                catch { }
            });
        }
    }
}
export default { name, inject, apply };
//# sourceMappingURL=plugin.js.map