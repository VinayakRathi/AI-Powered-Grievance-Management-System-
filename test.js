const fs = require('fs');
fs.writeFileSync('success.txt', 'Script ran successfully at ' + new Date().toISOString());
console.log('Success file written!');
