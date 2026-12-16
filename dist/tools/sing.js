/**
 * dsh-napcat-bridge: 唱歌工具（sing / sing_snippet / sing_engine）
 *
 * sing         —— 给一个音频文件（.ncm 网易云 / .mp3 / .wav），跑完整流水线出整首 mp3
 *                 （成品按歌名命名，长歌走文件）
 * sing_snippet —— 从现成的「完整段落」库里随机挑一段发出去：≤30 秒的发语音条，
 *                 >30 秒的发 mp3 文件（文件名是歌名）
 * sing_engine  —— 切换引擎 ddsp（默认，音域宽）/ v3（SoulX-SVC 备用），只有老大能用
 *
 * 流水线本体在 E:\audio.cpp\sing_pipeline\sing.py；片段切分在 clips.py
 * （按歌词逐字对齐的停顿下刀，保证是完整句子/段落，不会半句断、也不会从一句中间起）。
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { getGlobalToolContext, resolveToolContext, normalizePeer } from './common/context.js';
import { toLosslessJson } from '../utils/lossless-json.js';
import { resolveSpeakerOf } from './contact/mute-member.js';
import { sendFile } from './resource/send-file.js';
import { buildOutboundAttachments } from '../attachment/outbound.js';

const ROOT = 'E:\\audio.cpp';
const PIPE_DIR = path.join(ROOT, 'sing_pipeline');
const CFG = path.join(PIPE_DIR, 'sing.json');
const SING_PY = path.join(PIPE_DIR, 'sing.py');
const CLIPS_PY = path.join(PIPE_DIR, 'clips.py');
const VENV_PY = path.join(ROOT, 'soulx', 'venv', 'Scripts', 'python.exe');
const SNIP_DIR = path.join(ROOT, 'snippets');
const OUT_ROOT = path.join(ROOT, 'sing_out');
const SEND_DIR = path.join(OUT_ROOT, 'send');
const SING_IN_DIR = path.join(ROOT, 'sing_in');
const FETCH_PY = path.join(PIPE_DIR, 'fetch_song.py');
const MUSIC_CFG_REL = path.join('JINGJINGbot', 'music.json');
/** 超过这个时长就不发语音条，改发 mp3 文件 */
const VOICE_MAX_SECONDS = 30;
const RECENT_MAX = 16;
const recentPicks = [];

/** 自动下歌的开关/凭证：~/.dsh/napcat/music.json（每次现读，改完不用重启） */
function readMusicCfg(ctx) {
    const candidates = [];
    if (ctx?.dshHome) candidates.push(path.join(String(ctx.dshHome), MUSIC_CFG_REL));
    candidates.push(path.join(os.homedir(), '.dsh', MUSIC_CFG_REL));
    for (const f of candidates) {
        try {
            if (fs.existsSync(f)) {
                return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')) || {};
            }
        } catch { /* ignore */ }
    }
    return {};
}

function parseJsonOut(out) {
    try {
        const i = out.indexOf('{');
        const j = out.lastIndexOf('}');
        if (i < 0 || j < i) return null;
        return JSON.parse(out.slice(i, j + 1));
    } catch {
        return null;
    }
}

function readCfg() {
    try {
        const raw = fs.readFileSync(CFG, 'utf8').replace(/^\uFEFF/, '');
        return JSON.parse(raw);
    } catch {
        return { engine: 'ddsp', engines: { ddsp: {}, v3: {} } };
    }
}

function runPy(script, args, timeoutMs) {
    return new Promise((resolve) => {
        const child = spawn(VENV_PY, [script, ...args], {
            cwd: ROOT,
            windowsHide: true,
            env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
        });
        let out = '';
        let err = '';
        const timer = setTimeout(() => {
            try { child.kill(); } catch { /* ignore */ }
        }, timeoutMs);
        child.stdout.on('data', (d) => { out += String(d); });
        child.stderr.on('data', (d) => { err += String(d); });
        child.on('close', (code) => {
            clearTimeout(timer);
            resolve({ code, out, err });
        });
        child.on('error', (e) => {
            clearTimeout(timer);
            resolve({ code: -1, out, err: String(e) });
        });
    });
}

