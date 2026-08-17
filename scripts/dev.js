const { spawn } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const reactScripts = require.resolve('react-scripts/bin/react-scripts');
const children = [];
let stopping = false;

function start(label, command, args, extraEnv = {}) {
  const child = spawn(command, args, {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv }
  });
  children.push(child);
  child.on('error', error => {
    console.error(`[${label}] Could not start:`, error.message);
    shutdown(1);
  });
  child.on('exit', code => {
    if (!stopping && code !== 0) {
      console.error(`[${label}] stopped unexpectedly.`);
      shutdown(code || 1);
    }
  });
}

function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  children.forEach(child => {
    if (!child.killed) child.kill();
  });
  setTimeout(() => process.exit(code), 100);
}

console.log('Starting Harmony frontend and local API...');
start('api', process.execPath, [path.join(root, 'server', 'server.js')]);
// CRA 5 can produce `allowedHosts: [undefined]` when a local API proxy is used
// without a detectable LAN address. This setting is limited to the local dev server.
start('frontend', process.execPath, [reactScripts, 'start'], { DANGEROUSLY_DISABLE_HOST_CHECK: 'true' });

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
