const fs = require('fs');
const puppeteer = require('puppeteer-core');

(async () => {
  try {
    const config = JSON.parse(fs.readFileSync('config.json', 'utf8'));
    const executablePath = config.executablePath;

    if (!executablePath) {
      console.error('错误：executablePath 未在 config.json 中定义。');
      return;
    }

    const launchOptions = {
      headless: false,
      args: ['--remote-debugging-port=9222'],
      executablePath: executablePath,
      detached: false,
    };
    
    const browser = await puppeteer.launch(launchOptions);
    console.log('浏览器已启动，远程调试端口为 9222。');
  } catch (error) {
    console.error('启动浏览器时出错:', error);
  }
})();