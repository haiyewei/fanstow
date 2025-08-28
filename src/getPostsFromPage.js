const {
    log
} = require("./utils.js");
const fs = require('fs');

/**
 * 从给定页面URL抓取帖子数据，并带有重试机制。
 * @param {string} url - 要抓取数据的页面URL。
 * @param {import('puppeteer').Browser} browser - Puppeteer浏览器实例。
 * @returns {Promise<Array<{path: string, time: string, subscription: boolean, author: string}>>} - 包含帖子信息的对象数组。
 */
async function getPostsFromPage(page, pageUrl, authorName) {
    const config = JSON.parse(fs.readFileSync('./config.json', 'utf-8'));
    const maxRetries = 3; // 定义最大重试次数
    const retryDelay = 5000; // 定义重试间隔（毫秒）

    for (let i = 0; i < maxRetries; i++) {
        try {
            await page.goto(pageUrl, {
                waitUntil: 'networkidle0'
            });

            // 等待帖子列表容器加载完成
            const postListContainerXPath = '//*[@id="__next"]/div[1]/div[2]/div/div[2]/div[8]/div[1]';
            await page.waitForSelector(`xpath/${postListContainerXPath}`, {
                timeout: 10000
            });

            // 选取所有帖子的容器元素
            const postContainerXPath = "//*[@id='__next']/div[1]/div[2]/div/div[2]/div[8]/div";
            const containerElements = await page.$$(`xpath/${postContainerXPath}`);

            const posts = [];
            for (const container of containerElements) {
                // 在每个容器内查找链接和时间元素
                const [linkElement] = await container.$$(`xpath/.//a[contains(@class, 'PostBlock_time')]`);

                if (linkElement) {
                    const href = await linkElement.evaluate(el => el.getAttribute('href'));
                    const time = await linkElement.evaluate(el => el.getAttribute('aria-label'));

                    // 在每个容器内查找订阅状态元素
                    const [subscriptionElement] = await container.$$(`xpath/.//div[contains(., "訂閱頻道")]`);
                    const subscription = !!subscriptionElement;

                    if (href && time) {
                        posts.push({
                            path: `${config.baseUrl}${href}`,
                            time: time,
                            subscription: subscription,
                            author: authorName,
                        });
                    }
                }
            }

            return posts; // 成功抓取，立即返回结果
        } catch (error) {
            log(`在URL: ${pageUrl} 抓取数据时发生错误 (尝试 ${i + 1}/${maxRetries}): ${error}`, 'error');
            if (i < maxRetries - 1) {
                log(`将在 ${retryDelay / 1000} 秒后重试...`, 'info');
                await new Promise(resolve => setTimeout(resolve, retryDelay));
            } else {
                log(`所有 ${maxRetries} 次尝试均失败，无法从URL: ${pageUrl} 抓取数据。`, 'error');
            }
        }
    }

    return []; // 所有重试均失败，返回空数组
}

module.exports = getPostsFromPage;