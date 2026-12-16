/**
 * dsh-napcat-bridge: 查服务器在线人数 (server_status)
 *
 * 走 Minecraft Java 版 Server List Ping（TCP，零第三方依赖）。
 * 配置：<dshHome>/JINGJINGbot/mc-server.json { "host": "...", "port": 33463 }
 */
import * as net from 'node:net';
import * as fs from 'node:fs';
import { defineTool } from '@deepseek-ai/dsh-tools';
import { getGlobalToolContext } from './common/context.js';
import { resolveDshPath } from '../utils/path.js';
import { toLosslessJson } from '../utils/lossless-json.js';
const CONFIG_REL = 'JINGJINGbot/mc-server.json';
const CACHE_TTL_MS = 15000;
const TIMEOUT_MS = 4000;
const ATTEMPTS = 2;
let cache = { key: '', at: 0, value: null };
function readTarget(ctx, config) {
    const file = resolveDshPath(ctx?.dshHome, config?.mc_server_file || CONFIG_REL);
    try {
        const raw = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
        const host = String(raw?.host || '').trim();
        const port = Number(raw?.port);
        if (!host || !Number.isInteger(port) || port < 1 || port > 65535) {
            return { error: 'mc-server.json 缺 host/port' };
        }
        return { host, port };
    }
    catch {
        return { error: '没找到服务器地址配置（mc-server.json）' };
    }
}
function writeVarInt(value) {
    const bytes = [];
    let v = value >>> 0;
    do {
        let b = v & 0x7f;
        v >>>= 7;
        if (v !== 0) b |= 0x80;
        bytes.push(b);
    } while (v !== 0);
    return Buffer.from(bytes);
}
function readVarInt(buf, offset) {
    let num = 0, shift = 0, i = offset;
    while (true) {
        if (i >= buf.length) return { value: -1, size: i - offset };
        const b = buf[i++];
        num |= (b & 0x7f) << shift;
        if ((b & 0x80) === 0) break;
        shift += 7;
        if (shift > 35) return { value: -1, size: i - offset };
    }
    return { value: num >>> 0, size: i - offset };
}
function pingServer(target) {
    return new Promise((resolve) => {
        let done = false;
        let sock;
        const finish = (value) => {
            if (done) return;
            done = true;
            try { sock?.destroy(); } catch { }
            resolve(value);
        };
        try {
            sock = net.connect({ host: target.host, port: target.port });
        }
        catch {
            return finish({ ok: false, error: 'connect failed' });
        }
        sock.setTimeout(TIMEOUT_MS, () => finish({ ok: false, error: 'timeout' }));
        sock.on('error', () => finish({ ok: false, error: 'connect failed' }));
        let chunks = [];
        sock.on('connect', () => {
            const addr = Buffer.from(target.host, 'utf8');
            const portBuf = Buffer.alloc(2);
            portBuf.writeUInt16BE(target.port, 0);
            const handshake = Buffer.concat([Buffer.from([0x00]), writeVarInt(47), writeVarInt(addr.length), addr, portBuf, Buffer.from([0x01])]);
            sock.write(Buffer.concat([writeVarInt(handshake.length), handshake]));
            sock.write(Buffer.from([0x01, 0x00]));
        });
        sock.on('data', (d) => {
            chunks.push(d);
            const buf = Buffer.concat(chunks);
            const len = readVarInt(buf, 0);
            if (len.value < 0 || buf.length < len.size + len.value) return;
            let off = len.size;
            const pid = readVarInt(buf, off);
            off += pid.size;
            if (pid.value !== 0) return finish({ ok: false, error: 'bad packet' });
            const jlen = readVarInt(buf, off);
            off += jlen.size;
            if (jlen.value < 0 || buf.length < off + jlen.value) return;
            try {
                const data = JSON.parse(buf.subarray(off, off + jlen.value).toString('utf8'));
                const online = Number(data?.players?.online) || 0;
                const max = Number(data?.players?.max) || 0;
                const names = (Array.isArray(data?.players?.sample) ? data.players.sample : []).map((s) => String(s?.name || '')).filter(Boolean);
                finish({ ok: true, online, max, names });
            }
            catch {
                finish({ ok: false, error: 'bad json' });
            }
        });
    });
}
export function createServerStatusTool(getConfig) {
    return defineTool({
        name: 'server_status',
        description: '查 Minecraft 服务器现在几个人在线（真实数字，不是估的）。老大问「几个人在线」「服里有人吗」「现在几个人」就用这个，别自己编数字。取不到就直接说取不到，不要猜原因、不要说是网络问题或者服务器没开。15 秒内重复问走缓存；老大说刚开服、刚有人进来，可以传 fresh=true 强制重查。',
        parameters: {
            fresh: { type: 'boolean', description: '忽略 15 秒缓存重新查一次。' },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => {
                const v = value;
                if (!v?.ok) return [{ type: 'text', text: '取不到人数' }];
                const head = `在线 ${v.online}/${v.max}`;
                const names = Array.isArray(v.names) ? v.names.slice(0, 5) : [];
                if (names.length === 0) return [{ type: 'text', text: `${head}（没人）` }];
                const more = v.names.length > names.length ? ' 等' : '';
                return [{ type: 'text', text: `${head}：${names.join('、')}${more}` }];
            },
        },
        execute: async (args) => {
            const ctx = getGlobalToolContext();
            const config = typeof getConfig === 'function' ? getConfig() : {};
            const target = readTarget(ctx, config);
            if (target.error) return toLosslessJson({ ok: false, error: target.error });
            const key = `${target.host}:${target.port}`;
            const now = Date.now();
            if (!args?.fresh && cache.key === key && cache.value && now - cache.at < CACHE_TTL_MS) {
                return toLosslessJson(cache.value);
            }
            let last = null;
            for (let i = 0; i < ATTEMPTS; i++) {
                last = await pingServer(target);
                if (last.ok) break;
            }
            if (last?.ok) cache = { key, at: now, value: last };
            return toLosslessJson(last?.ok ? last : { ok: false, error: last?.error || '查询失败' });
        },
    });
}