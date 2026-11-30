import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { stop } from '../src/stop.js';

// A fake process table: `dies` is the signal the process exits on.
function fake(dies) {
  const sent = [];
  let alive = true;
  const kill = (target, sig) => {
    if (!alive) throw Object.assign(new Error('gone'), { code: 'ESRCH' });
    sent.push([target, sig]);
    if (sig === dies) alive = false;
    return true;
  };
  return { sent, kill, isAlive: () => alive };
}
const fast = { grace: 30, tick: 5 };

test('ctrl+c to the whole job first; done when the process exits', async () => {
  const p = fake('SIGINT');
  assert.equal(await stop({ pid: 10, pgid: 7, group: true }, { ...fast, kill: p.kill, isAlive: p.isAlive }), 'SIGINT');
  assert.deepEqual(p.sent, [[-7, 'SIGINT']]);
});

test('escalates to SIGTERM, then SIGKILL, while it keeps running', async () => {
  const p = fake('SIGKILL');
  assert.equal(await stop({ pid: 10, pgid: 7, group: false }, { ...fast, kill: p.kill, isAlive: p.isAlive }), 'SIGKILL');
  assert.deepEqual(p.sent, [[10, 'SIGINT'], [10, 'SIGTERM'], [10, 'SIGKILL']]);
});

test('already gone counts as stopped; no permission is reported', async () => {
  const gone = { kill: () => { throw Object.assign(new Error('x'), { code: 'ESRCH' }); }, isAlive: () => false };
  assert.equal(await stop({ pid: 10, group: false }, { ...fast, ...gone }), 'gone');
  const denied = { kill: () => { throw Object.assign(new Error('x'), { code: 'EPERM' }); }, isAlive: () => true };
  await assert.rejects(stop({ pid: 10, group: false }, { ...fast, ...denied }), /not allowed to stop pid 10/);
});

test('stops a real process that ignores ctrl+c', async () => {
  const child = spawn(process.execPath, ['-e', "process.on('SIGINT', () => {}); setInterval(() => {}, 1000)"], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 200));
  const sig = await stop({ pid: child.pid, group: false }, { grace: 500 });
  assert.equal(sig, 'SIGTERM');
});
