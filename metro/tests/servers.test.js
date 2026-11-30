import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isMetro, kindOf, parseListen, parsePs, parseCwd, uptime, projectOf, groupTarget, find } from '../src/servers.js';

const LSOF_LISTEN = [
  'p3013', 'cnode', 'f23', 'n*:8199',
  'p3378', 'cnode', 'f15', 'n127.0.0.1:4321',
  'p4371', 'cControlCenter', 'f8', 'n*:7000', 'f9', 'n*:7000', 'f10', 'n*:5000',
  'p5000', 'cnode', 'f20', 'n*:8081', 'f21', 'n[::1]:8081',
].join('\n');

const PS = `
  2709  2709 01:02:03 /opt/homebrew/bin/zsh -l
  2712  2712    12:05 node /opt/homebrew/bin/pnpm exec expo start --web --port 8199
  3013  2712    12:04 node ./node_modules/.bin/../expo/bin/cli start --web --port 8199 --clear
  3378  3378 2-03:00:00 node /usr/local/lib/astro dev
  4999  2709     0:07 /bin/zsh -i
  5000  4999     0:05 node /Users/me/app/node_modules/react-native/cli.js start --port 8081
`;

test('isMetro: react-native, expo and metro servers, not other node servers', () => {
  assert.equal(isMetro('node ./node_modules/.bin/../expo/bin/cli start --web --port 8199'), true);
  assert.equal(isMetro('node /Users/me/app/node_modules/react-native/cli.js start --port 8081'), true);
  assert.equal(isMetro('node node_modules/.bin/react-native start'), true);
  assert.equal(isMetro('node /x/node_modules/metro/src/cli.js serve'), true);
  assert.equal(isMetro('node /usr/local/lib/astro dev'), false);
  assert.equal(isMetro('node /x/node_modules/react-native-web/server.js'), false);
});

test('kindOf names the tool', () => {
  assert.equal(kindOf('node .../expo/bin/cli start'), 'expo');
  assert.equal(kindOf('node .../react-native/cli.js start'), 'react-native');
  assert.equal(kindOf('node .../metro/src/cli.js serve'), 'metro');
});

test('parseListen maps each pid to its listening ports, once each', () => {
  const m = parseListen(LSOF_LISTEN);
  assert.deepEqual(m.get(3013), [8199]);
  assert.deepEqual(m.get(4371), [5000, 7000]);
  assert.deepEqual(m.get(5000), [8081]);
});

test('parsePs reads pid, pgid, elapsed time and the full command', () => {
  const m = parsePs(PS);
  assert.deepEqual(m.get(3013), { pid: 3013, pgid: 2712, etime: '12:04', command: 'node ./node_modules/.bin/../expo/bin/cli start --web --port 8199 --clear' });
  assert.equal(m.get(3378).etime, '2-03:00:00');
});

test('parseCwd maps pid to its working folder', () => {
  assert.deepEqual([...parseCwd('p3013\nfcwd\nn/Users/me/app\np5000\nfcwd\nn/Users/me/other app\n')], [[3013, '/Users/me/app'], [5000, '/Users/me/other app']]);
});

test('uptime turns ps etime into a short label', () => {
  assert.equal(uptime('0:07'), '7s');
  assert.equal(uptime('12:04'), '12m');
  assert.equal(uptime('01:02:03'), '1h 2m');
  assert.equal(uptime('2-03:00:00'), '2d 3h');
});

test('projectOf: folder name, and the worktree name beside its repo', () => {
  assert.equal(projectOf('/Users/me/app'), 'app');
  assert.equal(projectOf('/Users/me/frn-worktrees/feature-585'), 'frn · feature-585');
  assert.equal(projectOf(null), '?');
});

test('groupTarget: the whole job (like ctrl+c) unless the group is led by a shell or by us', () => {
  const ps = parsePs(PS);
  assert.deepEqual(groupTarget(ps.get(3013), ps, 999), { pid: 3013, pgid: 2712, group: true });
  // a server started straight from an interactive shell shares no group with it; if it does, only the pid
  assert.deepEqual(groupTarget({ pid: 5000, pgid: 2709 }, ps, 999), { pid: 5000, pgid: 2709, group: false });
  assert.deepEqual(groupTarget({ pid: 5000, pgid: 999 }, ps, 999), { pid: 5000, pgid: 999, group: false });
  assert.deepEqual(groupTarget({ pid: 5000, pgid: 1 }, ps, 999), { pid: 5000, pgid: 1, group: false });
});

test('find lists only Metro servers that listen, sorted by port, with folder and uptime', async () => {
  const calls = [];
  const run = async (cmd, args) => {
    calls.push([cmd, ...args].join(' '));
    if (cmd === 'lsof' && args.includes('-iTCP')) return { code: 0, stdout: LSOF_LISTEN };
    if (cmd === 'ps') return { code: 0, stdout: PS };
    if (cmd === 'lsof') return { code: 0, stdout: 'p3013\nfcwd\nn/Users/me/frn-worktrees/feature-585\np5000\nfcwd\nn/Users/me/app\n' };
    throw new Error(`unexpected ${cmd}`);
  };
  const list = await find(run, { self: 999 });
  assert.deepEqual(list.map((s) => [s.port, s.pid, s.kind, s.project, s.uptime, s.group]), [
    [8081, 5000, 'react-native', 'app', '5s', false],
    [8199, 3013, 'expo', 'frn · feature-585', '12m', true],
  ]);
  assert.ok(calls.some((c) => c.startsWith('lsof -a -p 3013,5000 -d cwd') || c.startsWith('lsof -a -p 5000,3013 -d cwd')));
});

test('find with nothing listening returns an empty list without asking for folders', async () => {
  const calls = [];
  const run = async (cmd, args) => { calls.push(cmd); return { code: cmd === 'lsof' ? 1 : 0, stdout: cmd === 'ps' ? PS : '' }; };
  assert.deepEqual(await find(run, { self: 999 }), []);
  assert.equal(calls.filter((c) => c === 'lsof').length, 1);
});
