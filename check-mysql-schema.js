const mysql = require('mysql2/promise');
require('dotenv').config();

async function main() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.MYSQL_HOST || 'localhost',
      port: parseInt(process.env.MYSQL_PORT || '3306', 10),
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'iot_health',
    });

    console.log('=== MySQL 表结构 ===\n');

    const [tables] = await connection.execute('SHOW TABLES');
    
    for (const tableObj of tables) {
      const tableName = Object.values(tableObj)[0];
      console.log(`\n📊 ${tableName}:`);
      
      const [columns] = await connection.execute(`DESCRIBE ${tableName}`);
      console.log('  列:');
      columns.forEach(col => {
        console.log(`    - ${col.Field}: ${col.Type}`);
      });
    }

    await connection.end();
  } catch (error) {
    console.error('Error:', error);
  }
}

main();
