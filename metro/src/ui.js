// The popup's lines for a given state: `{ servers (null while loading), selected, confirm, notice }`.
// Colors follow the flow-map palette: blue ports, white selection, gray details.
const BLUE = '\x1b[38;2;122;167;255m';
const WHITE = '\x1b[1;38;2;242;244;249m';
const GRAY = '\x1b[38;2;138;147;168m';
const AMBER = '\x1b[38;2;240;163;94m';
const R = '\x1b[0m';

const cut = (s, w) => (s.length <= w ? s : `${s.slice(0, Math.max(0, w - 1))}…`);
const pad = (s, w) => cut(s, w).padEnd(w);

function row(s, on, width) {
  const tail = `${s.uptime.padStart(7)}  pid ${s.pid}`;
  const projectW = Math.max(8, width - 3 - 8 - 14 - tail.length - 2);
  const head = `${on ? ' ▸ ' : '   '}`;
  const port = pad(`:${s.port}`, 8);
  const kind = pad(s.kind ?? '?', 14);
  const project = pad(s.project ?? '?', projectW);
  const text = `${head}${port}${kind}${project}  ${tail}`;
  if (text.length > width) return cut(text, width);
  const style = on ? WHITE : '';
  return `${style}${head}${R}${BLUE}${port}${R}${style}${kind}${project}${R}${GRAY}  ${tail}${R}`.replace(/ +(\x1b\[0m)?$/, '$1');
}

export function screen({ servers, selected = 0, confirm = false, notice = '' }, { width = 70, height = 12 } = {}) {
  const count = servers === null ? '' : servers.length ? `${servers.length} running` : 'none running';
  const lines = [`${WHITE} Metro servers${R}${GRAY}${count ? ` · ${count}` : ''}${R}`, ''];
  if (servers === null) lines.push(`${GRAY} Looking for servers…${R}`);
  else if (!servers.length) lines.push(`${GRAY}${cut(' No React Native, Expo or Metro server is listening.', width)}${R}`);
  else for (const [i, s] of servers.entries()) lines.push(row(s, i === selected, width));

  const footer = confirm && servers?.[selected]
    ? `${AMBER}${cut(` Stop :${servers[selected].port} ${servers[selected].project}?`, width - 16)}${R}  ${WHITE}y${R}${GRAY} yes${R}  ${WHITE}n${R}${GRAY} no${R}`
    : `${GRAY} ${[['j/k', 'move'], ['x', 'stop'], ['r', 'refresh'], ['q', 'close']].map(([k, d]) => `${WHITE}${k}${R}${GRAY} ${d}`).join('   ')}${R}`;
  const body = lines.slice(0, Math.max(0, height - 2));
  while (body.length < height - 2) body.push('');
  return [...body, notice ? `${GRAY}${cut(` ${notice}`, width)}${R}` : '', footer].slice(0, height);
}
