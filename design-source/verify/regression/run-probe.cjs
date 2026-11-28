// (the regression's runner, 2026-11-26) One probe as its own process group, so a probe that runs past its limit is stopped together with
// everything it started. Until today the runner used execSync's `timeout`: it gave the runner back control but left the probe — and the
// Chrome it drove — running against the NEXT probe's server on the same port (proved with a scratch probe that outlived its limit).
// Resolves with the exit code, the signal's name, 'timeout' or 'spawn-error'.
const fs = require('fs'), { spawn } = require('child_process')

function runProbe(file, args, { env, cwd, limitMs, logPath }) {
  return new Promise((resolve) => {
    const fd = fs.openSync(logPath, 'w')
    let child
    try { child = spawn(process.execPath, [file, ...args], { env, cwd, detached: true, stdio: ['ignore', fd, fd] }) } catch { fs.closeSync(fd); resolve('spawn-error'); return }
    fs.closeSync(fd)
    let timedOut = false
    const stopAll = () => { try { process.kill(-child.pid, 'SIGKILL') } catch { /* the group is already gone */ } }
    const timer = setTimeout(() => { timedOut = true; stopAll() }, limitMs)
    child.on('error', () => { clearTimeout(timer); resolve('spawn-error') })
    child.on('exit', (code, signal) => { clearTimeout(timer); stopAll(); resolve(timedOut ? 'timeout' : code ?? signal ?? 0) })   // stopAll: whatever the probe left behind goes with it
  })
}

// Keep the Mac awake while a runner works (2026-11-26: in round 13 the lid closed at 09:11 and four probes, one per worker, paused ~1.5 h).
// caffeinate stops idle sleep, and system sleep on mains power; a closed lid on battery still sleeps — keep it open or plugged in.
function stayAwake() {
  if (process.platform !== 'darwin') return
  try { spawn('caffeinate', ['-ims', '-w', String(process.pid)], { stdio: 'ignore', detached: true }).unref() } catch { /* not fatal */ }
}

module.exports = { runProbe, stayAwake }
