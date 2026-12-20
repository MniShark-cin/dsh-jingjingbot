/**
 * 人格进化 v0.4.0 离线回归测试
 *
 * 运行（Node 24，仓库根目录）：
 *   node --test tests/evolution.test.mjs
 *
 * 只依赖 node 内置模块（node:sqlite 造一个内存消息库），不碰真实 ~/.dsh 数据，
 * 也不需要 @deepseek-ai/* 运行时（tools.js 的测试在 .tmp 的 stub-loader 自测里）。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { EvolutionStore, emptyState, cleanText, pruneState, EVOLUTION_KINDS } from '../dist/evolution/store.js';
import {
    MODE_DEFINITIONS, DIRECTOR_ACTIONS,
    normalizeModeName, inferAutoMode, summarizeTemperature, decideDirector,
} from '../dist/evolution/director.js';
import { buildRoleGraph, renderRoleGraph } from '../dist/evolution/roles.js';
import { createEvolutionService } from '../dist/evolution/service.js';
import { createPersonaEvolution } from '../dist/evolution/index.js';
import { parseDue } from '../dist/gateway/follow-up.js';

const DAY = 24 * 3600 * 1000;
const GROUP = 'group_10001';
const USER = 'user_20002';

function tmpHome(t) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jingjing-evo-test-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    return dir;
}

function makeDb() {
    const raw = new DatabaseSync(':memory:');
    raw.exec(`CREATE TABLE messages (
        peer TEXT, user_id TEXT, sender_name TEXT, time INTEGER, content TEXT,
        self INTEGER DEFAULT 0, msg_id INTEGER, source TEXT DEFAULT 'qq'
    )`);
    const insert = raw.prepare('INSERT INTO messages (peer,user_id,sender_name,time,content,self,msg_id,source) VALUES (?,?,?,?,?,?,?,?)');
    let nextId = 1;
    const add = (userId, name, time, content, peer = GROUP, source = 'qq') => {
        insert.run(peer, String(userId), name, time, content, 0, nextId++, source);
    };
    return { raw, add };
}

function makeService(t, extra = {}) {
    const home = tmpHome(t);
    const { raw, add } = makeDb();
    const logs = [];
    const logger = { info: (...a) => logs.push(['info', ...a]), warn: (...a) => logs.push(['warn', ...a]), debug() { } };
    const svc = createEvolutionService({ dshHome: home, db: { db: raw }, logger, ...extra });
    return { svc, home, raw, add, logs };
}

const msg = (content, from = '111', name = '阿风', ts = Date.now(), extra = {}) => ({
    from_user: from, from_name: name, content, timestamp: ts, ...extra,
});

// ───────────────────────── store ─────────────────────────

test('store: roundtrip, peer isolation, corrupt file, bad peer, sanitize', (t) => {
    const home = tmpHome(t);
    const store = new EvolutionStore({ dshHome: home });
    const st = store.load(GROUP);
    assert.equal(st.peer, GROUP);
    assert.deepEqual(st.facts, []);
    assert.equal(st.mode.name, 'auto');

    st.facts.push({ id: 'm1', content: '阿风喜欢某个整合包', about: '阿风', at: 1000 });
    assert.equal(store.save(GROUP, st), true);
    const loaded = store.load(GROUP);
    assert.equal(loaded.facts.length, 1);
    assert.equal(loaded.facts[0].content, '阿风喜欢某个整合包');
    assert.deepEqual(store.load('group_10002').facts, []); // 按 peer 隔离

    assert.equal(store.save('group_bad', st), false);
    assert.equal(fs.existsSync(path.join(store.dir, 'group_bad.json')), false);

    fs.writeFileSync(path.join(store.dir, 'group_10002.json'), '{not json', 'utf8');
    const broken = store.load('group_10002');
    assert.equal(broken.peer, 'group_10002');
    assert.deepEqual(broken.facts, []);

    assert.equal(cleanText('  a\u0000b <b>  ', 100), 'a b ‹b›');
    assert.equal(cleanText('长'.repeat(400), 300).length, 300);
    assert.equal(cleanText('<script>alert(1)</script>', 300).includes('<'), false);
});

test('store: prune keeps recent, drops resolved/done first, caps members', () => {
    const st = emptyState(GROUP);
    for (let i = 0; i < 65; i++) st.facts.push({ id: `f${i}`, content: `f${i}`, at: i + 1 });
    pruneState(st);
    assert.equal(st.facts.length, 60);
    assert.equal(st.facts.some((f) => f.at <= 5), false);

    const st2 = emptyState(GROUP);
    for (let i = 0; i < 45; i++) {
        st2.promises.push({ id: `p${i}`, content: `p${i}`, at: i + 1, status: i < 5 ? 'done' : 'open' });
    }
    pruneState(st2);
    assert.equal(st2.promises.length, 40);
    assert.equal(st2.promises.every((p) => p.status === 'open'), true);

    const st3 = emptyState(GROUP);
    for (let i = 0; i < 90; i++) st3.members[String(10000 + i)] = { name: `u${i}`, lastSeenAt: i + 1 };
    pruneState(st3);
    assert.equal(Object.keys(st3.members).length, 80);
    assert.equal(st3.members['10000'], undefined);
    assert.ok(st3.members['10089']);
});

// ───────────────────────── director ─────────────────────────

test('director: mode aliases and unknown input', () => {
    assert.equal(normalizeModeName('普通群友'), 'normal');
    assert.equal(normalizeModeName('自动'), 'auto');
    assert.equal(normalizeModeName('小管家'), 'steward');
    assert.equal(normalizeModeName('夜间陪聊'), 'night');
    assert.equal(normalizeModeName('吐槽'), 'humor');
    assert.equal(normalizeModeName('认真'), 'focus');
    assert.equal(normalizeModeName('庆祝模式'), 'celebrate');
    assert.equal(normalizeModeName('normal'), 'normal');
    assert.equal(normalizeModeName('普通群友一点'), null);
    assert.equal(normalizeModeName('乱写的'), null);
    assert.equal(normalizeModeName(''), null);
    for (const name of ['auto', 'normal', 'steward', 'night', 'humor', 'focus', 'celebrate']) {
        assert.ok(MODE_DEFINITIONS[name].label && MODE_DEFINITIONS[name].hint);
    }
});

test('director: inferAutoMode by time and topic', () => {
    const at = (hour) => new Date(2026, 11, 20, hour, 0, 0).getTime();
    assert.equal(inferAutoMode({ messages: [], now: at(23) }), 'night');
    assert.equal(inferAutoMode({ messages: [], now: at(3) }), 'night');
    assert.equal(inferAutoMode({ messages: [msg('今天生日 大家来庆祝')], now: at(14) }), 'celebrate');
    assert.equal(inferAutoMode({ messages: [msg('这个整合包启动不了 一直报错')], now: at(14) }), 'focus');
    assert.equal(inferAutoMode({ messages: [msg('帮我整理一下群文件清单')], now: at(14) }), 'steward');
    assert.equal(inferAutoMode({ messages: [msg('笑死 太离谱了')], now: at(14) }), 'humor');
    assert.equal(inferAutoMode({ messages: [msg('今天天气不错')], now: at(14) }), 'normal');
    assert.equal(inferAutoMode({ messages: [msg('今天好累 失眠了')], now: at(14) }), 'night');
    assert.notEqual(inferAutoMode({ messages: [], now: at(14) }), 'auto');
});

test('director: temperature bands and participants', () => {
    const now = new Date(2026, 11, 20, 15, 0, 0).getTime();
    const empty = summarizeTemperature([], now);
    assert.equal(empty.band, 'cold');
    assert.equal(empty.dominant, '');

    const high = summarizeTemperature([msg('哈哈 笑死', '111', '阿风', now - 60000), msg('太好了 开心', '222', '小鱼', now - 30000)], now);
    assert.equal(high.band, 'high');
    assert.equal(high.participants.length, 2);
    assert.equal(high.sample, 2);

    const low = summarizeTemperature([msg('今天好累', '111', '阿风', now - 60000), msg('失眠了 好难受', '111', '阿风', now - 30000)], now);
    assert.equal(low.band, 'low');
    assert.equal(low.dominant, '阿风');

    const calm = summarizeTemperature([msg('确实', '111', '阿风', now - 60000)], now);
    assert.equal(calm.band, 'calm');

    const old = summarizeTemperature([msg('哈哈 笑死', '111', '阿风', now - 2 * 3600 * 1000)], now);
    assert.equal(old.band, 'cold');
    assert.equal(summarizeTemperature(null, now).band, 'cold');
});

test('director: decideDirector covers the eight actions', () => {
    const now = Date.now();
    const act = (args) => decideDirector({ now, ...args });
    assert.equal(act({ addressed: true, messages: [msg('在吗', '111', '阿风', now - 1000)] }).action, 'answer');
    assert.equal(act({ messages: [] }).action, 'leave');
    assert.equal(act({ messages: [{}, { content: '   ' }] }).action, 'leave');

    // 复读：≥3 条相同
    const rep = [msg('笑死我了', '111', 'A', now - 30000), msg('笑死我了', '222', 'B', now - 20000), msg('笑死我了', '333', 'C', now - 10000)];
    assert.equal(act({ messages: rep }).action, 'leave');

    // 情绪低 + 无问句 → company
    assert.equal(act({ messages: [msg('今天好累啊', '111', 'A', now - 5000)] }).action, 'company');

    // 问句 → answer
    assert.equal(act({ messages: [msg('这个配方怎么合成', '111', 'A', now - 5000)] }).action, 'answer');

    // 短反应 → react
    assert.equal(act({ messages: [msg('哈哈', '111', 'A', now - 5000)] }).action, 'react');

    // 收尾 → close
    assert.equal(act({ messages: [msg('嗯嗯', '111', 'A', now - 20000), msg('好的', '222', 'B', now - 5000)] }).action, 'close');

    // 潜水触发 → light
    assert.equal(act({ messages: [msg('今天天气不错', '111', 'A', now - 5000)], trigger: 'idle' }).action, 'light');

    // 热聊 + 长句 → ask
    const hot = [
        msg('晚上一起挖矿吧', '111', 'A', now - 60000),
        msg('我也去', '222', 'B', now - 50000),
        msg('八点开搞', '111', 'A', now - 40000),
        msg('我觉得可以去那个新地图探索一下矿洞', '222', 'B', now - 30000),
    ];
    assert.equal(act({ messages: hot }).action, 'ask');

    // 老消息 → wait
    assert.equal(act({ messages: [msg('今天天气不错', '111', 'A', now - 30 * 60 * 1000)] }).action, 'wait');

    // 私聊有消息 → answer
    assert.equal(act({ isGroup: false, messages: [msg('在吗', '111', '阿风', now - 1000)] }).action, 'answer');

    const all = act({ addressed: true, messages: [msg('在吗', '111', 'A', now - 1000)] });
    assert.ok(DIRECTOR_ACTIONS[all.action]);
    assert.ok(all.label && all.hint && all.reason);
});

// ───────────────────────── roles ─────────────────────────

test('roles: builds evidence-based impressions and degrades safely', (t) => {
    const { raw, add } = makeDb();
    const now = Date.now();
    const noon = (daysAgo) => new Date(2026, 11, 20 - daysAgo, 14, 0, 0).getTime();

    // 阿风：整合包 + 乐子，3 条
    add('111', '阿风', noon(12), '配方又报错了 这个整合包真折磨人');
    add('111', '阿风', noon(11), '哈哈哈 笑死 离谱 绷不住');
    add('111', '阿风', noon(10), '这个mod版本有问题 总是崩溃');

    // 阿明：100 天前就来了，最近只冒泡两次但有求助
    add('222', '阿明', noon(100), '老成员报到');
    add('222', '阿明', noon(2), '求助 有没有人知道这个怎么弄');
    add('222', '阿明', noon(2) + 30000, '谢谢');

    // 小鱼：新来的
    add('333', '小鱼', noon(1), '大家好呀');

    // 111 ↔ 222 相邻两对，形成互动边
    add('111', '阿风', noon(3), '晚上吃啥');
    add('222', '阿明', noon(3) + 60000, '随便吧');
    add('111', '阿风', noon(3) + 3600000, '那就火锅');
    add('222', '阿明', noon(3) + 3660000, '行');

    // agent 内部协同消息（source='agent'）不算群成员，不能混进群友印象/互动边
    add('agent:qq-user-1000000000-17', '内部通讯', noon(2), '配方 报错 这个整合包真折磨人', GROUP, 'agent');
    add('agent:qq-user-1000000000-17', '内部通讯', noon(2) + 30000, '笑死 离谱 绷不住 乐子', GROUP, 'agent');
    add('agent:qq-group-700000002-26', '内部通讯', noon(2) + 60000, 'mod 版本 崩溃', GROUP, 'agent');

    const graph = buildRoleGraph({ db: raw }, GROUP, now);
    assert.equal(graph.members.length, 3);
    assert.equal(graph.members.some((m) => m.qq.startsWith('agent:')), false);
    assert.equal(graph.edges.some((e) => e.a.startsWith('agent:') || e.b.startsWith('agent:')), false);
    const feng = graph.members.find((m) => m.qq === '111');
    const ming = graph.members.find((m) => m.qq === '222');
    const yu = graph.members.find((m) => m.qq === '333');
    assert.ok(feng.roles.includes('整合包专家'));
    assert.ok(feng.roles.includes('负责发乐子'));
    assert.ok(ming.roles.includes('潜水但关键时刻会说话'));
    assert.ok(ming.roles.includes('老成员'));
    assert.ok(yu.roles.includes('新来的'));
    const edge = graph.edges.find((e) => (e.a === '111' && e.b === '222') || (e.a === '222' && e.b === '111'));
    assert.ok(edge, JSON.stringify(graph.edges));
    assert.ok(edge.weight >= 2);

    const text = renderRoleGraph(graph, { currentQq: '222', maxMembers: 8 });
    assert.ok(text.split('\n')[0].includes('222'));
    assert.ok(text.split('\n')[0].includes('正在跟你说话'));
    assert.ok(text.length <= 700);
    assert.equal(renderRoleGraph({ members: [] }), '');
    assert.equal(renderRoleGraph(null), '');

    // 非群 / 坏 db 不炸
    assert.deepEqual(buildRoleGraph({ db: raw }, USER, now).members, []);
    assert.deepEqual(buildRoleGraph(null, GROUP, now).members, []);
    assert.deepEqual(buildRoleGraph({ db: { prepare() { throw new Error('boom'); } } }, GROUP, now).members, []);
    assert.deepEqual(buildRoleGraph({}, GROUP, now).members, []);
});

// ───────────────────────── service ─────────────────────────

test('service: remembers all kinds, dedupes, recalls, resolves', (t) => {
    const { svc } = makeService(t);
    const now = Date.now();

    const fact = svc.remember({ peer: GROUP, kind: 'fact', content: '阿风喜欢某个整合包', about: '阿风', topic: '整合包' });
    assert.ok(fact.id);
    svc.remember({ peer: GROUP, kind: 'fact', content: '阿风喜欢某个整合包', about: '阿风' });
    svc.remember({ peer: GROUP, kind: 'relation', content: '阿风和老大经常一起玩', about: '阿风' });
    svc.remember({ peer: GROUP, kind: 'event', content: '全群找了一晚上不存在的矿' });
    const promise = svc.remember({ peer: GROUP, kind: 'promise', content: '问问阿风面试结果', about: '阿风', dueAt: now + 3600 * 1000 });
    svc.remember({ peer: GROUP, kind: 'change', content: '阿风最近开始早睡了', about: '阿风', care: '问一句睡得怎么样' });
    svc.remember({ peer: GROUP, kind: 'opinion', content: '整合包太折磨人了' });
    svc.remember({ peer: GROUP, kind: 'history', content: '群名来自第二赛季' });
    svc.remember({ peer: GROUP, kind: 'correction', content: '正确配方是八个板', quote: '之前说六个板' });
    svc.remember({ peer: GROUP, kind: 'meme', content: '不存在的矿' });
    svc.remember({ peer: GROUP, kind: 'care', content: '问问阿风失眠好了没', about: '阿风', careAt: now - 1000 });

    const state = svc.store.load(GROUP);
    assert.equal(state.facts.length, 1);
    assert.equal(state.facts[0].repeat, 2);
    for (const field of ['facts', 'relations', 'events', 'promises', 'changes', 'opinions', 'history', 'corrections', 'memes', 'care']) {
        assert.equal(state[field].length, 1, field);
    }

    const recalled = svc.recall({ peer: GROUP, kind: 'fact', query: '整合包' });
    assert.equal(recalled.length, 1);
    assert.equal(recalled[0].kind, 'fact');
    assert.equal(svc.recall({ peer: GROUP, kind: 'correction' })[0].quote, '之前说六个板');
    assert.equal(svc.recall({ peer: GROUP, kind: 'care' }).length, 1);
    assert.equal(svc.recall({ peer: GROUP, query: '不存在' }).length, 2); // event + meme
    assert.equal(svc.recall({ peer: GROUP, kind: 'relation', query: '没有这回事' }).length, 0);
    assert.equal(svc.recall({ peer: GROUP, limit: 2 }).length, 2);

    const resolved = svc.resolve({ peer: GROUP, id: promise.id, note: '问过了' });
    assert.equal(resolved.resolved, true);
    assert.equal(resolved.status, 'done');
    assert.equal(svc.store.load(GROUP).promises[0].status, 'done');
    assert.throws(() => svc.resolve({ peer: GROUP, id: 'nope' }), /没找到/);

    // 超长内容被截断；非 QQ peer 拒绝
    const long = svc.remember({ peer: USER, kind: 'fact', content: '长'.repeat(500) });
    assert.equal(long.content.length, 300);
    assert.throws(() => svc.remember({ peer: 'web-123', kind: 'fact', content: 'x' }), /peer/);
    assert.throws(() => svc.remember({ peer: GROUP, kind: 'fact', content: '   ' }), /不能是空/);
    assert.throws(() => svc.remember({ peer: GROUP, kind: 'nonsense', content: 'x' }), /不认识/);
});

test('service: routine rolls over a day, mode TTL, member levels', (t) => {
    const { svc } = makeService(t);
    const now = Date.now();

    svc.remember({ peer: GROUP, kind: 'routine', content: '把那张图整理进表情库' });
    svc.remember({ peer: GROUP, kind: 'routine', content: '顺便把桌面收拾了' });
    let r = svc.store.load(GROUP).routine;
    assert.equal(r.plan, '把那张图整理进表情库');
    assert.equal(r.extra, '顺便把桌面收拾了');
    const done = svc.completeRoutine({ peer: GROUP, note: '整理完了' });
    assert.equal(done.done, true);

    // 手动把 routine 改成昨天的未完成计划，再写今天的 → previous 要保留
    svc.store.update(GROUP, (s) => {
        s.routine = { date: '2026-12-19', plan: '画完那幅画', extra: '', done: false, doneAt: 0, note: '', previous: null };
    });
    svc.remember({ peer: GROUP, kind: 'routine', content: '今天想听歌' });
    r = svc.store.load(GROUP).routine;
    assert.equal(r.plan, '今天想听歌');
    assert.equal(r.previous.plan, '画完那幅画');
    assert.equal(r.previous.done, false);

    // 模式：中文别名 → 英文键；TTL 过期后回落 auto
    const set = svc.setMode({ peer: GROUP, mode: '普通群友', setBy: '1000000000', ttlHours: 2 });
    assert.equal(set.name, 'normal');
    assert.equal(set.expiresAt > now, true);
    assert.equal(svc.getMode(GROUP, now).explicit, true);
    assert.equal(svc.getMode(GROUP, now).label, '普通群友');
    assert.equal(svc.getMode(GROUP, now + 3 * 3600 * 1000).name, 'auto');
    assert.equal(svc.getMode(GROUP, now + 3 * 3600 * 1000).explicit, false);
    assert.throws(() => svc.setMode({ peer: GROUP, mode: '瞎写' }), /不认识的模式/);
    svc.setMode({ peer: GROUP, mode: 'auto', setBy: '1000000000' });
    assert.equal(svc.getMode(GROUP, now).name, 'auto');

    // 等级：中文别名、默认 care、非法抛错
    assert.equal(svc.getLevel(GROUP, '111'), 'care');
    assert.equal(svc.setLevel({ peer: GROUP, qq: '111', level: '只在被提及时记得' }).level, 'mention');
    assert.equal(svc.setLevel({ peer: GROUP, qq: '222', level: '主动发起' }).level, 'initiate');
    assert.equal(svc.setLevel({ peer: GROUP, qq: '333', level: 'care' }).level, 'care');
    assert.deepEqual(svc.getLevels(GROUP), { 111: 'mention', 222: 'initiate', 333: 'care' });
    assert.throws(() => svc.setLevel({ peer: GROUP, qq: 'abc', level: 'care' }), /QQ/);
    assert.throws(() => svc.setLevel({ peer: GROUP, qq: '111', level: '随便' }), /不认识/);
});

test('service: care is evidence-based and respects mention level', (t) => {
    const { svc, add } = makeService(t);
    const now = Date.now();

    // 潜水成员：最近 21 天内发言 ≥3 条，最后发言 5 天前
    for (let i = 0; i < 3; i++) add('444', '小隐', now - 5 * DAY - i * 60000, `冒个泡${i}`);
    // 昨天还在说话的人不算潜水
    for (let i = 0; i < 6; i++) add('555', '话痨', now - 10 * 60000 - i * 60000, `聊${i}`);
    // 只发过一次的菜鸟不算
    add('666', '路人', now - 6 * DAY, '路过');
    // agent 内部协同消息不算潜水群友
    for (let i = 0; i < 4; i++) add('agent:qq-user-1000000000-17', '内部通讯', now - 5 * DAY - i * 60000, `内部协同${i}`, GROUP, 'agent');

    svc.observeInbound({ peer: GROUP, qq: '111', name: '阿风', now: now - 2 * DAY });
    svc.remember({ peer: GROUP, kind: 'promise', content: '问问她面试怎么样', about: '小鱼', dueAt: now - 1000 });
    svc.remember({ peer: GROUP, kind: 'promise', content: '后天问问考试', about: '阿明', dueAt: now + 2 * DAY });
    svc.remember({ peer: GROUP, kind: 'fact', content: '阿风说最近睡不好', about: '阿风', care: '过两天问一句睡得好不好', careAt: now - 1000 });
    svc.remember({ peer: GROUP, kind: 'care', content: '问问阿风失眠好了没', about: '阿风' });
    svc.remember({ peer: GROUP, kind: 'care', content: '到点才提醒的事', about: '阿明', careAt: now + 5 * DAY });

    const care = svc.getCare(GROUP, now);
    const labels = care.map((c) => c.label).join('\n');
    assert.ok(labels.includes('答应过小鱼'), labels);
    assert.ok(!labels.includes('后天问问考试'), labels);
    assert.ok(labels.includes('阿风说最近睡不好'), labels);
    assert.ok(labels.includes('问问阿风失眠好了没'), labels);
    assert.ok(labels.includes('小隐'), labels);
    assert.ok(!labels.includes('话痨'), labels);
    assert.ok(!labels.includes('路人'), labels);
    assert.ok(!labels.includes('到点才提醒的事'), labels);
    assert.ok(!labels.includes('内部通讯'), labels);
    assert.ok(care.length <= 6);

    // 把阿风设成「只在被提及时记得」：按名字记的关心也要一起静音
    svc.setLevel({ peer: GROUP, qq: '111', level: 'mention' });
    const after = svc.getCare(GROUP, now).map((c) => c.label).join('\n');
    assert.ok(!after.includes('阿风说最近睡不好'), after);
    assert.ok(!after.includes('问问阿风失眠好了没'), after);
    assert.ok(after.includes('答应过小鱼'), after);

    // 把小隐设成 mention：潜水提醒消失
    svc.setLevel({ peer: GROUP, qq: '444', level: 'mention' });
    assert.ok(!svc.getCare(GROUP, now).map((c) => c.label).join('\n').includes('小隐'));
});

test('service: observeInbound tracks rename and persists aliases', (t) => {
    const { svc } = makeService(t);
    const now = Date.now();
    assert.deepEqual(svc.observeInbound({ peer: GROUP, qq: '111', name: '阿风', now: now - DAY }), { changed: false, from: '', to: '' });
    const res = svc.observeInbound({ peer: GROUP, qq: '111', name: '风哥', now: now - 1000 });
    assert.equal(res.changed, true);
    assert.equal(res.from, '阿风');
    assert.equal(res.to, '风哥');
    const st = svc.store.load(GROUP);
    assert.equal(st.members['111'].name, '风哥');
    assert.ok(st.members['111'].aliases.includes('阿风'));
    assert.equal(st.changes.length, 1);
    assert.ok(st.changes[0].content.includes('风哥'));
    assert.ok(st.changes[0].careNote);
    // 同名再来不重复记
    assert.equal(svc.observeInbound({ peer: GROUP, qq: '111', name: '风哥', now }).changed, false);
    assert.equal(svc.store.load(GROUP).changes.length, 1);
    // 超长脏名字：不登记、不改名
    assert.equal(svc.observeInbound({ peer: GROUP, qq: '777', name: '长'.repeat(41), now }).changed, false);
    assert.equal(svc.store.load(GROUP).members['777'], undefined);
    assert.equal(svc.store.load(GROUP).members['111'].name, '风哥');
    // 空参数不炸
    assert.equal(svc.observeInbound({ peer: GROUP, qq: '', name: '' }).changed, false);
});

test('service: observeInbound throttles state writes to once per 6h', (t) => {
    const { svc, home } = makeService(t);
    const file = path.join(home, 'JINGJINGbot', 'evolution', 'peers', `${GROUP}.json`);
    const base = Date.now();
    svc.observeInbound({ peer: GROUP, qq: '111', name: '阿风', now: base });
    assert.ok(fs.existsSync(file));
    const mtime1 = fs.statSync(file).mtimeMs;
    // 6h 内、没改名 → 不重写文件
    svc.observeInbound({ peer: GROUP, qq: '111', name: '阿风', now: base + 3600 * 1000 });
    assert.equal(fs.statSync(file).mtimeMs, mtime1);
    // 改名 → 立即写
    const renamed = svc.observeInbound({ peer: GROUP, qq: '111', name: '风哥', now: base + 2 * 3600 * 1000 });
    assert.equal(renamed.changed, true);
    assert.ok(fs.statSync(file).mtimeMs >= mtime1);
    // 距上次写盘超过 6h → 刷新一次
    svc.observeInbound({ peer: GROUP, qq: '111', name: '风哥', now: base + 9 * 3600 * 1000 });
    const saved = svc.store.load(GROUP);
    assert.equal(saved.members['111'].name, '风哥');
    assert.equal(saved.members['111'].lastSeenAt, base + 9 * 3600 * 1000);
});

test('service: renderContext includes the ten blocks and stays bounded', (t) => {
    const { svc, add } = makeService(t);
    const now = Date.now();
    for (let i = 0; i < 4; i++) add('111', '阿风', now - 5 * DAY - i * 60000, `配方报错 整合包真折磨人 mod版本崩溃 ${i}`);
    for (let i = 0; i < 3; i++) add('222', '小鱼', now - 4 * DAY - i * 60000, '哈哈哈 笑死 离谱');

    svc.observeInbound({ peer: GROUP, qq: '111', name: '阿风', now: now - DAY });
    svc.remember({ peer: GROUP, kind: 'fact', content: '阿风喜欢某个整合包', about: '111' });
    svc.remember({ peer: GROUP, kind: 'relation', content: '阿风和老大经常一起玩', about: '111' });
    svc.remember({ peer: GROUP, kind: 'event', content: '全群找了一晚上不存在的矿' });
    svc.remember({ peer: GROUP, kind: 'promise', content: '问问面试结果', about: '小鱼', dueAt: now - 1000 });
    svc.remember({ peer: GROUP, kind: 'change', content: '阿风最近开始早睡了', about: '111', care: '问一句睡得怎么样' });
    svc.remember({ peer: GROUP, kind: 'opinion', content: '整合包太折磨人了' });
    svc.remember({ peer: GROUP, kind: 'history', content: '群名来自第二赛季' });
    svc.remember({ peer: GROUP, kind: 'correction', content: '正确配方是八个板', quote: '之前说六个板' });
    svc.remember({ peer: GROUP, kind: 'routine', content: '把那张图整理进表情库' });
    svc.remember({ peer: GROUP, kind: 'meme', content: '不存在的矿' });
    svc.remember({ peer: GROUP, kind: 'care', content: '问问阿风失眠好了没', about: '111', careAt: now - 1000 });

    const messages = [
        msg('笑死 这也太离谱了', '111', '阿风', now - 60000, { msg_id: 9001 }),
        msg('笑死 这也太离谱了', '222', '小鱼', now - 50000, { msg_id: 9002 }),
        msg('不存在的矿', '222', '小鱼', now - 40000, { msg_id: 9003 }),
        msg('今天好累啊 不想动', '222', '小鱼', now - 30000, { msg_id: 9004 }),
    ];
    const text = svc.renderContext({ peer: GROUP, qq: '222', isGroup: true, messages, now });
    for (const block of ['鲸鲸的此刻', '当前模式', '这轮倾向', '气氛', '关系记忆', '群友印象', '观点', '纠错', '自己的生活线', '共同历史', '群内梗', '可关心的事']) {
        assert.ok(text.includes(block), `缺少块: ${block}\n${text}`);
    }
    assert.ok(text.includes('阿风喜欢某个整合包'));
    assert.ok(text.includes('之前说六个板'));
    assert.ok(text.includes('把那张图整理进表情库'));
    assert.ok(text.includes('不存在的矿'));
    assert.ok(text.length <= 2600, `太长: ${text.length}`);

    // 梗被自动采到，且同一批消息重复渲染不重复计数
    const m1 = svc.store.load(GROUP).memes.find((m) => m.content === '笑死这也太离谱了');
    assert.ok(m1 && m1.count === 2, JSON.stringify(svc.store.load(GROUP).memes));
    svc.renderContext({ peer: GROUP, qq: '222', isGroup: true, messages, now: now + 1000 });
    const m2 = svc.store.load(GROUP).memes.find((m) => m.content === '笑死这也太离谱了');
    assert.equal(m2.count, 2);

    // 非群聊不带群友印象；非法 peer 返回 ''；永不抛
    const privateText = svc.renderContext({ peer: USER, qq: '20002', isGroup: false, messages: [msg('在吗', '20002', '老大', now - 1000)], now });
    assert.ok(privateText.includes('鲸鲸的此刻'));
    assert.ok(!privateText.includes('群友印象'));
    assert.equal(svc.renderContext({ peer: 'web-1', messages: [], now }), '');
    assert.equal(svc.renderContext({}, now), '');
    assert.equal(typeof svc.renderContext({ peer: GROUP, now, messages: null }), 'string');
    assert.equal(svc.renderContext(null), '');
});

test('evolution index: snapshot provider registers and fail-closes on non-QQ', (t) => {
    const home = tmpHome(t);
    const { raw } = makeDb();
    const providers = new Map();
    const snapshotManager = {
        registerProvider(p) { providers.set(p.name, p); return () => providers.delete(p.name); },
    };
    let cfg = { evolution_enabled: true };
    const evo = createPersonaEvolution({ dshHome: home, db: { db: raw }, getConfig: () => cfg, logger: { warn() { }, info() { }, debug() { } } });
    const unreg = evo.registerSnapshot(snapshotManager, {
        getSpeaker: () => '111',
        getMessages: () => [msg('笑死 太离谱了', '111', '阿风', Date.now() - 1000, { msg_id: 1 }), msg('笑死 太离谱了', '222', '小鱼', Date.now() - 500, { msg_id: 2 })],
    });
    const p = providers.get('napcat:evolution');
    assert.ok(p);
    assert.equal(p.order, 50);
    assert.equal(p.qqOnly, true);

    const text = p.provide({ peer: GROUP, qq: '111', isGroup: true }, {});
    assert.ok(text.includes('鲸鲸的此刻'));

    // 非 QQ 会话 / 非 QQ peer → 空
    assert.equal(p.provide({ peer: 'web-1' }, {}), '');
    assert.equal(p.provide({ peer: 'default' }, {}), '');

    // 总开关关掉 → 空
    cfg = { evolution_enabled: false };
    assert.equal(p.provide({ peer: GROUP, qq: '111', isGroup: true }, {}), '');
    cfg = { evolution_enabled: true };

    // 坏消息/坏 hook 不炸
    assert.equal(typeof p.provide({ peer: GROUP }, {}), 'string');
    unreg();
    assert.equal(providers.has('napcat:evolution'), false);
    evo.dispose();
});

test('tools/index integration is wired to ../evolution/tools.js', () => {
    const repo = path.resolve(import.meta.dirname, '..');
    const toolsIndex = fs.readFileSync(path.join(repo, 'dist', 'tools', 'index.js'), 'utf8');
    assert.match(toolsIndex, /from '\.\.\/evolution\/tools\.js'/);
    assert.match(toolsIndex, /createEvolutionTools\(options\.evolution\)/);
    const evoIndex = fs.readFileSync(path.join(repo, 'dist', 'evolution', 'index.js'), 'utf8');
    assert.match(evoIndex, /name: 'napcat:evolution'/);
    assert.match(evoIndex, /order: 50/);
    const main = fs.readFileSync(path.join(repo, 'dist', 'index.js'), 'utf8');
    assert.match(main, /createPersonaEvolution/);
    assert.match(main, /observeInbound/);
    assert.match(main, /evolution: personaEvolution\.service/);
    assert.match(evoIndex, /evolution_enabled/);
    assert.match(fs.readFileSync(path.join(repo, 'dist', 'config', 'schema.js'), 'utf8'), /evolution_enabled/);
});


// ───────────────────────── v0.4.0-w.2 修复回归 ─────────────────────────

test('service: resolve 唯一后缀、假 id 不写盘、resolved 仍可 recall', (t) => {
    const { svc, home } = makeService(t);
    const file = path.join(home, 'JINGJINGbot', 'evolution', 'peers', `${GROUP}.json`);
    const promise = svc.remember({ peer: GROUP, kind: 'promise', content: '问问阿风面试结果', dueAt: Date.now() + 3600000 });
    const before = JSON.parse(fs.readFileSync(file, 'utf8')).meta.updatedAt;
    assert.throws(() => svc.resolve({ peer: GROUP, id: 'ev_promise_0_nope' }), /没找到/);
    assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).meta.updatedAt, before); // 假 id 不写盘
    const hit = svc.resolve({ peer: GROUP, id: `promise:${promise.id.slice(-4)}` }); // kind:后缀 也能认
    assert.equal(hit.resolved, true);
    const again = svc.recall({ peer: GROUP, kind: 'promise' });
    assert.equal(again.length, 1);
    assert.equal(again[0].resolved, true); // 旧账还在，但带 resolved 标记（render 会显示「已划掉」）
});

test('service: 昵称带 < 或多余空格不再每轮误判改名', (t) => {
    const { svc } = makeService(t);
    const now = Date.now();
    const first = svc.observeInbound({ peer: GROUP, qq: '111', name: '  小<三  ', now: now - 2000 });
    assert.equal(first.changed, false);
    assert.equal(svc.store.load(GROUP).members['111'].name, '小‹三'); // 跟 store 一样清洗
    assert.equal(svc.observeInbound({ peer: GROUP, qq: '111', name: '小<三', now: now - 1000 }).changed, false);
    assert.equal(svc.observeInbound({ peer: GROUP, qq: '111', name: '小<三', now }).changed, false);
    assert.equal(svc.store.load(GROUP).changes.length, 0);
});

test('service: 等级原型键被拒、recall(routine) 可翻、getCare 不收未来变化', (t) => {
    const { svc } = makeService(t);
    const now = Date.now();
    for (const bad of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
        assert.throws(() => svc.setLevel({ peer: GROUP, qq: '111', level: bad }), /不认识/);
    }
    svc.remember({ peer: GROUP, kind: 'routine', content: '今天想听歌' });
    const r = svc.recall({ peer: GROUP, kind: 'routine' });
    assert.equal(r.length, 1);
    assert.equal(r[0].content, '今天想听歌');
    svc.store.update(GROUP, (s) => {
        s.changes.push({ id: 'future', content: '未来的变化', about: '888', at: now + DAY, resolved: false });
    });
    assert.equal(svc.getCare(GROUP, now).some((c) => c.label.includes('未来')), false);
});

test('roles: 改名后用最新一条 sender_name；超长当前说话人名字不再被截死', (t) => {
    const { raw, add } = makeDb();
    const now = Date.now();
    add('777', 'AAA旧名', now - 5000, '嗯');
    add('777', '~~正名', now - 4000, '嗯嗯');
    add('777', 'ZZZ新名', now - 3000, '嗯嗯嗯');
    const g = buildRoleGraph({ db: raw }, GROUP, now);
    assert.equal(g.members.find((m) => m.qq === '777').name, 'ZZZ新名');

    const graph = { members: [{ qq: '888', name: '长'.repeat(800), roles: ['整合包专家', '爱抬杠'], tone: '认真', note: 'x' }], edges: [] };
    const text = renderRoleGraph(graph, { currentQq: '888', maxMembers: 1 });
    assert.ok(text.length > 0 && text.includes('（正在跟你说话）'), text);
    assert.ok(Array.from(text).length <= 700);
});

test('director: 7–8 点按夜间；humor 按不同词种计', () => {
    const at = (hour) => new Date(2026, 11, 20, hour, 0, 0).getTime();
    assert.equal(inferAutoMode({ messages: [], now: at(7) }), 'night');
    assert.equal(inferAutoMode({ messages: [], now: at(8) }), 'normal');
    const twoSame = [msg('笑死 了', '111', 'A', at(14) - 2000), msg('笑死 了', '222', 'B', at(14) - 1000)];
    assert.notEqual(inferAutoMode({ messages: twoSame, now: at(14) }), 'humor');
});

test('parseDue: 绝对日期按本地时间（纯日期默认 10:00），认不出带 fallback 标记', () => {
    const base = new Date(2026, 11, 20, 12, 0).getTime();
    const d = parseDue('2026-12-25', base);
    assert.equal(d.dueAt, new Date(2026, 11, 25, 10, 0, 0, 0).getTime());
    assert.equal(parseDue('2026-12-25 10:00', base).dueAt, d.dueAt);
    assert.equal(parseDue('2026年12月25日 10:00', base).dueAt, d.dueAt);
    assert.equal(parseDue('2026-12-25 10:00:30', base).dueAt, new Date(2026, 11, 25, 10, 0, 30).getTime());
    const junk = parseDue('下周三吧', base);
    assert.equal(junk.fallback, true);
    assert.equal(junk.dueAt, base + 3 * 3600 * 1000);
    assert.equal(parseDue('2026-01-01', base).fallback, true);
    assert.equal(parseDue('2h', base).dueAt, base + 2 * 3600 * 1000);
    assert.equal(parseDue('2h', base).fallback, undefined);
});

test('store: mutator 抛错时不写盘（半改状态不落盘）', (t) => {
    const home = tmpHome(t);
    const store = new EvolutionStore({ dshHome: home });
    const st = store.load(GROUP);
    st.facts.push({ id: 'f1', content: '原来', at: 1 });
    store.save(GROUP, st);
    const file = path.join(store.dir, `${GROUP}.json`);
    const before = fs.readFileSync(file, 'utf8');
    store.update(GROUP, (s) => { s.facts[0].content = '改了一半'; throw new Error('boom'); });
    assert.equal(fs.readFileSync(file, 'utf8'), before);
});

test('service: 超长记忆 + 大角色块 + 长生活线仍不超预算，尾部块不丢', (t) => {
    const { svc, add } = makeService(t);
    const now = Date.now();
    for (let u = 0; u < 8; u++) {
        for (let i = 0; i < 12; i++) add(String(10000 + u), '超长名字成员' + u + '·' + '长'.repeat(6), now - 5 * DAY + i * 1000, '整合包 配方 报错 崩溃 mod 版本 教程 笑死 离谱 ' + i);
    }
    for (const kind of ['fact', 'relation', 'event', 'promise', 'change', 'opinion', 'history', 'correction', 'meme', 'care']) {
        for (let i = 0; i < 4; i++) {
            svc.remember({
                peer: GROUP, kind, about: '超长名字成员0',
                content: '这个记忆挺长的'.repeat(20).slice(0, 200) + i,
                ...(kind === 'promise' ? { dueAt: now - 1000 } : {}),
                ...(kind === 'change' ? { care: '记得问一句' } : {}),
                ...(kind === 'care' ? { careAt: now - 1000 } : {}),
            });
        }
    }
    svc.remember({ peer: GROUP, kind: 'routine', content: '今天计划'.repeat(50) });
    svc.remember({ peer: GROUP, kind: 'routine', content: '还想做'.repeat(50) });
    svc.store.update(GROUP, (s) => {
        s.routine.previous = { date: '2026-12-19', plan: '昨天计划'.repeat(50), extra: '昨天还想'.repeat(50), done: false, note: '' };
    });
    const text = svc.renderContext({
        peer: GROUP, qq: '10000', isGroup: true,
        messages: [msg('整合包 配方 报错 崩溃 笑死 离谱', '10000', '超长名字成员0', now - 1000, { msg_id: 999999 })],
        now,
    });
    // 外包装（标题 + description）约 134 字；内容预算 1600
    assert.ok(text.length <= 1600 + 400, `太长: ${text.length}`);
    for (const block of ['当前模式', '这轮倾向', '关系记忆', '群友印象', '观点', '纠错', '自己的生活线', '共同历史', '群内梗', '可关心的事']) {
        assert.ok(text.includes(block), `超预算后丢了块: ${block}`);
    }
    assert.ok(!/### [^\n]*$/.test(text), '不能留下空的 ### 标题');
});
