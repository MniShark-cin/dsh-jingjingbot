/**
 * 人格进化 v0.4.0 工具层离线回归测试（whale_memory / whale_mode 的 execute + render）
 *
 * 运行：node --test tests/evolution-tools.test.mjs
 * 只 stub 了 @deepseek-ai/dsh-tools 的 defineTool（直接返回工具定义对象），不碰真实数据。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';

registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier === '@deepseek-ai/dsh-tools') {
            return { url: 'stub:dsh-tools', shortCircuit: true };
        }
        return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
        if (url === 'stub:dsh-tools') {
            return { format: 'module', source: 'export function defineTool(o) { return o; } export default {};', shortCircuit: true };
        }
        return nextLoad(url, context);
    },
});

const { createEvolutionService } = await import('../dist/evolution/service.js');
const { createEvolutionTools } = await import('../dist/evolution/tools.js');
const { setGlobalToolContext } = await import('../dist/tools/common/context.js');

const GROUP = 'group_10001';
const ADMIN = '90001';

function setup(t) {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'jingjing-evo-tools-'));
    t.after(() => fs.rmSync(home, { recursive: true, force: true }));
    const raw = new DatabaseSync(':memory:');
    raw.exec(`CREATE TABLE messages (peer TEXT, user_id TEXT, sender_name TEXT, time INTEGER, content TEXT, self INTEGER DEFAULT 0, msg_id INTEGER, source TEXT DEFAULT 'qq')`);
    raw.close();
    const svc = createEvolutionService({ dshHome: home, db: { db: raw }, logger: { warn() { } } });
    const defs = createEvolutionTools(svc);
    const mem = defs.find((d) => d.name === 'whale_memory');
    const mode = defs.find((d) => d.name === 'whale_mode');
    const exec = { agent: { session: { id: GROUP } } };
    const render = (tool, value) => tool.output.render({}, value)[0].text;
    return { home, raw, svc, mem, mode, exec, render };
}

/** 设置全局工具上下文：inbound 模拟（getMessage 返回 user_id）；传 null 表示没有 inbound 可查。 */
function ctx({ speaker = '', inbound = true, admins = [ADMIN], evolutionEnabled = true } = {}) {
    setGlobalToolContext({
        config: () => ({ admins, evolution_enabled: evolutionEnabled }),
        db: {
            db: null,
            getMessage: (id) => (inbound && speaker ? { user_id: speaker, msg_id: id } : undefined),
        },
        inboundMsgIdGetter: () => (inbound && speaker ? 1 : undefined),
        speakerHintGetter: () => speaker || undefined,
        from_user: speaker || undefined,
    });
}

test('whale_memory: render 带 id，resolve 能用 render 里抄下来的 id', async (t) => {
    const { mem, exec, render } = setup(t);
    ctx({ speaker: ADMIN });
    let v = await mem.execute({ action: 'remember', kind: 'promise', content: '问问阿风面试结果', about: '阿风', due: '2h' }, exec);
    assert.equal(v.ok, true);
    assert.ok(v.id);
    assert.ok(render(mem, v).includes(`id: ${v.id}`), `remember render 没带 id: ${render(mem, v)}`);

    v = await mem.execute({ action: 'recall', query: '面试', limit: 5 }, exec);
    assert.equal(v.items.length, 1);
    const text = render(mem, v);
    assert.ok(text.includes(v.items[0].id), `recall render 没带 id: ${text}`);
    // 模拟模型从 render 里原样抄 id
    const shown = text.match(/id: (ev_[a-z]+_\d+_[a-z0-9]+)/)[1];
    assert.equal(shown, v.items[0].id);
    const resolved = await mem.execute({ action: 'resolve', id: shown, note: '问过了' }, exec);
    assert.equal(resolved.ok, true, JSON.stringify(resolved));
    assert.equal(resolved.content, '问问阿风面试结果');

    // 划掉后 recall 仍可翻到，但 render 要标「已划掉」
    v = await mem.execute({ action: 'recall', query: '面试', limit: 5 }, exec);
    assert.ok(render(mem, v).includes('已划掉'), render(mem, v));
});

