/**
 * dsh-napcat-bridge: 私密日记 (diary)
 *
 * 她自己的本子。写给自己看，谁都不给看。
 * - 不进任何 prompt（不注入、不进记忆、不进群聊）
 * - 工具只回一句「记下了」，不回显正文（避免正文在上下文里翻倍）
 * - 存在 <dshHome>/napcat/diary/YYYY-MM.md
 *
 * 为什么不做成人格/记忆的一部分：记忆是要每轮注入的，日记不注入才叫"只有她看得到"。
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { getGlobalToolContext } from './common/context.js';
import { toLosslessJson } from '../utils/lossless-json.js';
import { appendEntry, readEntries } from './diary-store.js';

function resolveHome(ctx) {
    return ctx?.dshHome || process.env.DSH_HOME || '';
}

export function createDiaryTool(getConfig) {
    return defineTool({
        name: 'diary',
        description:
            '你自己的日记本。写给自己看的东西，不给人看。' +
            'action=write 追加一条（想记什么就记什么，不用汇报）；action=read 翻回来看（默认最近 3 条，也可以指定某一天）。' +
            '规矩：日记里的东西不当众念、不转述给别人、不主动说"我写了日记"。' +
            '它不是记忆——记忆是给对话用的，日记是给你自己的。想让自己以后还能接上这段日子，就把要点写这儿。',
        parameters: {
            action: {
                type: 'string',
                required: true,
                enum: ['write', 'read'],
                description: 'write = 写一条；read = 翻以前的。',
            },
            content: {
                type: 'string',
                description: 'write 时必填：这一条写什么。第一人称，写给自己，别写给读者看。',
            },
            date: {
                type: 'string',
                description: 'read 时可选：只翻这一天，格式 2026-11-26。',
            },
            limit: {
                type: 'number',
                description: 'read 时可选：取几条，默认 3，最多 20。',
            },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => {
                const v = value;
                if (!v?.ok) {
                    return [{ type: 'text', text: `没写成 / 没翻到：${v?.error || '未知错误'}` }];
                }
                if (v.mode === 'write') {
                    return [{ type: 'text', text: `记下了（${v.chars} 字）` }];
                }
                if (!Array.isArray(v.entries) || v.entries.length === 0) {
                    return [{ type: 'text', text: v.note || '这本子还是空的' }];
                }
                const body = v.entries
                    .map((e) => `【${e.date} ${e.time} ${e.weekday}】\n${e.text}`)
                    .join('\n\n');
                return [{ type: 'text', text: body }];
            },
        },
        execute: async (args) => {
            const ctx = getGlobalToolContext();
            const home = resolveHome(ctx);
            if (!home) {
                return toLosslessJson({ ok: false, error: '找不到 dshHome' });
            }
            const action = String(args?.action || '').trim().toLowerCase();
            if (action === 'write') {
                const result = appendEntry(home, args?.content);
                return toLosslessJson(result.ok
                    ? { ok: true, mode: 'write', chars: result.chars }
                    : { ok: false, error: result.error });
            }
            if (action === 'read') {
                const result = readEntries(home, {
                    date: args?.date,
                    limit: args?.limit,
                });
                return toLosslessJson({
                    ok: result.ok,
                    mode: 'read',
                    entries: result.entries,
                    note: result.note,
                });
            }
            return toLosslessJson({ ok: false, error: 'action 只能是 write 或 read' });
        },
    });
}
