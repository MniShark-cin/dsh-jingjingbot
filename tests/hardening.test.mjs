import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { TaskScheduler } from '../dist/scheduler/index.js';
import { TaskRepository } from '../dist/storage/repositories/task.repo.js';
import { parseJsonBody, MAX_JSON_BODY_BYTES } from '../dist/server/routes.js';
import { synthesizeWav } from '../dist/voice/sapi-tts.js';
import { NapCatGatewayServer } from '../dist/gateway/server.js';

function makeScheduler(task, dispatchWakeup) {
    const logs = { warn: [], error: [] };
    const db = {
        getScheduledTask(id) { return id === task.id ? task : null; },
        completeScheduledTask(id, nextRunAt) {
            if (nextRunAt === undefined) task.status = 'completed';
            else task.next_run_at = nextRunAt;
            return true;
        },
        updateScheduledTask(id, updates) { Object.assign(task, updates); return true; },
    };
    const scheduler = new TaskScheduler({
        db,
        logger: { warn: (...args) => logs.warn.push(args), error: (...args) => logs.error.push(args) },
        systemEventHub: dispatchWakeup ? { dispatchScheduledTask: dispatchWakeup } : undefined,
        dispatchWakeup,
    });
    const armed = [];
    scheduler.armTimer = (current) => armed.push(current.next_run_at);
    return { scheduler, logs, db, armed, task };
}

const recurringRule = { frequency: 'custom', days_of_week: [1, 2, 3, 4, 5, 6, 7], time_of_day: '09:30' };

test('gateway authenticates header and query tokens without accepting wrong ones', () => {
    const gateway = new NapCatGatewayServer({ token: 'test-secret' });
    assert.equal(gateway.authenticate({ headers: { authorization: 'Bearer test-secret' }, url: '/' }), true);
    assert.equal(gateway.authenticate({ headers: {}, url: '/?access_token=test-secret' }), true);
    assert.equal(gateway.authenticate({ headers: { authorization: 'Bearer wrong' }, url: '/' }), false);
    assert.equal(gateway.authenticate({ headers: {}, url: '/' }), false);
});

test('trigger failure stops once-task retry loop', async () => {
    const { scheduler, task, armed } = makeScheduler({
        id: 'once-fail', type: 'once', status: 'pending', peer: 'group_1', creator: 'u', prompt: 'p', recurring_rule: null, next_run_at: Date.now() - 1,
    }, async () => { throw new Error('bridge down'); });
    await scheduler.triggerTask(task.id);
    assert.equal(task.status, 'failed');
    assert.equal(armed.length, 0);
});

test('recurring dispatch failure advances schedule instead of staying due', async () => {
    const { scheduler, task, armed } = makeScheduler({
        id: 'recur-fail', type: 'recurring', status: 'pending', peer: 'group_1', creator: 'u', prompt: 'p', recurring_rule: recurringRule, next_run_at: Date.now() - 1,
    }, async () => { throw new Error('bridge down'); });
    const before = Date.now();
    await scheduler.triggerTask(task.id);
    assert.equal(task.status, 'pending');
    assert.ok(task.next_run_at > before);
    assert.equal(armed.length, 1);
    assert.equal(armed[0], task.next_run_at);
});

test('missing dispatcher does not mark task as delivered', async () => {
    const { scheduler, task } = makeScheduler({ id: 'no-dispatch', type: 'once', status: 'pending', peer: 'group_1', creator: 'u', prompt: 'p', recurring_rule: null, next_run_at: Date.now() - 1 });
    await scheduler.triggerTask(task.id);
    assert.equal(task.status, 'failed');
});

test('successful once dispatch completes the task', async () => {
    let calls = 0;
    const { scheduler, task } = makeScheduler({ id: 'once-ok', type: 'once', status: 'pending', peer: 'group_1', creator: 'u', prompt: 'p', recurring_rule: null, next_run_at: Date.now() - 1 }, async () => { calls += 1; });
    await scheduler.triggerTask(task.id);
    assert.equal(calls, 1);
    assert.equal(task.status, 'completed');
});