/** 读歌名/歌手/时长（ffmpeg 元数据） */
async function metaOf(file) {
    const r = await runPy(CLIPS_PY, ['meta', file], 30000);
    if (r.code !== 0) return { title: '', artist: '', duration: 0 };
    try {
        const i = r.out.indexOf('{');
        const j = r.out.lastIndexOf('}');
        return JSON.parse(r.out.slice(i, j + 1));
    } catch {
        return { title: '', artist: '', duration: 0 };
    }
}

/** 歌名里不能进文件名的字符一律去掉 */
function safeName(name, fallback = '鲸鲸唱歌') {
    const clean = String(name || '')
        .replace(/[\\/:*?"<>|\r\n\t]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 60);
    return clean || fallback;
}

/** 把成品按「歌名.mp3」放进发送目录（发出去的文件名就是歌名） */
function deliverAs(mp3, title) {
    fs.mkdirSync(SEND_DIR, { recursive: true });
    const dst = path.join(SEND_DIR, `${safeName(title)}.mp3`);
    fs.copyFileSync(mp3, dst);
    return dst;
}

/* ------------------------------ sing ------------------------------ */

export async function singSong(params, context) {
    const ctx = { ...getGlobalToolContext(), ...context };
    const raw = typeof params?.song === 'string' ? params.song.trim().replace(/^"|"$/g, '') : '';
    if (!raw) return { success: false, error: '缺少 song（音频文件路径，支持 .ncm/.mp3/.wav）' };
    const src = path.resolve(raw);
    if (!fs.existsSync(src)) return { success: false, error: `找不到文件: ${src}` };
    const ext = path.extname(src).toLowerCase();
    if (!['.ncm', '.mp3', '.wav', '.flac', '.m4a'].includes(ext)) {
        return { success: false, error: `不支持的格式: ${ext}` };
    }
    const cfg = readCfg();
    const engine = (typeof params?.engine === 'string' && params.engine.trim()
        ? params.engine.trim().toLowerCase()
        : String(cfg.engine || 'ddsp'));
    if (!cfg.engines || !cfg.engines[engine]) {
        return { success: false, error: `没有这个引擎: ${engine}` };
    }
    const startedAt = Date.now();
    const res = await runPy(SING_PY, [src, '-e', engine], 12 * 60 * 1000);
    const after = fs.existsSync(OUT_ROOT)
        ? fs.readdirSync(OUT_ROOT).filter((f) => f.endsWith('.mp3'))
        : [];
    const fresh = after
        .map((f) => ({ f, t: fs.statSync(path.join(OUT_ROOT, f)).mtimeMs }))
        .filter((x) => x.t >= startedAt - 3000)
        .sort((a, b) => b.t - a.t);
    const mp3 = fresh.length ? path.join(OUT_ROOT, fresh[0].f) : null;
    if (!mp3 || !fs.existsSync(mp3)) {
        return {
            success: false,
            error: `流水线没出成品（rc=${res.code}）`,
            log: (res.err || res.out || '').slice(-600),
        };
    }
    const info = await metaOf(src);
    const title = safeName(
        (typeof params?.title === 'string' && params.title.trim()) || info.title || path.parse(src).name,
    );
    const delivered = deliverAs(mp3, title);
    const outDur = (await metaOf(mp3)).duration || info.duration || 0;

    // 顺手把这首切成「完整句子」的片段库（要 LRC 时间轴：参数给的 / 音频旁边的 / 下载目录里的）
    let snippets = null;
    const lrcCands = [
        typeof params?.lrc === 'string' && params.lrc.trim() ? path.resolve(params.lrc.trim()) : '',
        path.join(path.dirname(src), `${path.parse(src).name}.lrc`),
        path.join(SING_IN_DIR, `${title}.lrc`),
    ].filter((p) => p && fs.existsSync(p));
    const lrc = lrcCands[0];
    if (lrc) {
        const slug = `${safeName(title)}_${engine}`;
        const outDir = path.join(SNIP_DIR, slug);
        const r = await runPy(CLIPS_PY, ['build', '--mix', mp3, '--lrc', lrc, '--title', title,
            '--engine', engine, '--out', outDir], 10 * 60 * 1000);
        const parsed = r.code === 0 ? parseJsonOut(r.out) : null;
        if (parsed) {
            snippets = {
                dir: outDir,
                song: parsed.song,
                segments: (parsed.segments || []).length,
                paragraphs: (parsed.paragraphs || []).length,
            };
        }
    }

    return {
        success: true,
        engine,
        song: title,
        file: delivered,
        duration_seconds: Math.round(outDur * 10) / 10,
        size_mb: +(fs.statSync(delivered).size / 1048576).toFixed(2),
        ...(snippets ? { snippets } : {}),
    };
}

/* ---------------------------- sing_fetch ---------------------------- */

/** 从网易云搜歌 → 下音频 + 歌词（开关和钥匙在 ~/.dsh/napcat/music.json，默认关着） */
export async function fetchSong(params, context) {
    const ctx = { ...getGlobalToolContext(), ...context };
    const cfg = readMusicCfg(ctx);
    if (cfg.enabled !== true) {
        return {
            success: false,
            error: `自动下歌还没开（等老大点头）：在 ${path.join(os.homedir(), '.dsh', 'JINGJINGbot', 'music.json')} 里写 {"enabled": true} 就开了`,
        };
    }
    const query = String(params?.song || '').trim();
    if (!query) return { success: false, error: '缺少 song（歌名，可以带歌手）' };
    const withArtist = params?.artist ? `${query} ${String(params.artist).trim()}` : query;
    const api = String(cfg.api || 'https://music.163.com').trim();
    const cookie = String(cfg.cookie || '').trim();
    const br = Number(cfg.br) > 0 ? Number(cfg.br) : 320000;
    const baseArgs = ['--query', withArtist, '--out', SING_IN_DIR, '--api', api, '--br', String(br)];
    if (cookie) baseArgs.push('--cookie', cookie);
    fs.mkdirSync(SING_IN_DIR, { recursive: true });

    let pick = Number.isInteger(params?.pick) ? Number(params.pick) : null;
    let cands = [];
    if (pick === null) {
        const probe = await runPy(FETCH_PY, [...baseArgs, '--json'], 120000);
        const parsed = parseJsonOut(probe.out);
        if (!parsed || !Array.isArray(parsed.candidates)) {
            return { success: false, error: `搜歌失败：${(probe.err || probe.out || '').slice(-300)}` };
        }
        cands = parsed.candidates;
        if (!cands.length) return { success: false, error: `网易云没搜到《${withArtist}》` };
        // 默认挑：名字对得上、时长够一首完整歌的
        const scored = cands.map((c, i) => ({
            i,
            score: (String(c.name || '').includes(query) ? 2 : 0)
                + (String(c.artist || '').includes(String(params?.artist || '')) ? 2 : 0)
                + (Number(c.duration) > 60 ? 1 : 0),
        })).sort((a, b) => b.score - a.score || a.i - b.i);
        pick = scored[0].i;
    }
    const run = await runPy(FETCH_PY, [...baseArgs, '--pick', String(pick), '--json'], 300000);
    const result = parseJsonOut(run.out);
    if (!result) {
        return { success: false, error: `下歌失败：${(run.err || run.out || '').slice(-300)}` };
    }
    const ok = Boolean(result.mp3);
    return {
        success: ok,
        ...(ok ? {} : { error: result.audio_error || '没下到音频' }),
        song: result.title,
        artist: result.artist,
        duration_seconds: Math.round(Number(result.duration || 0) * 10) / 10,
        mp3: result.mp3 || null,
        lrc: result.lrc || null,
        candidates: cands.length ? cands.slice(0, 5) : undefined,
        next: ok ? '拿 mp3 路径调 sing（带上 title / lrc），唱完整首会自动把这歌切进片段库' : undefined,
    };
}

export function createSingTool(context) {
    return defineTool({
        name: 'sing',
        description: '把一首歌变成她自己的声音唱（自动分离人声、按段变声、混回伴奏），产出整首 mp3，' +
            '文件名就是歌名。参数 song 填本地音频路径（.ncm/.mp3/.wav 都行），title 可选填歌名，' +
            'lrc 给歌词文件就会顺手把这歌切成片段库（之后能唱一段）。' +
            '整首一般 2~5 分钟，出完把返回的 file 用 send_file 发出去（长歌走文件，不发语音条）。',
        parameters: {
            song: { type: 'string', required: true, description: '本地音频文件路径' },
            title: { type: 'string', description: '可选：歌名（不填就从文件标签里取）' },
            lrc: { type: 'string', description: '可选：歌词文件（.lrc）。给了就能顺手把这歌切成片段库' },
            engine: { type: 'string', description: '可选：ddsp（默认）/ v3' },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => [{
                type: 'text',
                text: value?.success
                    ? `唱好了：《${value.song}》${value.duration_seconds} 秒（${value.engine}，${value.size_mb}MB，文件名 ${path.basename(value.file)}）` +
                      `${value.snippets ? `，另切了 ${value.snippets.segments} 段短句/${value.snippets.paragraphs} 段整段进片段库` : ''}——用 send_file 发出去`
                    : `没唱成：${value?.error}`,
            }],
        },
        async execute(args, exec) {
            const resolved = resolveToolContext(context);
            return toLosslessJson(await singSong(args, { ...resolved }));
        },
    });
}

export function createFetchTool(context) {
    return defineTool({
        name: 'sing_fetch',
        description: '按歌名去网易云搜歌、下高清音频 + 歌词（.lrc），落到 E:\\audio.cpp\\sing_in。' +
            '开关和钥匙在 ~/.dsh/napcat/music.json（默认关着，要老大点头开）。' +
            '下完拿返回的 mp3 路径调 sing（带 title / lrc）就能唱。',
        parameters: {
            song: { type: 'string', required: true, description: '歌名（可以带歌手）' },
            artist: { type: 'string', description: '可选：歌手，用来挑对版本' },
            pick: { type: 'number', description: '可选：搜出来第几个候选（不填就自动挑）' },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => [{
                type: 'text',
                text: value?.success
                    ? `下好了：《${value.song}》- ${value.artist}（${value.duration_seconds} 秒）${value.lrc ? '，歌词也有' : '，没歌词'} → 接着调 sing`
                    : `没下成：${value?.error}`,
            }],
        },
        async execute(args, exec) {
            const resolved = resolveToolContext(context);
            return toLosslessJson(await fetchSong(args, { ...resolved, ...getGlobalToolContext() }));
        },
    });
}

/* --------------------------- sing_snippet --------------------------- */

export function listSnippets() {
    if (!fs.existsSync(SNIP_DIR)) return [];
    const items = [];
    for (const ent of fs.readdirSync(SNIP_DIR, { withFileTypes: true })) {
        if (!ent.isDirectory() || ent.name.startsWith('_')) continue;
        const dir = path.join(SNIP_DIR, ent.name);
        const manPath = path.join(dir, 'manifest.json');
        if (!fs.existsSync(manPath)) continue;
        let man;
        try {
            man = JSON.parse(fs.readFileSync(manPath, 'utf8').replace(/^\uFEFF/, ''));
        } catch {
            continue;
        }
        const groups = [
            ['short', man.segments || []],
            ['long', man.paragraphs || []],
        ];
        for (const [kind, list] of groups) {
            for (const seg of list) {
                if (!seg?.file) continue;
                const file = path.join(dir, seg.file);
                if (!fs.existsSync(file)) continue;
                items.push({
                    song: String(man.song || ent.name),
                    engine: String(man.engine || ''),
                    kind,
                    file,
                    dur: Number(seg.dur) || 0,
                });
            }
        }
    }
    return items;
}

function pickSnippet(songFilter, wantLong) {
    let pool = listSnippets().filter((s) => s.kind === (wantLong ? 'long' : 'short'));
    if (songFilter) {
        const kw = String(songFilter).trim().toLowerCase();
        const hit = pool.filter((s) => s.song.toLowerCase().includes(kw)
            || path.basename(path.dirname(s.file)).toLowerCase().includes(kw));
        if (hit.length) pool = hit;
    }
    const fresh = pool.filter((s) => !recentPicks.includes(s.file));
    if (fresh.length) pool = fresh;
    if (!pool.length) return null;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    recentPicks.push(pick.file);
    while (recentPicks.length > RECENT_MAX) recentPicks.shift();
    return pick;
}

/** mp3 → 语音条要的 wav（SnowLuma 收 wav 才稳） */
async function toVoiceWav(mp3) {
    const out = path.join(os.tmpdir(), `jingjing-sing-${Date.now()}.wav`);
    const r = await runPy(CLIPS_PY, ['towav', mp3, out, '--rate', '24000'], 120000);
    if (r.code !== 0 || !fs.existsSync(out)) return null;
    return out;
}

function resolvePeerOf(exec) {
    const raw = exec?.agent?.session?.id || '';
    return normalizePeer(raw);
}

/** 发语音条（record 段，wav 文件） */
async function sendAsVoice(ctx, peer, wavPath) {
    const segments = [{ type: 'record', data: { file: wavPath } }];
    const attachments = buildOutboundAttachments(segments, { peer });
    const task = () => ctx.gateway.sendMsg(peer, segments, attachments);
    const res = ctx.sender ? await ctx.sender.enqueue(peer, task) : await task();
    if (res && (res.status === 'failed' || (typeof res.retcode === 'number' && res.retcode !== 0))) {
        return { ok: false, error: res.wording || res.message || `发送失败 (retcode: ${res.retcode})` };
    }
    return { ok: true, message_id: res?.data?.message_id };
}

export async function singSnippet(params, context) {
    const ctx = { ...getGlobalToolContext(), ...context };
    const peer = ctx.peer || '';
    if (!ctx.gateway || !peer) {
        return { success: false, error: '网关未连接，唱了也发不出去' };
    }
    const all = listSnippets();
    if (!all.length) return { success: false, error: '片段库是空的' };
    if (params?.song) {
        const kw = String(params.song).trim().toLowerCase();
        const known = all.some((s) => s.song.toLowerCase().includes(kw)
            || path.basename(path.dirname(s.file)).toLowerCase().includes(kw));
        if (!known) {
            const songs = [...new Set(all.map((s) => s.song))];
            return { success: false, error: `片段库里没有《${String(params.song).trim()}》，现在能唱一段的是：${songs.join('、')}` };
        }
    }
    const pick = pickSnippet(params?.song, params?.long === true);
    if (!pick) {
        return {
            success: false,
            error: params?.long === true ? '这首没有整段可唱，先不带 long 唱小段吧' : '片段库是空的',
        };
    }
    const cfg = (typeof ctx.configGetter === 'function' ? ctx.configGetter() : (ctx.config || {})) || {};
    const dur = pick.dur || (await metaOf(pick.file)).duration || 0;
    const wantVoice = cfg.voice_enabled !== false && dur > 0 && dur <= VOICE_MAX_SECONDS;

    if (wantVoice) {
        const wav = await toVoiceWav(pick.file);
        if (wav) {
            try {
                const sent = await sendAsVoice(ctx, peer, wav);
                if (sent.ok) {
                    return {
                        success: true,
                        action: 'voice',
                        song: pick.song,
                        engine: pick.engine,
                        duration_seconds: Math.round(dur * 10) / 10,
                        message_id: sent.message_id ?? null,
                        note: '语音条已经发出去了，别再 send_file',
                    };
                }
                // 语音条没发成 → 退成 mp3 文件
            } finally {
                try { fs.unlinkSync(wav); } catch { /* ignore */ }
            }
        }
    }

    // 长片段 / 语音发不了：发 mp3 文件，文件名 = 歌名
    const delivered = deliverAs(pick.file, pick.song);
    const sent = await sendFile({ file_path: delivered }, { ...ctx, peer });
    if (sent.success === false) {
        return { success: false, error: `发文件失败：${sent.error}` };
    }
    return {
        success: true,
        action: 'file',
        song: pick.song,
        engine: pick.engine,
        duration_seconds: Math.round(dur * 10) / 10,
        message_id: sent.message_id ?? null,
        note: 'mp3 已经发出去了，别再 send_file',
    };
}

export function createSingSnippetTool(context) {
    return defineTool({
        name: 'sing_snippet',
        description: '随机挑她唱过的一段发出去（一段是完整句子，带伴奏）：默认挑 10~30 秒的小段，' +
            '≤30 秒她自己发成语音条；long=true 挑一整段（30~45 秒），超过 30 秒就发 mp3 文件（文件名是歌名）。' +
            '想「有空唱一句」、有人点歌要她唱一段时用这个；一次一条，不要连发。',
        parameters: {
            song: { type: 'string', description: '可选：指定歌名（如「茶汤」），不填就随机' },
            long: { type: 'boolean', description: '可选：true = 唱一整段（长一点，会发 mp3 文件）' },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => [{
                type: 'text',
                text: value?.success
                    ? `唱了《${value.song}》一段 ${value.duration_seconds} 秒，已发${value.action === 'voice' ? '语音条' : ' mp3 文件'}`
                    : `没唱成：${value?.error}`,
            }],
        },
        async execute(args, exec) {
            const resolved = resolveToolContext(context);
            const cfg = typeof resolved.config === 'function' ? resolved.config() : (resolved.config || {});
            const peer = resolvePeerOf(exec);
            const res = await singSnippet(args, {
                ...resolved,
                ...getGlobalToolContext(),
                peer,
                configGetter: () => cfg,
            });
            return toLosslessJson(res);
        },
    });
}

/* ---------------------------- sing_engine ---------------------------- */

function setEngine(engine) {
    const cfg = readCfg();
    if (!cfg.engines || !cfg.engines[engine]) return { ok: false, error: `没有这个引擎: ${engine}` };
    cfg.engine = engine;
    fs.writeFileSync(CFG, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
    return { ok: true, engine };
}

export function createSingEngineTool(context) {
    return defineTool({
        name: 'sing_engine',
        description: '唱歌用的引擎开关（只有老大能用）。engine 填 ddsp / v3 / status。',
        parameters: {
            engine: { type: 'string', required: true, description: 'ddsp | v3 | status' },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => [{
                type: 'text',
                text: value?.success
                    ? (value.action === 'status' ? `现在唱歌用 ${value.engine}` : `已切到 ${value.engine}`)
                    : `没切成：${value?.error}`,
            }],
        },
        async execute(args, exec) {
            const cfgFn = context;
            const config = typeof cfgFn === 'function' ? (cfgFn() || {}) : (cfgFn || {});
            const admins = (config?.admins || []).map((a) => String(a).trim());
            const resolved = resolveToolContext(context);
            const speaker = resolveSpeakerOf({
                ...resolved,
                ...getGlobalToolContext(),
                ...(exec?.agent?.session ? { peer: exec.agent.session.id } : {}),
            });
            if (!speaker?.id || !admins.includes(String(speaker.id))) {
                return toLosslessJson({ success: false, error: '这个开关只有老大能拨' });
            }
            const want = String(args?.engine || '').trim().toLowerCase();
            const cfg = readCfg();
            if (!want || want === 'status') {
                return toLosslessJson({ success: true, action: 'status', engine: String(cfg.engine || 'ddsp') });
            }
            const r = setEngine(want);
            if (!r.ok) return toLosslessJson({ success: false, error: r.error });
            return toLosslessJson({ success: true, action: 'set', engine: r.engine });
        },
    });
}