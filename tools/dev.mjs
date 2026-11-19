// `npm run dev`: chạy api và web cùng lúc (06-tasks M0), không cần thư viện ngoài.
// Ctrl+C hoặc một tiến trình thoát → dừng tiến trình còn lại.
import { spawn } from 'node:child_process';
import process from 'node:process';

const procs = ['dev:api', 'dev:web'].map((script) =>
  spawn('npm', ['run', script], { stdio: 'inherit', shell: process.platform === 'win32' }),
);

let stopping = false;
function stopAll(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const p of procs) if (p.exitCode === null) p.kill();
  process.exitCode = code;
}

for (const p of procs) p.on('exit', (code) => stopAll(code ?? 0));
process.on('SIGINT', () => stopAll(0));
process.on('SIGTERM', () => stopAll(0));
