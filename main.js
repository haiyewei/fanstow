const getLinks = require('./src/getLinks.js');
const downloadFiles = require('./src/downloadFiles.js');
const processDownloads = require('./src/processDownloads.js');
const { startServer } = require('./src/server.js');

/**
 * 主控制函数，程序的总入口点。
 */
async function main() {
  const command = process.argv[2];
  const authorIdentifier = process.argv[3];

  if (command === 'get-links') {
    if (!authorIdentifier) {
      console.log('错误：请提供作者的 ID 或名称。用法: npm run get-links <author_id_or_name>');
      return;
    }
    await getLinks(authorIdentifier);
  } else if (command === 'download') {
    await downloadFiles();
    await processDownloads();
  } else if (command === 'server') {
    await startServer();
  } else {
    console.log('无效的命令。用法: npm run get-links <author_id_or_name> | download | server');
  }
}

// 调用 main 函数
main();