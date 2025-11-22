const fs = require('fs');
const { spawn } = require('child_process');

try {
  const config = JSON.parse(fs.readFileSync('config.json', 'utf8'));
  const { executablePath, userDataDir, profileDirectory } = config;

  if (!executablePath) {
    throw new Error('错误：executablePath 未在 config.json 中定义。');
  }

  const args = [
    '--remote-debugging-port=9222',
    `--user-data-dir=${userDataDir}`,
    `--profile-directory=${profileDirectory}`,
  ];

  const browserProcess = spawn(executablePath, args, {
    detached: true,
    stdio: 'ignore',
  });

  browserProcess.unref();

  console.log('浏览器已作为独立进程启动，远程调试端口为 9222。');
} catch (error) {
  console.error('启动浏览器时出错:', error.message);
  process.exit(1);
}