test('whale_memory: resolve 支持唯一后缀与 kind:xxx，假 id 不写盘', async (t) => {
    const { mem, exec } = setup(t);
    ctx({ speaker: ADMIN });
    const rec = await mem.execute({ action: 'remember', kind: 'fact', content: '阿风喜欢整合包' }, exec);
    const suffix = rec.id.slice(-4);
    const r = await mem.execute({ action: 'resolve', id: `fact:${suffix}` }, exec);
    assert.equal(r.ok, true, JSON.stringify(r));
    const bad = await mem.execute({ action: 'resolve', id: 'ev_fact_0_zzzz' }, exec);
    assert.equal(bad.ok, false);
    assert.match(bad.error, /没找到/);
});

test('whale_memory: recall(kind=routine) 能翻到今天的 routine', async (t) => {
    const { mem, exec, render } = setup(t);
    ctx({ speaker: ADMIN });
    await mem.execute({ action: 'remember', kind: 'routine', content: '把那张图整理进表情库' }, exec);
    const v = await mem.execute({ action: 'recall', kind: 'routine' }, exec);
    assert.equal(v.ok, true);
    assert.equal(v.items.length, 1);
    assert.equal(v.items[0].kind, 'routine');
    assert.ok(render(mem, v).includes('把那张图整理进表情库'));
});

test('whale_memory: due 认不出时给出明确提示（不再静默按 3 小时）', async (t) => {
    const { mem, exec, render } = setup(t);
    ctx({ speaker: ADMIN });
    const v = await mem.execute({ action: 'remember', kind: 'promise', content: '问问考试', due: '下周三吧' }, exec);
    assert.equal(v.ok, true);
    assert.ok(v.warn && v.warn.includes('没听懂'), JSON.stringify(v));
    assert.ok(render(mem, v).includes('没听懂'), render(mem, v));
});

test('whale_mode: set/level 只认 inbound 的老大（hint/ctx 兜底不算）', async (t) => {
    const { mode, exec } = setup(t);
    // 只有 hint（批处理里「最后一条是谁说的」）→ 不能当授权
    ctx({ speaker: ADMIN, inbound: false });
    let v = await mode.execute({ action: 'set', mode: '吐槽' }, exec);
    assert.equal(v.ok, false);
    assert.equal(v.error, '只有老大能换');
    v = await mode.execute({ action: 'level', qq: '111', level: 'mention' }, exec);
    assert.equal(v.ok, false);

    // 真正的 inbound 老大 → 可以
    ctx({ speaker: ADMIN, inbound: true });
    v = await mode.execute({ action: 'set', mode: '吐槽' }, exec);
    assert.equal(v.ok, true, JSON.stringify(v));
    assert.equal(v.mode.name, 'humor');
    v = await mode.execute({ action: 'level', qq: '111', level: 'mention' }, exec);
    assert.equal(v.ok, true, JSON.stringify(v));

    // 普通群友 inbound 也不行
    ctx({ speaker: '12345', inbound: true });
    v = await mode.execute({ action: 'set', mode: '认真' }, exec);
    assert.equal(v.ok, false);
});

test('whale_mode: show 返回当前说话人自己的等级；level 原型键被拒', async (t) => {
    const { mode, exec } = setup(t);
    ctx({ speaker: ADMIN, inbound: true });
    await mode.execute({ action: 'level', qq: '12345', level: '主动发起' }, exec);
    ctx({ speaker: '12345', inbound: true });
    const show = await mode.execute({ action: 'show' }, exec);
    assert.equal(show.ok, true);
    assert.equal(show.level, 'initiate');
    ctx({ speaker: ADMIN, inbound: true });
    const bad = await mode.execute({ action: 'level', qq: '111', level: 'constructor' }, exec);
    assert.equal(bad.ok, false);
    assert.match(bad.error, /不认识/);
});

test('evolution_enabled=false: 两个工具都拒绝执行', async (t) => {
    const { mem, mode, exec } = setup(t);
    ctx({ speaker: ADMIN, evolutionEnabled: false });
    let v = await mem.execute({ action: 'recall' }, exec);
    assert.equal(v.ok, false);
    assert.match(v.error, /关着|evolution_enabled/);
    v = await mode.execute({ action: 'show' }, exec);
    assert.equal(v.ok, false);
    assert.match(v.error, /关着|evolution_enabled/);
});