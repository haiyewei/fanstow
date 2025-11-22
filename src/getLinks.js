const getPageCount = require('./getPageCount.js');
const getPostsFromPage = require('./getPostsFromPage.js');
const fs = require('fs');
const http = require('http');
const puppeteer = require('puppeteer-core');

/**
 * 获取所有帖子的链接和基本信息。
 */
async function getLinks1(authorIdentifier) {
  // 读取并解析 authors.json
  const authors = JSON.parse(fs.readFileSync('./authors.json', 'utf-8'));
  const config = JSON.parse(fs.readFileSync('./config.json', 'utf-8'));
  // 查找作者
  let author = authors.find(a => a.id == authorIdentifier || a.name === authorIdentifier);

  if (!author) {
    console.log(`错误：未在 authors.json 中找到 ID 或名称为 "${authorIdentifier}" 的作者。`);
    return;
  }

  let browser;
  let page;
  let errorOccurred = false;
  try {
    // 确保 output 目录存在
    if (!fs.existsSync('./output')) {
      fs.mkdirSync('./output');
    }

    // 读取现有数据并报告计数
    let allPosts = [];
    if (fs.existsSync('./output/data.json')) {
      const existingData = fs.readFileSync('./output/data.json', 'utf-8');
      if (existingData) {
        try {
          allPosts = JSON.parse(existingData);
          const authorPostCount = allPosts.filter(p => p.author === author.name).length;
          console.log(`文件 "data.json" 中已存在 ${allPosts.length} 条帖子，其中 ${authorPostCount} 条属于作者 "${author.name}"。`);
        } catch (e) {
          console.log('解析 "data.json" 时出错，将视为空数组处理。', e);
          allPosts = [];
        }
      }
    }

    // 获取总页数
    console.log('正在获取总页数...');
    const totalPages = await getPageCount(author.name);
    console.log(`已成功获取总页数：${totalPages}`);

    if (totalPages > 0) {
      // 连接到浏览器
      console.log('正在连接到浏览器...');
      const browserWSEndpoint = await new Promise((resolve, reject) => {
        const options = {
          hostname: '127.0.0.1',
          port: 9222,
          path: '/json/version',
          method: 'GET',
        };
        const req = http.request(options, (res) => {
          let data = '';
          res.on('data', (chunk) => { data += chunk; });
          res.on('end', () => {
            try {
              const versionInfo = JSON.parse(data);
              if (versionInfo.webSocketDebuggerUrl) {
                resolve(versionInfo.webSocketDebuggerUrl);
              } else {
                reject(new Error('无法获取 webSocketDebuggerUrl'));
              }
            } catch (e) {
              reject(e);
            }
          });
        });
        req.on('error', (error) => {
          reject(new Error(`连接浏览器失败: ${error.message}。请确保 Chrome 浏览器正在以 --remote-debugging-port=9222 参数运行。`));
        });
        req.end();
      });
      
      browser = await puppeteer.connect({
        browserWSEndpoint,
        defaultViewport: null,
      });
      console.log('已成功连接到浏览器。');

      // 倒序抓取所有页面的帖子
      page = await browser.newPage();
      for (let i = totalPages; i >= 1; i--) {
        const pageUrl = `${config.baseUrl}/${author.name}?page=${i}`;
        console.log(`正在抓取第 ${i} 页，共 ${totalPages} 页... URL: ${pageUrl}`);
        const postsFromPage = await getPostsFromPage(page, pageUrl, author.name);
        
        // 合并新帖子
        allPosts.push(...postsFromPage);
        
        // 立即去重
        allPosts = Array.from(new Map(allPosts.map(post => [post.path, post])).values());

        // 临时保存未排序的数据
        fs.writeFileSync('./output/data.json', JSON.stringify(allPosts, null, 2));
        console.log(`已处理完第 ${i} 页，当前总帖子数：${allPosts.length}。数据已临时保存。`);
      }
      console.log(`所有页面抓取完毕，共处理 ${totalPages} 页。`);

    } else {
      console.log('总页数为0，无需执行抓取任务。');
    }

    // --- 最终处理：重新读取、排序并保存 ---
    console.log('开始最终处理：重新读取、排序并保存...');
    // 重新读取以确保数据最新
    const finalDataRaw = fs.readFileSync('./output/data.json', 'utf-8');
    let allPostsUnsorted = finalDataRaw ? JSON.parse(finalDataRaw) : [];

    // 最终排序（根据用户要求，按时间降序）
    console.log('正在对所有帖子进行最终排序...');
    allPostsUnsorted.sort((a, b) => new Date(a.time) - new Date(b.time));

    // 添加序号
    const finalData = allPostsUnsorted.map((post, index) => ({
        ...post,
        number: index + 1
    }));

    // 将最终结果写入 data.json
    console.log(`排序和编号完成，总共 ${finalData.length} 条帖子。正在将最终结果写入 \`data.json\`...`);
    fs.writeFileSync('./output/data.json', JSON.stringify(finalData, null, 2));
    console.log('`data.json` 文件已最终确认并成功保存。');

  } catch (error) {
    console.error('在执行过程中发生错误:', error.message);
    errorOccurred = true;
  } finally {
    // 3. 资源管理：断开浏览器连接并退出进程
    if (browser) {
      console.log('正在断开与浏览器的连接...');
      if (page) {
        await page.close();
      }
      await browser.disconnect();
      console.log('已成功断开连接。');
    }
    if (errorOccurred) {
      console.log('因发生错误，脚本终止。');
      process.exit(1);
    } else {
      console.log('链接抓取阶段成功执行完毕。');
    }
  }
}

