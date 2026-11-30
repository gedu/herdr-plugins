// Finds the Metro servers running on this machine (React Native, Expo, plain Metro), from any
// terminal: the processes listening on a TCP port whose command line is one of those tools.
import { basename, dirname } from 'node:path';

// `react-native` or `expo` as a path segment or word, then `start`; or Metro's own cli.
const TOOL = /(?:^|[\s/])(react-native|expo)(?:\/[^\s]*)?(?:\s|$).*\bstart\b|(?:^|[\s/])(metro)\/[^\s]*cli/;
const SHELL = /^-?(?:\S*\/)?(?:zsh|bash|fish|sh|dash|ksh|tcsh|nu)(?:\s|$)/;

export const isMetro = (command) => TOOL.test(command);

export function kindOf(command) {
  const m = TOOL.exec(command);
  return m ? (m[1] ?? m[2]) : null;
}

// `lsof -Fpn` output: `p<pid>` starts a process, `n<addr>:<port>` is one listening socket.
export function parseListen(text) {
  const ports = new Map();
  let pid = null;
  for (const line of String(text).split('\n')) {
    if (line[0] === 'p') pid = Number(line.slice(1));
    else if (line[0] === 'n' && pid) {
      const port = Number(line.slice(line.lastIndexOf(':') + 1));
      if (!Number.isInteger(port)) continue;
      const list = ports.get(pid) ?? [];
      if (!list.includes(port)) list.push(port);
      ports.set(pid, list.sort((a, b) => a - b));
    }
  }
  return ports;
}

// `ps -Ao pid=,pgid=,etime=,command=`
export function parsePs(text) {
  const procs = new Map();
  for (const line of String(text).split('\n')) {
    const m = /^\s*(\d+)\s+(\d+)\s+(\S+)\s+(.*)$/.exec(line);
    if (m) procs.set(Number(m[1]), { pid: Number(m[1]), pgid: Number(m[2]), etime: m[3], command: m[4].trim() });
  }
  return procs;
}

// `lsof -a -p <pids> -d cwd -Fn`
export function parseCwd(text) {
  const cwd = new Map();
  let pid = null;
  for (const line of String(text).split('\n')) {
    if (line[0] === 'p') pid = Number(line.slice(1));
    else if (line[0] === 'n' && pid) cwd.set(pid, line.slice(1));
  }
  return cwd;
}

// ps etime is `[[dd-]hh:]mm:ss`.
export function uptime(etime) {
  const m = /^(?:(\d+)-)?(?:(\d+):)?(\d+):(\d+)$/.exec(etime ?? '');
  if (!m) return '?';
  const [d, h, min, s] = [m[1], m[2], m[3], m[4]].map((x) => Number(x ?? 0));
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${min}m`;
  if (min) return `${min}m`;
  return `${s}s`;
}

// `app`, or `repo · worktree` for a folder inside `<repo>-worktrees/`.
export function projectOf(cwd) {
  if (!cwd) return '?';
  const parent = basename(dirname(cwd));
  return parent.endsWith('-worktrees') ? `${parent.slice(0, -'-worktrees'.length)} · ${basename(cwd)}` : basename(cwd);
}

// Stop the whole job, as ctrl+c in its terminal would (yarn or pnpm, Metro and its workers),
// unless the group is led by a shell or is our own: then only the server itself.
export function groupTarget({ pid, pgid }, procs, self) {
  const leader = procs.get(pgid);
  const group = pgid > 1 && pgid !== self && !!leader && !SHELL.test(leader.command);
  return { pid, pgid, group };
}

export async function find(run, { self = process.pid } = {}) {
  const [listen, ps] = await Promise.all([
    run('lsof', ['-nP', '-iTCP', '-sTCP:LISTEN', '-Fpn']),
    run('ps', ['-Ao', 'pid=,pgid=,etime=,command=']),
  ]);
  const ports = parseListen(listen.stdout);
  const procs = parsePs(ps.stdout);
  let servers = [...ports].map(([pid, list]) => ({ proc: procs.get(pid), list }))
    .filter(({ proc }) => proc && isMetro(proc.command));
  if (!servers.length) return [];
  const cwd = parseCwd((await run('lsof', ['-a', '-p', servers.map((s) => s.proc.pid).join(','), '-d', 'cwd', '-Fn'])).stdout);
  servers = servers.map(({ proc, list }) => ({
    port: list[0],
    ports: list,
    pid: proc.pid,
    kind: kindOf(proc.command),
    cwd: cwd.get(proc.pid) ?? null,
    project: projectOf(cwd.get(proc.pid)),
    uptime: uptime(proc.etime),
    command: proc.command,
    ...groupTarget(proc, procs, self),
  }));
  return servers.sort((a, b) => a.port - b.port || a.pid - b.pid);
}
