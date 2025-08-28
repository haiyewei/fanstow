const fs = require('fs');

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
    // 1. 读取旧状态
    const oldStatuses = new Map();
    if (fs.existsSync(downloadPath)) {
      const oldDownloadData = fs.readFileSync(downloadPath, 'utf-8');
      const oldDownloads = JSON.parse(oldDownloadData);
      for (const item of oldDownloads) {
        if (item.dlstatus === true) {
          oldStatuses.set(item.path, true);
        }
      }
    }
    
    // 读取并解析数据文件
    const data = fs.readFileSync(dataPath, 'utf-8');
    const posts = JSON.parse(data);

    // 筛选出需要下载的帖子
    const downloadList = posts.filter(post => post.subscription === true);

    // 根据 number 字段对列表进行升序排序
    downloadList.sort((a, b) => a.number - b.number);

    // 2. 合并新旧数据
    const finalList = downloadList.map((post, index) => ({
        path: post.path,
        subscription: post.subscription,
        author: post.author, // 显式传递作者信息
        time: post.time,
        number: post.number,
        dlnumber: index + 1,
        dlstatus: oldStatuses.get(post.path) || false // 继承旧状态
    }));

    // 将最终结果写入 download.json
    fs.writeFileSync(downloadPath, JSON.stringify(finalList, null, 2));

    console.log(`筛选完成，需要下载的链接已保存到 \`download.json\`。共 ${finalList.length} 个文件。`);
  } catch (error) {
    console.error('处理文件时发生错误:', error.message);
  }
}

module.exports = downloadFiles;