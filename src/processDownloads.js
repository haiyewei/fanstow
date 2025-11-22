const fs = require('fs');
const puppeteer = require('puppeteer-core');
const { exec } = require('child_process');

async function processDownloads1(tasksToProcess) {
  if (!tasksToProcess || tasksToProcess.length === 0) {
    return;
  }
  let browser;
  let m3u8Url = null;

  try {
    browser = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222' });

    console.log(`待处理任务 (processDownloads1): ${tasksToProcess.length}`);

    for (const post of tasksToProcess) {
      m3u8Url = null;
      const page = await browser.newPage();
      await page.setRequestInterception(true);

      let m3u8UrlFound = false;
      const requestHandler = (request) => {
        if (request.url().includes('master')) {
          m3u8Url = request.url();
          m3u8UrlFound = true; // 设置标志
          console.log(`发现 m3u8 链接: ${m3u8Url}`);
        }
        request.continue();
      };

      page.on('request', requestHandler);

      try {
        console.log('\x1b[32m%s\x1b[0m', `正在处理帖子 dlnumber: ${post.dlnumber}, 路径: ${post.path}`);
        await page.goto(post.path, { waitUntil: 'networkidle2' });

        // 首先提取标题和简介
        let title = null;
        try {
          const titleXpath = '//*[@id="__next"]/div[1]/div[2]/div/div/div[1]/div/div/div[2]/div[1]/h1';
          await page.waitForSelector(`xpath/${titleXpath}`, { timeout: 5000 });
          const [titleElement] = await page.$$(`xpath/${titleXpath}`);
          if (titleElement) {
            title = await page.evaluate(el => el.textContent, titleElement);
            console.log('标题:', title);
          }
        } catch (error) {
          console.log('未找到标题元素。');
        }

        let introduction = null;
        try {
          const introXpath = '//*[@id="__next"]/div[1]/div[2]/div/div/div[1]/div/div/div[2]/div[1]/div[2]';
          await page.waitForSelector(`xpath/${introXpath}`, { timeout: 5000 });
          const [introElement] = await page.$$(`xpath/${introXpath}`);
          if (introElement) {
            introduction = await page.evaluate(el => el.textContent, introElement);
            console.log('简介:', introduction);
          }
        } catch (error) {
          console.log('未找到简介元素。');
        }

        // 然后捕获 m3u8 链接
        // 等待 m3u8 链接，最多等待 8 秒
        await new Promise(resolve => {
          const checkInterval = setInterval(() => {
            if (m3u8UrlFound) {
              clearInterval(checkInterval);
              resolve();
            }
          }, 100); // 每 100 毫秒检查一次

          setTimeout(() => {
            clearInterval(checkInterval);
            resolve(); // 超时后也继续
          }, 8000);
        });

        if (!m3u8Url) {
          console.log('未直接捕获到 m3u8 链接，尝试页面交互...');
          // 滚动页面
          try {
            console.log('正在滚动到页面底部...');
            await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
            console.log('页面已滚动到底部。');
          } catch (error) {
            console.error('滚动页面时出错:', error.message);
          }

          // 点击播放按钮
          try {
            const buttonXpath = '//*[@id="vjs_video_3"]/button';
            console.log('正在等待播放按钮出现...');
            await page.waitForSelector(`xpath/${buttonXpath}`, { timeout: 10000 });
            const [button] = await page.$$(`xpath/${buttonXpath}`);
            if (button) {
              console.log('找到播放按钮，正在点击...');
              await button.click();
              console.log('播放按钮已点击。');
            } else {
              console.log('未找到播放按钮。');
            }
          } catch (error) {
            console.error('点击播放按钮时出错:', error.message);
          }
           // 等待 m3u8 链接，最多等待 8 秒
          await new Promise(resolve => {
            const checkInterval = setInterval(() => {
              if (m3u8UrlFound) {
                clearInterval(checkInterval);
                resolve();
              }
            }, 100); // 每 100 毫秒检查一次

            setTimeout(() => {
              clearInterval(checkInterval);
              resolve(); // 超时后也继续
            }, 8000);
          });
        }
        console.log(`已捕获帖子 ${post.dlnumber} 的 m3u8 URL: ${m3u8Url}`);

        if (m3u8Url) {
          let saveName = '';
          if (title && introduction) {
            saveName = `${title}-${introduction}`;
          } else if (title) {
            saveName = title;
          } else if (introduction) {
            saveName = introduction;
          } else {
            saveName = post.path.split('/').pop();
          }

          // Clean the filename by removing invalid characters and limiting its length.
          // All characters except letters, numbers, Chinese characters, hyphens, and underscores are replaced with an underscore.
          saveName = saveName.replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]/g, '_').replace(/_+/g, '_').substring(0, 150);
          const command = `.\\N_m3u8DL-RE.exe "${m3u8Url}" -H "Referer: https://fansone.co/" -H "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36" --save-name "${saveName}" --save-dir ".\\Downloads" --del-after-done true --auto-select`;
          const finalCommand = `chcp 65001 && ${command}`;

          console.log(`正在执行命令: ${finalCommand}`);

          await new Promise((resolve, reject) => {
            exec(finalCommand, (error, stdout, stderr) => {
              if (error) {
                console.error(`下载失败: ${stderr}`);
                reject(error);
                return;
              }
              console.log(`下载成功: ${stdout}`);
              updateDownloadStatus(post.dlnumber);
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
    console.error('处理过程中发生错误:', error);
  } finally {
    if (browser) {
      await browser.disconnect();
    }
  }
}

async function processDownloads2(tasksToProcess) {
  if (!tasksToProcess || tasksToProcess.length === 0) {
    return;
  }
  let browser;

  try {
    browser = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222' });

    console.log(`待处理任务 (processDownloads2): ${tasksToProcess.length}`);

    for (const post of tasksToProcess) {
      const urlParts = post.path.split('/');
      const postId = urlParts[urlParts.length - 2];
      const page = await browser.newPage();

      try {
        console.log('\x1b[32m%s\x1b[0m', `正在处理帖子 dlnumber: ${post.dlnumber}, 路径: ${post.path}`);

        const responsePromise = page.waitForResponse(response => 
          response.url().includes(`/api2/v2/posts/${postId}`)
        );
        
        await page.goto(post.path, { waitUntil: 'networkidle2' });

        let apiResponse = null;
        try {
          const apiResponseObject = await responsePromise;
          apiResponse = await apiResponseObject.json();
          console.log(`成功拦截到帖子 ${postId} 的 API 响应。`);
        } catch (e) {
          console.error(`等待或解析 API 响应时出错 for post ${postId}:`, e.message);
        }

        if (apiResponse && apiResponse.media) {
          const postedAt = new Date(apiResponse.postedAt).toISOString().split('T')[0];

          for (const media of apiResponse.media) {
            if (media.files && media.files.full && media.files.full.url) {
              const downloadUrl = media.files.full.url;
              const fileExt = new URL(downloadUrl).pathname.split('.').pop();
              const baseFilename = `${post.author}-${postedAt}`;

              // 下载主文件
              const mainFilename = `${baseFilename}.${fileExt}`;
              await downloadWithAria2(downloadUrl, mainFilename, post.path);

              // 如果是视频类型的帖子，还要下载封面
              if (media.type === 'video' && media.files.preview && media.files.preview.url) {
                const coverUrl = media.files.preview.url;
                const coverExt = new URL(coverUrl).pathname.split('.').pop();
                const coverFilename = `${baseFilename}-cover.${coverExt}`;
                await downloadWithAria2(coverUrl, coverFilename, post.path);
              }
            }
          }

          // 更新状态
          updateDownloadStatus(post.dlnumber);
          console.log(`帖子 ${post.dlnumber} 的所有媒体均已处理。`);

        } else {
          console.log(`未能获取帖子 ${post.dlnumber} 的 API 响应。`);
        }
      } finally {
        await page.close();
      }
    }
  } catch (error) {
    console.error('处理过程中发生错误 (processDownloads2):', error);
  } finally {
    if (browser) {
      await browser.disconnect();
    }
  }
}

async function downloadWithAria2(url, filename, refererPath) {
  const config = JSON.parse(fs.readFileSync('config.json', 'utf8'));
  const proxy = config.proxy || '';
  
  const referer = new URL(refererPath).origin;
  let command = `aria2c.exe "${url}" --out "${filename}" --dir ".\\Downloads" --header "Referer: ${referer}/"`;

  if (proxy) {
    command += ` --all-proxy="${proxy}"`;
  }

  const finalCommand = `chcp 65001 && ${command}`;

  console.log(`正在执行命令: ${finalCommand}`);
  return new Promise((resolve, reject) => {
    exec(finalCommand, (error, stdout, stderr) => {
      if (error) {
        console.error(`下载失败 (${filename}): ${stderr}`);
        reject(error);
        return;
      }
      console.log(`下载成功 (${filename}): ${stdout}`);
      resolve();
    });
  });
}

function updateDownloadStatus(dlnumber) {
  const downloadListPath = 'output/download.json';
  try {
    const downloadList = JSON.parse(fs.readFileSync(downloadListPath, 'utf-8'));
    const index = downloadList.findIndex(item => item.dlnumber === dlnumber);
    if (index !== -1) {
      downloadList[index].dlstatus = true;
      fs.writeFileSync(downloadListPath, JSON.stringify(downloadList, null, 2));
      console.log(`帖子 ${dlnumber} 状态已更新。`);
    }
  } catch (error) {
    console.error(`更新 download.json 时出错 (dlnumber: ${dlnumber}):`, error);
  }
}

module.exports = {
  processDownloads1,
  processDownloads2,
};