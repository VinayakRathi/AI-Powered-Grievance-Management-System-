const { execSync } = require('child_process');
const fs = require('fs');

console.log('Starting install scripts...');

try {
  console.log('Installing socket.io-client in frontend...');
  const out1 = execSync('npm install socket.io-client --no-audit --no-fund', { cwd: './frontend', encoding: 'utf8', stdio: 'pipe' });
  fs.writeFileSync('install_frontend_log.txt', out1 || 'Success with no stdout');
  console.log('Frontend install finished.');
} catch (err) {
  console.error('Frontend install failed:', err.message);
  fs.writeFileSync('install_frontend_err.txt', `${err.message}\n\n${err.stderr || ''}\n\n${err.stdout || ''}`);
}

try {
  console.log('Installing socket.io in backend...');
  const out2 = execSync('npm install socket.io --no-audit --no-fund', { cwd: './backend', encoding: 'utf8', stdio: 'pipe' });
  fs.writeFileSync('install_backend_log.txt', out2 || 'Success with no stdout');
  console.log('Backend install finished.');
} catch (err) {
  console.error('Backend install failed:', err.message);
  fs.writeFileSync('install_backend_err.txt', `${err.message}\n\n${err.stderr || ''}\n\n${err.stdout || ''}`);
}

console.log('All installs finished.');
