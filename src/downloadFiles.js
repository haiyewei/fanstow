const fs = require('fs');
const { processDownloads1 } = require('./processDownloads');
const { processDownloads2 } = require('./processDownloads');

/**
 * 下载文件的预留函数。
 */
async function downloadFiles() {
  console.log('开始筛选下载链接...');

  const dataPath = './output/data.json';
  const downloadPath = './output/download.json';

  // 检查 data.json 是否存在
  if (!fs.existsSync(dataPath)) {
    console.log('错误：`data.json` 文件不存在。请先运行 "npm run get-links" 生成该文件。');
    return;
  }

  try {
    // 读取 data.json 中的所有帖子
    const data = fs.readFileSync(dataPath, 'utf-8');
    const allPosts = JSON.parse(data);
    const sourcePosts = allPosts.filter(post => post.subscription === true);

    // 读取现有的 download.json
    let downloadList = [];
    if (fs.existsSync(downloadPath)) {
      downloadList = JSON.parse(fs.readFileSync(downloadPath, 'utf-8'));
    }

    // 找出 data.json 中新增的链接
    const existingPaths = new Set(downloadList.map(item => item.path));
    const newPosts = sourcePosts.filter(post => !existingPaths.has(post.path));

    // 如果有新链接，则添加到 download.json
    if (newPosts.length > 0) {
      console.log(`发现 ${newPosts.length} 个新链接，正在添加到 download.json...`);
      const maxDlNumber = downloadList.reduce((max, item) => Math.max(max, item.dlnumber || 0), 0);
      
      const newItems = newPosts.map((post, index) => ({
        ...post,
        dlnumber: maxDlNumber + 1 + index,
        dlstatus: false,
      }));

      downloadList.push(...newItems);
      // 可选：可以根据 number 或 time 对整个列表重新排序
      downloadList.sort((a, b) => a.number - b.number);
      
      fs.writeFileSync(downloadPath, JSON.stringify(downloadList, null, 2));
      console.log('download.json 已更新。');
    } else {
      console.log('没有发现新链接。');
    }

    // 从更新后的 download.json 调度任务
    const tasksForP1 = [];
    const tasksForP2 = [];

    for (const item of downloadList) {
      if (item.dlstatus) continue; // 只处理未下载的任务
      try {
        const url = new URL(item.path);
        const pathSegments = url.pathname.split('/').filter(Boolean);

        // 格式1: .../post/<id>
        if (pathSegments.length >= 2 && pathSegments[pathSegments.length - 2] === 'post' && /^\d+$/.test(pathSegments[pathSegments.length - 1])) {
          tasksForP1.push(item);
        // 格式2: .../<id>/<author>
        } else if (pathSegments.length >= 2 && /^\d+$/.test(pathSegments[pathSegments.length - 2])) {
          tasksForP2.push(item);
        }
      } catch (e) {
        console.error(`无效的 URL 格式: ${item.path}`);
      }
    }

    // 并行或串行执行下载任务
    await processDownloads1(tasksForP1);
    await processDownloads2(tasksForP2);
    
  } catch (error) {
    console.error('处理文件时发生错误:', error.message);
  }
}

module.exports = downloadFiles;