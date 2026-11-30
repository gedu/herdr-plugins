// The popup process: lists the running Metro servers and stops the selected one.
// Keys: j/k or arrows move, x stops (asks first, y confirms), r refreshes, q or esc closes.
// The list refreshes every 2 seconds, so a server stopped from its own terminal goes away too.
import { execFile } from 'node:child_process';
import { find } from './servers.js';
import { stop } from './stop.js';
import { screen } from './ui.js';

const REFRESH_MS = 2000;
const SIGNAL_NAME = { SIGINT: 'ctrl+c', SIGTERM: 'SIGTERM', SIGKILL: 'SIGKILL', gone: 'already gone' };

const run = (cmd, args) => new Promise((resolve) => {
  execFile(cmd, args, { timeout: 10_000, maxBuffer: 8 * 1024 * 1024, encoding: 'utf8' }, (error, stdout) => resolve({ code: error ? 1 : 0, stdout: String(stdout ?? '') }));
});

const out = process.stdout;
const state = { servers: null, selected: 0, confirm: false, notice: '' };
let busy = false;

function draw() {
  const lines = screen(state, { width: out.columns || 70, height: out.rows || 12 });
  out.write(`\x1b[H${lines.map((l) => `${l}\x1b[K`).join('\r\n')}\x1b[J`);
}

async function refresh() {
  const pid = state.servers?.[state.selected]?.pid;
  try {
    state.servers = await find(run);
  } catch (e) {
    state.servers = state.servers ?? [];
    state.notice = `Could not list servers: ${e.message}`;
  }
  const at = state.servers.findIndex((s) => s.pid === pid);
  state.selected = Math.max(0, Math.min(at >= 0 ? at : state.selected, state.servers.length - 1));
  if (!state.servers.length) state.confirm = false;
  draw();
}

async function stopSelected() {
  const s = state.servers?.[state.selected];
  state.confirm = false;
  if (!s) return draw();
  busy = true;
  state.notice = `Stopping :${s.port} ${s.project}…`;
  draw();
  try {
    state.notice = `Stopped :${s.port} ${s.project} (${SIGNAL_NAME[await stop(s)]})`;
  } catch (e) {
    state.notice = `Could not stop :${s.port}: ${e.message}`;
  }
  busy = false;
  await refresh();
}

function quit() {
  out.write('\x1b[?25h\x1b[?1049l');
  process.exit(0);
}

out.write('\x1b[?1049h\x1b[?25l');
draw();
if (process.stdin.isTTY) process.stdin.setRawMode(true);
process.stdin.setEncoding('utf8');
process.stdin.on('data', (key) => {
  if (key === 'q' || key === '\x03') quit();
  if (busy) return;
  if (state.confirm) {
    if (key === 'y' || key === '\r') return stopSelected();
    state.confirm = false;
    return draw();
  }
  const n = state.servers?.length ?? 0;
  if (key === 'j' || key === '\x1b[B') state.selected = Math.min(n - 1, state.selected + 1);
  else if (key === 'k' || key === '\x1b[A') state.selected = Math.max(0, state.selected - 1);
  else if (key === 'x' && n) state.confirm = true;
  else if (key === 'r') { state.notice = ''; return refresh(); }
  else if (key === '\x1b') quit();
  draw();
});
out.on('resize', draw);

await refresh();
setInterval(() => { if (!busy) refresh(); }, REFRESH_MS);
