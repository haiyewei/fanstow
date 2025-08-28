/**
 * 记录日志到控制台，并根据日志类型添加颜色。
 * @param {string} message - 要记录的消息。
 * @param {'info' | 'error' | 'warning'} [type='info'] - 日志类型。
 */
function log(message, type = 'info') {
    const timestamp = new Date().toISOString();
    let coloredMessage;

    switch (type) {
        case 'error':
            coloredMessage = `\x1b[31m[${type.toUpperCase()}]\x1b[0m`; // Red
            break;
        case 'warning':
            coloredMessage = `\x1b[33m[${type.toUpperCase()}]\x1b[0m`; // Yellow
            break;
        case 'info':
        default:
            coloredMessage = `\x1b[32m[${type.toUpperCase()}]\x1b[0m`; // Green
            break;
    }

    console.log(`${timestamp} - ${coloredMessage}: ${message}`);
}

module.exports = {
    log
};