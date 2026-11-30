import { test } from 'node:test';
import assert from 'node:assert/strict';
import { screen } from '../src/ui.js';

const plain = (lines) => lines.map((l) => l.replace(/\x1b\[[0-9;]*m/g, ''));
const servers = [
  { port: 8081, pid: 5000, kind: 'react-native', project: 'app', uptime: '3h 2m' },
  { port: 8199, pid: 3013, kind: 'expo', project: 'frn · feature-585', uptime: '12m' },
];

test('lists each server with port, tool, project and uptime; marks the selected one', () => {
  const lines = plain(screen({ servers, selected: 1 }, { width: 70, height: 10 }));
  assert.match(lines[0], /Metro servers · 2 running/);
  assert.match(lines[2], /^ {3}:8081 +react-native +app +3h 2m +pid 5000$/);
  assert.match(lines[3], /^ ▸ :8199 +expo +frn · feature-585 +12m +pid 3013$/);
  assert.match(lines.at(-1), /j\/k move +x stop +r refresh +q close/);
  assert.equal(lines.length, 10);
});

test('asks before stopping, names what it will stop', () => {
  const lines = plain(screen({ servers, selected: 0, confirm: true }, { width: 70, height: 8 }));
  assert.match(lines.at(-1), /Stop :8081 app\? +y yes +n no/);
});

test('says when nothing is running, and shows the last notice', () => {
  const lines = plain(screen({ servers: [], selected: 0, notice: 'Stopped :8081 (ctrl+c)' }, { width: 60, height: 8 }));
  assert.match(lines[0], /Metro servers · none running/);
  assert.match(lines[2], /No React Native, Expo or Metro server is listening/);
  assert.match(lines.at(-2), /Stopped :8081 \(ctrl\+c\)/);
});

test('loading, and long projects cut to the width', () => {
  assert.match(plain(screen({ servers: null, selected: 0 }, { width: 40, height: 6 }))[2], /Looking for servers/);
  const long = [{ port: 8081, pid: 1, kind: 'expo', project: 'x'.repeat(200), uptime: '1m' }];
  for (const l of plain(screen({ servers: long, selected: 0 }, { width: 50, height: 6 }))) assert.ok(l.length <= 50, l);
});
