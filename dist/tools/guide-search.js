/**
 * dsh-napcat-bridge: 包内百科检索 (guide_search)
 *
 * 只读离线语料：整合包自带的中文任务书 + Patchouli 手册（构建脚本抽好的 jsonl.gz）。
 * 不做联网、不做推理，查不到就返回空，由她按红线说「没查到」。
 *
 * 语料位置：<dshHome>/JINGJINGbot/guide/guide.jsonl.gz
 * 构建脚本：patches/包内百科/build-guide.mjs
 */
import * as fs from 'node:fs';
import * as zlib from 'node:zlib';
import { defineTool } from '@deepseek-ai/dsh-tools';
import { getGlobalToolContext } from './common/context.js';
import { resolveDshPath } from '../utils/path.js';
import { toLosslessJson } from '../utils/lossless-json.js';

const GUIDE_REL = 'JINGJINGbot/guide/guide.jsonl.gz';
const MAX_HITS = 4;
const SNIPPET_BEFORE = 40;
const SNIPPET_LEN = 110;

let cache = { file: '', mtime: 0, rows: null };

export function createGuideSearchTool(getConfig) {
    return defineTool({
        name: 'guide_search',
        description:
            '查这个整合包自己的任务书和手册（离线原文）。' +
            '问「XX 是啥」「怎么弄」「任务让我干嘛」「在哪一章」先用它：' +
            '它给的是包里作者写的中文说明，比网上的攻略准。' +
            '查到就照原文说，别自己加步骤；没查到就说没查到，不要编，也不要用别处的知识硬凑。' +
            '通用攻略（wiki、视频）它没有，那种用 web_search。',
        parameters: {
            query: {
                type: 'string',
                description: '要查的东西：物品名、机器名、任务名，或者一句话问题。中文优先，物品名写全。',
                required: true,
            },
            limit: {
                type: 'number',
                description: `要几条结果，默认 ${MAX_HITS}，最多 6。`,
            },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => {
                const v = value;
                if (!v?.ok) return [{ type: 'text', text: '包里没这资料' }];
                if (!Array.isArray(v.hits) || v.hits.length === 0) {
                    return [{ type: 'text', text: '包里没查到' }];
                }
                const lines = v.hits.map((h, i) => `${i + 1}. 【${h.source}】${h.title}` + (h.snippet ? ` — ${h.snippet}` : ''));
                return [{ type: 'text', text: lines.join('\n') }];
            },
        },
        execute: async (args) => {
            const ctx = getGlobalToolContext();
            const config = typeof getConfig === 'function' ? getConfig() : {};
            const query = String(args?.query ?? '').trim();
            if (!query) return toLosslessJson({ ok: false, error: '没给查什么' });
            const limit = Math.max(1, Math.min(6, Number(args?.limit) || MAX_HITS));
            let rows;
            try {
                rows = loadRows(ctx, config);
            }
            catch {
                return toLosslessJson({ ok: false, error: '语料没装' });
            }
            const toks = tokens(query);
            if (toks.length === 0) return toLosslessJson({ ok: false, error: '没给查什么' });
            const full = query.replace(STOP_PHRASE, '').replace(/[^\u3400-\u9fffA-Za-z0-9]/g, '').toLowerCase() || query.toLowerCase();
            const scored = [];
            for (const r of rows) {
                const title = (r.title || '').toLowerCase();
                const sub = (r.subtitle || '').toLowerCase();
                const body = (r.body || '').toLowerCase();
                let score = 0;
                let titleHit = false;
                for (const [t, w] of toks) {
                    const lt = t.toLowerCase();
                    if (title.includes(lt)) {
                        titleHit = true;
                        score += 6 * w;
                    }
                    else if (sub.includes(lt)) {
                        score += 3 * w;
                    }
                    const n = body.split(lt).length - 1;
                    if (n > 0) score += Math.min(n, 3) * w;
                }
                // 只靠零散字撞上的不算：整句/整词出现过，或者标题里有对上的词
                const whole = full.length > 1 && (title.includes(full) || sub.includes(full) || body.includes(full));
                if (score > 0 && (whole || titleHit)) {
                    if (whole) score += 4;
                    scored.push({ score, r });
                }
            }
            scored.sort((a, b) => b.score - a.score || (a.r.title || '').length - (b.r.title || '').length);
            const hits = scored.slice(0, limit).map(({ score, r }) => ({
                score,
                source: r.source,
                title: r.title,
                subtitle: r.subtitle || '',
                snippet: snippet(r.body || '', toks),
            }));
            return toLosslessJson({ ok: true, query, hits });
        },
    });
}

function loadRows(ctx, config) {
    const dshHome = ctx?.dshHome || process.env.DSH_HOME;
    const file = resolveDshPath(dshHome, config?.guide_file || GUIDE_REL);
    const st = fs.statSync(file);
    if (cache.rows && cache.file === file && cache.mtime === st.mtimeMs) return cache.rows;
    const buf = zlib.gunzipSync(fs.readFileSync(file));
    const rows = buf.toString('utf8').split('\n').filter(Boolean).map((l) => {
        try { return JSON.parse(l); } catch { return null; }
    }).filter(Boolean);
    cache = { file, mtime: st.mtimeMs, rows };
    return rows;
}

const STOP = new Set(['怎么', '什么', '如何', '为什么', '哪个', '哪里', '这个', '那个', '请问', '一下', '可以', '有没有', '还有', '就是', '应该', '需要', '我的', '我要', '我想', '怎么弄', '怎么搞']);
const STOP_PHRASE = /(怎么|什么|如何|为什么|哪个|哪里|请问|一下|可以|有没有|还有|就是|应该|需要|这个|那个)/g;

function tokens(q) {
    const s = q.trim();
    if (!s) return [];
    const out = new Map();
    out.set(s, 3);
    for (const w of s.split(/[\s,，。、?？!！：:；;（）()]+/)) {
        if (w && /[a-zA-Z0-9]/.test(w) && w.length > 1) out.set(w.toLowerCase(), 3);
    }
    const cjk = s.replace(STOP_PHRASE, '').replace(/[^\u3400-\u9fff]/g, '');
    for (let i = 0; i < cjk.length - 1; i++) {
        const bg = cjk.slice(i, i + 2);
        out.set(bg, 2);
        out.set(bg[1] + bg[0], 2); // 「炼钢」反过来也要能命中「钢炼」
    }
    for (const ch of cjk) if (cjk.length <= 1 && !out.has(ch)) out.set(ch, 3);
    for (const w of STOP) out.delete(w);
    return [...out.entries()];
}

function snippet(body, toks) {
    const flat = body.replace(/\n+/g, ' ').trim();
    if (!flat) return '';
    let at = -1;
    for (const [t] of toks) {
        const i = flat.indexOf(t);
        if (i >= 0 && (at < 0 || i < at)) at = i;
    }
    if (at < 0) return flat.slice(0, SNIPPET_LEN) + (flat.length > SNIPPET_LEN ? '…' : '');
    const start = Math.max(0, at - SNIPPET_BEFORE);
    return (start > 0 ? '…' : '') + flat.slice(start, at + SNIPPET_LEN) + '…';
}