async function getLinks2(authorIdentifier) {
  // Boilerplate: read configs, find author
  const authors = JSON.parse(fs.readFileSync('./authors.json', 'utf-8'));
  const config = JSON.parse(fs.readFileSync('./config.json', 'utf-8'));
  let author = authors.find(a => a.id == authorIdentifier || a.name === authorIdentifier);

  if (!author) {
    console.log(`错误：未在 authors.json 中找到 ID 或名称为 "${authorIdentifier}" 的作者。`);
    return;
  }

  let browser;
  let page;
  let errorOccurred = false;
  try {
    // Boilerplate: ensure output dir
    if (!fs.existsSync('./output')) {
      fs.mkdirSync('./output');
    }

    // Read existing data and initialize a set of processed paths
    let allPosts = [];
    if (fs.existsSync('./output/data.json')) {
        const existingData = fs.readFileSync('./output/data.json', 'utf-8');
        if (existingData) {
            try {
                allPosts = JSON.parse(existingData);
                const authorPostCount = allPosts.filter(p => p.author === author.name).length;
                console.log(`文件 "data.json" 中已存在 ${allPosts.length} 条帖子，其中 ${authorPostCount} 条属于作者 "${author.name}"。`);
            } catch (e) {
                console.log('解析 "data.json" 时出错，将视为空数组处理。', e);
                allPosts = [];
            }
        }
    }
    const processedPaths = new Set(allPosts.map(p => p.path));
    let nextPostNumber = 0;
    if (allPosts.length > 0) {
        nextPostNumber = Math.max(...allPosts.map(p => p.number || 0));
    }
    console.log(`起始帖子编号将从 ${nextPostNumber + 1} 开始。`);


    // Connect to browser
    console.log('正在连接到浏览器...');
    const browserWSEndpoint = await new Promise((resolve, reject) => {
        const options = {
          hostname: '127.0.0.1',
          port: 9222,
          path: '/json/version',
          method: 'GET',
        };
        const req = http.request(options, (res) => {
          let data = '';
          res.on('data', (chunk) => { data += chunk; });
          res.on('end', () => {
            try {
              const versionInfo = JSON.parse(data);
              if (versionInfo.webSocketDebuggerUrl) {
                resolve(versionInfo.webSocketDebuggerUrl);
              } else {
                reject(new Error('无法获取 webSocketDebuggerUrl'));
              }
            } catch (e) {
              reject(e);
            }
          });
        });
        req.on('error', (error) => {
          reject(new Error(`连接浏览器失败: ${error.message}。请确保 Chrome 浏览器正在以 --remote-debugging-port=9222 参数运行。`));
        });
        req.end();
      });
      
    browser = await puppeteer.connect({
        browserWSEndpoint,
        defaultViewport: null,
    });
    console.log('已成功连接到浏览器。');
    page = await browser.newPage();

    const mediaUrl = `${config.baseUrl}/${author.name}/media`;
    console.log(`正在导航到媒体页面: ${mediaUrl}`);
    await page.goto(mediaUrl, { waitUntil: 'networkidle2' });

    // Infinite scroll and incremental data extraction
    console.log('开始无限滚动并增量加载帖子...');
    while (true) {
        const postElements = await page.$$('div[id^="postId_"]');
        let newPostsInIteration = [];

        for (const el of postElements) {
            const postId = await el.evaluate(div => div.id.split('_')[1]);
            const fullPath = `${config.baseUrl}/${postId}/${author.name}`;

            if (processedPaths.has(fullPath)) {
                continue;
            }

            const linkElement = await el.$('a.b-post__date');
            if (!linkElement) {
                continue;
            }

            const time = await linkElement.evaluate(a => {
                const span = a.querySelector('span');
                if (!span) return a.textContent.trim();
                const dateText = span.textContent.trim();
                const titleText = span.getAttribute('title') || '';
                let year, month, day, hours = '00', minutes = '00';
                const timeMatch = titleText.match(/(\d{1,2}):(\d{2})$/);
                if (timeMatch) {
                    hours = timeMatch[1];
                    minutes = timeMatch[2];
                }
                const dateMatch = dateText.match(/(\d+)\s+(\d+)月,?\s*(\d{4})?/);
                if (dateMatch) {
                    day = dateMatch[1];
                    month = dateMatch[2];
                    year = dateMatch[3] || new Date().getFullYear();
                } else {
                    return titleText || dateText; 
                }
                if (year && month && day) {
                    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
                }
                return titleText || dateText;
            });

            if (!time) continue;

            const dateObj = new Date(time);
            if (isNaN(dateObj.getTime())) {
                console.log(`Skipping post with invalid time string: "${time}"`);
                continue;
            }

            const year = dateObj.getFullYear();
            const month = String(dateObj.getMonth() + 1).padStart(2, '0');
            const day = String(dateObj.getDate()).padStart(2, '0');
            const hours = String(dateObj.getHours()).padStart(2, '0');
            const minutes = String(dateObj.getMinutes()).padStart(2, '0');
            const formattedTime = `${year}-${month}-${day} ${hours}:${minutes}:00`;

            newPostsInIteration.push({
                path: fullPath,
                time: formattedTime,
                subscription: false,
                author: author.name,
                number: ++nextPostNumber,
            });
            processedPaths.add(fullPath);
        }

        if (newPostsInIteration.length > 0) {
            console.log(`在本轮滚动中新发现 ${newPostsInIteration.length} 个帖子。`);
            allPosts.push(...newPostsInIteration);
            allPosts.sort((a, b) => a.number - b.number);
            fs.writeFileSync('./output/data.json', JSON.stringify(allPosts, null, 2));
            console.log(`数据已临时保存。当前总帖子数：${allPosts.length}`);
        } else {
            console.log('本轮滚动未发现新帖子。');
        }

        const previousHeight = await page.evaluate('document.body.scrollHeight');
        await page.evaluate('window.scrollTo(0, document.body.scrollHeight)');
        
        try {
            await page.waitForFunction(`document.body.scrollHeight > ${previousHeight}`, { timeout: 10000 });
        } catch (e) {
            console.log('10秒内页面高度未增加，可能已到达底部。');
            await page.evaluate('window.scrollTo(0, document.body.scrollHeight)');
            await new Promise(resolve => setTimeout(resolve, 2000));
            const newHeight = await page.evaluate('document.body.scrollHeight');
            if (newHeight === previousHeight) {
                console.log('确认已到达页面底部，没有更多内容加载。');
                break;
            } else {
                console.log('最后一次尝试后加载了新内容，继续滚动。');
            }
        }
    }
    console.log('无限滚动完成。');

    console.log('正在对所有帖子进行最终排序...');
    allPosts.sort((a, b) => a.number - b.number);
    
    fs.writeFileSync('./output/data.json', JSON.stringify(allPosts, null, 2));
    console.log(`处理完成，总帖子数：${allPosts.length}。数据已保存到 output/data.json。`);

  } catch (error) {
    console.error('在执行 getLinks2 过程中发生错误:', error.message);
    errorOccurred = true;
  } finally {
    if (browser) {
      console.log('正在断开与浏览器的连接...');
      if (page) {
        await page.close();
      }
      await browser.disconnect();
      console.log('已成功断开连接。');
    }
    if (errorOccurred) {
      console.log('因发生错误，脚本终止。');
      process.exit(1);
    } else {
      console.log('链接抓取阶段 (getLinks2) 成功执行完毕。');
    }
  }
}


module.exports = { getLinks1, getLinks2 };
