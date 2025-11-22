const { getLinks1, getLinks2 } = require('./src/getLinks.js');
const downloadFiles = require('./src/downloadFiles.js');
const processDownloads = require('./src/processDownloads.js');
const { startServer } = require('./src/server.js');

/**
 * 主控制函数，程序的总入口点。
 */
async function main() {
  const command = process.argv[2];
  const subCommand = process.argv[3];
  const authorIdentifier = process.argv[4];

  if (command === 'get-links') {
    if (!subCommand || !authorIdentifier) {
      console.log('错误：命令格式不正确。');
      console.log('用法: node main.js get-links <1|2> <author_id_or_name>');
      return;
    }
    if (subCommand === '1') {
      await getLinks1(authorIdentifier);
    } else if (subCommand === '2') {
      await getLinks2(authorIdentifier);
    } else {
      console.log('错误：无效的子命令。请使用 "1" 或 "2"。');
      console.log('用法: node main.js get-links <1|2> <author_id_or_name>');
    }
  } else if (command === 'download') {
    await downloadFiles();
    await processDownloads();
  } else if (command === 'server') {
    await startServer();
  } else {
    console.log('无效的命令。');
    console.log('用法: node main.js get-links <1|2> <author_id_or_name> | download | server');
  }
}

// 调用 main 函数
main();
