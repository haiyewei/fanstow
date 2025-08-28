const puppeteer = require('puppeteer-core');
const http = require('http');
const fs = require('fs');

const getPageCount = (authorName) => {
  const config = JSON.parse(fs.readFileSync('./config.json', 'utf-8'));
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: 9222,
      path: '/json/version',
      method: 'GET',
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', async () => {
        let page;
        try {
          const versionInfo = JSON.parse(data);
          const browserWSEndpoint = versionInfo.webSocketDebuggerUrl;

          if (!browserWSEndpoint) {
            return reject(new Error('Could not find browser WebSocket endpoint.'));
          }

          const browser = await puppeteer.connect({
            browserWSEndpoint,
            defaultViewport: null,
          });

          page = await browser.newPage();
          const url = `${config.baseUrl}/${authorName}?page=1`;
          await page.goto(url, { waitUntil: 'networkidle2' });

          const xpath = '//*[@id="__next"]/div[1]/div[2]/div/div[2]/div[8]/div[11]/nav/ul/li[6]/button';
          await page.waitForSelector(`xpath/${xpath}`);
          const [targetElement] = await page.$$(`xpath/${xpath}`);

          if (targetElement) {
            const textContent = await targetElement.evaluate(el => el.textContent);
            const pageCount = parseInt(textContent, 10);

            if (isNaN(pageCount)) {
              return reject(new Error('Failed to parse page count from element content.'));
            }
            
            resolve(pageCount);
          } else {
            reject(new Error('Target element with the specified XPath was not found.'));
          }
        } catch (error) {
          reject(error);
        } finally {
          if (page) {
            try {
              await page.close();
            } catch (e) {
              // Ignore error if page is already closed
            }
          }
        }
      });
    });

    req.on('error', (error) => {
      reject(new Error(`Error fetching browser version info: ${error.message}. Please ensure Chrome is running with remote debugging enabled on port 9222.`));
    });

    req.end();
  });
};

module.exports = getPageCount;