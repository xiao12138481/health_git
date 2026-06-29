const fs = require('fs');

const data = JSON.parse(fs.readFileSync('database.json', 'utf8'));
console.log('=== Users Data ===\n');
console.log(JSON.stringify(data.users, null, 2));
