import "dotenv/config";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

// 数据库连接配置
const dbConfig = {
  host: process.env.MYSQL_HOST || "localhost",
  port: parseInt(process.env.MYSQL_PORT || "3306"),
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "",
  database: process.env.MYSQL_DATABASE || "iot_health",
};

// 创建连接池
const poolConnection = mysql.createPool(dbConfig);

// 创建 drizzle 实例
export const db = drizzle(poolConnection, { schema, mode: "default" });

export { poolConnection };