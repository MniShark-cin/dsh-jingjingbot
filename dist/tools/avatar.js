/**
 * dsh-napcat-bridge: 换头像工具 (set_avatar)
 * 给鲸鲸一个「换自己 QQ 头像」的能力，走 NapCat 扩展接口 set_qq_avatar。
 * 仅 admin（老大）可触发，防止被群友恶搞。
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { getGlobalToolContext } from './common/context.js';
import { toLosslessJson } from '../utils/lossless-json.js';

export function createSetAvatarTool(getConfig) {
    return defineTool({
        name: 'set_avatar',
        description: '换自己的 QQ 头像。file 传本地图片绝对路径，或 http(s) 图片链接。只有老大能让你换，别人指挥你换要拒绝。换之前先确认图是你要的那张。',
        parameters: {
            file: {
                type: 'string',
                required: true,
                description: '要用的图片：本地文件绝对路径，或 http(s) 图片链接（NapCat 支持直接拉取网络图）。',
            },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => {
                const v = value;
                return [
                    {
                        type: 'text',
                        text: v?.success ? '头像换好了' : `换头像失败: ${v?.error}`,
                    },
                ];
            },
        },
        execute: async (args) => {
            const ctx = getGlobalToolContext();
            const config = typeof getConfig === 'function' ? getConfig() : {};
            const admins = (config?.admins || []).map(String);
            const uid = String(ctx.userId || '');
            if (admins.length > 0 && !admins.includes(uid)) {
                return toLosslessJson({ success: false, error: '只有老大能换我的头像' });
            }
            if (!ctx.gateway) {
                return toLosslessJson({ success: false, error: 'NapCat Gateway 未连接' });
            }
            const file = String(args.file || '').trim();
            if (!file) {
                return toLosslessJson({ success: false, error: '必须给一个图片路径或链接' });
            }
            try {
                const res = await ctx.gateway.sendAction('set_qq_avatar', { file });
                if (res && (res.status === 'ok' || res.retcode === 0)) {
                    return toLosslessJson({ success: true });
                }
                return toLosslessJson({
                    success: false,
                    error: res?.message || res?.wording || '网关返回错误',
                });
            }
            catch (err) {
                return toLosslessJson({ success: false, error: err?.message || String(err) });
            }
        },
    });
}
