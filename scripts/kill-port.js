// Windows Port Killer Utility
// Usage: node scripts/kill-port.js [port]

const { exec } = require('child_process');
const port = process.argv[2] || 5000;

console.log(`🔍 Checking for processes using port ${port}...`);

exec(`netstat -ano | findstr :${port}`, (error, stdout, stderr) => {
  if (error) {
    console.log('✅ No processes found using port', port);
    return;
  }

  const lines = stdout.trim().split('\n');
  const pids = new Set();

  lines.forEach(line => {
    const match = line.match(/\s+(\d+)\s*$/);
    if (match) {
      pids.add(match[1]);
    }
  });

  if (pids.size === 0) {
    console.log('✅ No processes found using port', port);
    return;
  }

  console.log(`🔧 Found ${pids.size} process(es) using port ${port}:`);
  pids.forEach(pid => console.log(`   PID: ${pid}`));

  // Kill each process
  pids.forEach(pid => {
    exec(`taskkill /PID ${pid} /F`, (killError, killStdout, killStderr) => {
      if (killError) {
        console.error(`❌ Failed to kill PID ${pid}:`, killError.message);
      } else {
        console.log(`✅ Successfully killed PID ${pid}`);
      }
    });
  });

  setTimeout(() => {
    console.log('\n🎯 Port clearing complete! You can now start your server.');
  }, 2000);
});
