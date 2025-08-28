const fs = require('fs');
const puppeteer = require('puppeteer-core');
const { exec } = require('child_process');

async function processDownloads() {
  const downloadList = JSON.parse(fs.readFileSync('output/download.json', 'utf-8'));
  let browser;
  let m3u8Url = null;

  try {
    browser = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222' });

    const tasksToProcess = downloadList.filter(post => !post.dlstatus);
    console.log(`Tasks to process: ${tasksToProcess.length}`);

    for (const post of tasksToProcess) {
      m3u8Url = null;
      const page = await browser.newPage();
      await page.setRequestInterception(true);

      const requestHandler = (request) => {
        if (request.url().endsWith('master.m3u8')) {
          m3u8Url = request.url();
          console.log(`Found m3u8 link: ${m3u8Url}`);
        }
        request.continue();
      };

      page.on('request', requestHandler);

      try {
        console.log(`Processing post dlnumber: ${post.dlnumber}, path: ${post.path}`);
        await page.goto(post.path, { waitUntil: 'networkidle2' });
        await new Promise(resolve => setTimeout(resolve, 5000));
        console.log(`Captured m3u8 URL for post ${post.dlnumber}: ${m3u8Url}`);

        const titleXpath = '//*[@id="__next"]/div[1]/div[2]/div/div/div[1]/div/div/div[2]/div[1]/h1';
        await page.waitForSelector(`xpath/${titleXpath}`);
        const [titleElement] = await page.$$(`xpath/${titleXpath}`);
        const title = await page.evaluate(el => el.textContent, titleElement);
        console.log('Title:', title);

        const introXpath = '//*[@id="__next"]/div[1]/div[2]/div/div/div[1]/div/div/div[2]/div[1]/div[2]';
        await page.waitForSelector(`xpath/${introXpath}`);
        const [introElement] = await page.$$(`xpath/${introXpath}`);
        const description = await page.evaluate(el => el.textContent, introElement);
        console.log('Introduction:', description);

        if (m3u8Url) {
          let saveName = `${post.author}-${title}-${description}`.replace(/[\/\\?%*:|"<>]/g, '-');
          saveName = saveName.substring(0, 150);
          const command = `.\\N_m3u8DL-RE.exe "${m3u8Url}" -H "Referer: https://fansone.co/" -H "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36" --save-name "${saveName}" --save-dir ".\\Downloads" --del-after-done true`;

          console.log(`Executing command: ${command}`);

          await new Promise((resolve, reject) => {
            exec(command, (error, stdout, stderr) => {
              if (error) {
                console.error(`下载失败: ${stderr}`);
                reject(error);
                return;
              }
              console.log(`下载成功: ${stdout}`);
              const index = downloadList.findIndex(item => item.dlnumber === post.dlnumber);
              if (index !== -1) {
                downloadList[index].dlstatus = true;
                fs.writeFileSync('output/download.json', JSON.stringify(downloadList, null, 2));
              }
              console.log('下载完成');
              resolve();
            });
          });
        }
      } finally {
        page.off('request', requestHandler);
        await page.close();
      }
    }
  } catch (error) {
    console.error('An error occurred during processing:', error);
  } finally {
    if (browser) {
      await browser.disconnect();
    }
  }
}

module.exports = processDownloads;