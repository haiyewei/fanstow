const { spawn } = require('child_process');

/**
 * Starts the server worker as a detached background process.
 */
const startServer = () => {
  const child = spawn('node', ['src/server-worker.js'], {
    detached: true,
    stdio: 'ignore'
  });

  child.unref();

  console.log('Browser process started in the background.');
};

module.exports = {
  startServer
};