test('timer callback contains rejected triggerTask', async () => {
    const errors = [];
    const scheduler = new TaskScheduler({
        db: { getScheduledTask() { throw new Error('db unavailable'); } },
        logger: { warn() {}, error: (...args) => errors.push(args) },
    });
    const originalSetTimeout = globalThis.setTimeout;
    let callback;
    globalThis.setTimeout = (fn) => { callback = fn; return 1; };
    try { scheduler.armTimer({ id: 'timer-boundary', status: 'pending', next_run_at: Date.now() - 1 }); }
    finally { globalThis.setTimeout = originalSetTimeout; }
    assert.equal(typeof callback, 'function');
    assert.doesNotThrow(() => callback());
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(errors.length, 1);
});

test('task repository persists only known failure states', () => {
    let sql = '';
    let values = [];
    const repo = new TaskRepository(() => ({ prepare(text) { sql = text; return { run(...args) { values = args; return { changes: 1 }; } }; } }));
    assert.equal(repo.updateScheduledTask('task-1', { status: 'failed' }), true);
    assert.match(sql, /status = \?/);
    assert.deepEqual(values.slice(1), ['failed', 'task-1']);
    assert.throws(() => repo.updateScheduledTask('task-1', { status: 'typo' }), /不支持/);
});

test('next run validates custom rules and never falls back to now plus one day', () => {
    const scheduler = new TaskScheduler({ db: {} });
    const base = new Date(2026, 11, 16, 10, 0, 0).getTime();
    const next = scheduler.computeNextRunAt(recurringRule, base);
    const date = new Date(next);
    assert.ok(next > base && next - base <= 2 * 86400000);
    assert.equal(date.getHours(), 9);
    assert.equal(date.getMinutes(), 30);
    assert.ok(recurringRule.days_of_week.includes(date.getDay() === 0 ? 7 : date.getDay()));
    for (const bad of [
        { frequency: 'custom', days_of_week: [], time_of_day: '09:30' },
        { frequency: 'custom', days_of_week: [0, 8], time_of_day: '09:30' },
        { frequency: 'custom', days_of_week: ['1'], time_of_day: '09:30' },
        { frequency: 'yearly', time_of_day: '09:30' },
        { frequency: 'daily', time_of_day: '25:00' },
    ]) assert.throws(() => scheduler.computeNextRunAt(bad, base));
});

test('JSON body accepts boundary size and rejects oversized', async () => {
    const tiny = Buffer.from('{"a":1}');
    assert.deepEqual(await parseJsonBody(Readable.from([tiny]), tiny.length), { a: 1 });
    assert.deepEqual(await parseJsonBody(Readable.from([''])), {});
    assert.equal(MAX_JSON_BODY_BYTES, 1024 * 1024);
    await assert.rejects(parseJsonBody(Readable.from([tiny, tiny]), tiny.length), (err) => err.code === 'BODY_TOO_LARGE' && err.statusCode === 413);
});

test('TTS encodes voice name and output path without PowerShell interpolation', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jingjingbot-hardening-'));
    try {
        const marker = path.join(tmpDir, 'injected.txt');
        const attack = `$(Set-Content -Path '${marker}' -Value injected)`;
        await synthesizeWav('test', { voiceName: attack, tmpDir });
        assert.equal(fs.existsSync(marker), false);
        const result = await synthesizeWav('语音回归测试。', { voiceName: 'Microsoft Huihui Desktop', rate: -2, tmpDir });
        assert.equal(result.ok, true, result.error);
        assert.equal(fs.readFileSync(result.file).subarray(0, 4).toString(), 'RIFF');
    } finally { fs.rmSync(tmpDir, { recursive: true, force: true }); }
});
