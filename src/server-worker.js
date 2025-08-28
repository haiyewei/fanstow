const fs = require('fs');
const puppeteer = require('puppeteer-core');

(async () => {
  try {
    const config = JSON.parse(fs.readFileSync('config.json', 'utf8'));
    const executablePath = config.executablePath;

    if (!executablePath) {
      console.error('Error: executablePath is not defined in config.json.');
      return;
    }

    const launchOptions = {
      headless: false,
      args: ['--remote-debugging-port=9222'],
      executablePath: executablePath,
      detached: false,
    };
    
    const browser = await puppeteer.launch(launchOptions);
    console.log('Browser started with remote debugging on port 9222.');
  } catch (error) {
    console.error('Error starting browser:', error);
  }
})();