#!/usr/bin/env node

/**
 * 快速文件查找工具
 * 简化的命令行接口
 */

const { searchByResponsible, searchByFunction, searchByKeyword, checkFileExists } = require('./文件搜索工具.js');

// 命令行参数处理
const args = process.argv.slice(2);

if (args.length === 0) {
  console.log(`
IoT健康监测系统 - 快速文件查找工具

使用方法:
  node find-file.js <搜索类型> <关键词>

搜索类型:
  r <负责人>     按负责人搜索 (user-frontend, admin-frontend, backend等)
  f <功能模块>   按功能模块搜索 (健康评分, 心率监测, 血压监测等)
  s <关键词>     按关键词搜索

示例:
  node find-file.js r user-frontend
  node find-file.js f "健康评分"
  node find-file.js s dashboard
  `);
  process.exit(0);
}

const searchType = args[0];
const keyword = args.slice(1).join(' ');

switch (searchType) {
  case 'r':
    if (!keyword) {
      console.log('错误: 需要指定负责人名称');
      console.log('可用负责人: user-frontend, admin-frontend, backend, supplementary, config');
      process.exit(1);
    }
    searchByResponsible(keyword);
    break;
    
  case 'f':
    if (!keyword) {
      console.log('错误: 需要指定功能模块名称');
      console.log('可用模块: 健康评分, 心率监测, 血压监测, 血氧监测, 体温监测, 睡眠分析, 运动管理, 压力情绪, 血管评估, 设备管理, 报警管理, AI健康解读, 数据模拟, 数据库操作');
      process.exit(1);
    }
    searchByFunction(keyword);
    break;
    
  case 's':
    if (!keyword) {
      console.log('错误: 需要指定搜索关键词');
      process.exit(1);
    }
    searchByKeyword(keyword);
    break;
    
  default:
    console.log(`错误: 未知的搜索类型 "${searchType}"`);
    console.log('可用类型: r (负责人), f (功能模块), s (关键词)');
    process.exit(1);
}