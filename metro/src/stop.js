// Stops a server the way a person would: ctrl+c first, then SIGTERM, then SIGKILL, each given
// `grace` ms to work. With `group`, every signal goes to the whole job (its process group).
const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGKILL'];

function defaultAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Resolves to the signal that stopped it, or 'gone' when it had already exited.
export async function stop({ pid, pgid, group }, { kill = process.kill.bind(process), isAlive = defaultAlive, grace = 3000, tick = 100 } = {}) {
  const target = group ? -pgid : pid;
  for (const sig of SIGNALS) {
    try {
      kill(target, sig);
    } catch (e) {
      if (e.code === 'ESRCH') return 'gone';
      if (e.code === 'EPERM') throw new Error(`not allowed to stop pid ${pid}`);
      throw e;
    }
    for (let waited = 0; waited < grace; waited += tick) {
      if (!isAlive(pid)) return sig;
      await sleep(tick);
    }
    if (!isAlive(pid)) return sig;
  }
  throw new Error(`pid ${pid} is still running after SIGKILL`);
}
