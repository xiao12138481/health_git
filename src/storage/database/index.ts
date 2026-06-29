import "dotenv/config";

// 尝试使用 MySQL，如果失败则回退到内存数据库
let useMySQL = false;

try {
  // 检查是否配置了 MySQL
  if (process.env.MYSQL_HOST && process.env.MYSQL_DATABASE) {
    useMySQL = true;
  }
} catch (e) {
  useMySQL = false;
}

// 根据配置导出对应的数据库
if (useMySQL) {
  console.log("🔌 使用 MySQL 数据库");
  module.exports = require("./mysql");
} else {
  console.log("💾 使用内存数据库（未配置 MySQL）");
  module.exports = require("./in-memory-db-wrapper");
}

export {};