// 数据库管理器 - 用于切换 JSON 和 MySQL 数据库
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_CONFIG_PATH = path.join(__dirname, '../../data/db-config.json');
const JSON_DB_PATH = path.join(__dirname, '../../database.json');

let currentDbType = 'json';
let isInitialized = false;

/*确保数据库配置目录存在*/
function ensureDataDir() {
  const dataDir = path.dirname(DB_CONFIG_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

/*检查环境变量里是否已完整配置 MySQL*/
function isMySqlActuallyConfigured() {
  try {
    const host = process.env.MYSQL_HOST;
    const user = process.env.MYSQL_USER;
    const database = process.env.MYSQL_DATABASE;
    return !!(host && user && database);
  } catch {
    return false;
  }
}

/*读取数据库配置，并在不安全时强制回退到 JSON*/
export function loadDbConfig() {
  ensureDataDir();
  
  /*默认配置始终以 JSON 为安全兜底*/
  const defaultConfig = {
    database_type: 'json',
    migrated: false
  };

  try {
    if (fs.existsSync(DB_CONFIG_PATH)) {
      const config = JSON.parse(fs.readFileSync(DB_CONFIG_PATH, 'utf8'));
      
      /*只有 MySQL 配置完整时才允许继续使用 MySQL*/
      if (config.database_type === 'mysql' && !isMySqlActuallyConfigured()) {
        console.warn('⚠️ MySQL 未正确配置，自动切换回 JSON 数据库');
        config.database_type = 'json';
        saveDbConfig(config);
      }
      
      currentDbType = config.database_type || 'json';
      return config;
    }
  } catch (error) {
    console.error('Error loading database config:', error);
  }
  
  /*首次启动时写入默认配置文件*/
  saveDbConfig(defaultConfig);
  currentDbType = 'json';
  return defaultConfig;
}

/*保存数据库配置并同步当前数据库类型*/
export function saveDbConfig(config) {
  ensureDataDir();
  currentDbType = config.database_type;
  fs.writeFileSync(DB_CONFIG_PATH, JSON.stringify(config, null, 2));
}

/*返回当前数据库类型，并再次做安全校验*/
export function getCurrentDbType() {
  if (!isInitialized) {
    loadDbConfig();
    isInitialized = true;
  }
  
  /*双重检查，避免错误地返回未配置完成的 MySQL*/
  if (currentDbType === 'mysql' && !isMySqlActuallyConfigured()) {
    console.warn('⚠️ MySQL 未正确配置，强制使用 JSON 数据库');
    return 'json';
  }
  
  return currentDbType;
}

/*切换当前数据库类型并持久化配置*/
export async function switchDatabase(newType) {
  if (newType !== 'json' && newType !== 'mysql') {
    throw new Error('Invalid database type. Must be "json" or "mysql"');
  }
  
  /*切换到 MySQL 前先校验环境配置*/
  if (newType === 'mysql') {
    if (!isMySqlActuallyConfigured()) {
      throw new Error('MySQL 未配置，请先在环境变量中设置 MYSQL_HOST, MYSQL_USER, MYSQL_DATABASE');
    }
    console.log('✅ MySQL 配置验证通过');
  }
  
  /*保存新的数据库配置*/
  const config = loadDbConfig();
  config.database_type = newType;
  saveDbConfig(config);
  currentDbType = newType;
  
  return { success: true, database_type: newType };
}

/*对外暴露 MySQL 配置检查结果*/
export function isMySqlConfigured() {
  return isMySqlActuallyConfigured();
}

/*返回前端设置页展示所需的数据库配置摘要*/
export function getDatabaseConfig() {
  return {
    current_type: getCurrentDbType(),
    mysql_configured: isMySqlConfigured(),
    env: {
      MYSQL_HOST: process.env.MYSQL_HOST || '',
      MYSQL_PORT: process.env.MYSQL_PORT || '3306',
      MYSQL_USER: process.env.MYSQL_USER || '',
      MYSQL_DATABASE: process.env.MYSQL_DATABASE || '',
    }
  };
}
