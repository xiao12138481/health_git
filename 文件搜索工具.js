#!/usr/bin/env node

/**
 * IoT健康监测系统 - 文件搜索工具
 * 支持按功能模块、负责人、文件类型快速查找文件
 */

const fs = require('fs');
const path = require('path');

// 文件关联映射（从文件路径关联系统.md中提取）
const FILE_MAPPINGS = {
  // 用户前端负责人文件
  'user-frontend': {
    '健康总览': 'src/app/user/page.tsx',
    '心率页面': 'src/app/user/heart-rate/page.tsx',
    '血压页面': 'src/app/user/blood-pressure/page.tsx',
    '血氧页面': 'src/app/user/blood-oxygen/page.tsx',
    '体温页面': 'src/app/user/body-temperature/page.tsx',
    '睡眠页面': 'src/app/user/sleep/page.tsx',
    '运动页面': 'src/app/user/exercise/page.tsx',
    '压力情绪': 'src/app/user/stress-mood/page.tsx',
    '血管评估': 'src/app/user/vascular-assessment/page.tsx',
    '设备页面': 'src/app/user/devices/page.tsx',
    '报警页面': 'src/app/user/alarms/page.tsx',
    '设置页面': 'src/app/user/settings/page.tsx',
    '运动训练': 'src/app/user/sport-training/page.tsx',
    '正念呼吸': 'src/app/user/mindful-breathing/page.tsx',
    '用户侧边栏': 'src/components/layout/user-sidebar.tsx',
    '通用侧边栏': 'src/components/layout/app-sidebar.tsx',
    '健康指标卡片': 'src/components/dashboard/metric-card.tsx',
    '健康评分组件': 'src/components/dashboard/health-score.tsx',
    '健康洞察面板': 'src/components/dashboard/health-insight-panel.tsx',
    '报警摘要组件': 'src/components/dashboard/alarm-summary.tsx',
    '心率趋势图': 'src/components/dashboard/heart-rate-trend.tsx',
    '健康历史视图': 'src/components/history/health-history-view.tsx',
    '图表缩放拖拽': 'src/hooks/use-zoomable-time-chart.ts',
    '移动端判断': 'src/hooks/use-mobile.ts'
  },
  
  // 管理员前端负责人文件
  'admin-frontend': {
    '管理员总览': 'src/app/admin/page.tsx',
    '人员管理': 'src/app/admin/persons/page.tsx',
    '设备管理': 'src/app/admin/devices/page.tsx',
    '报警管理': 'src/app/admin/alarms/page.tsx',
    '健康历史': 'src/app/admin/health-history/page.tsx',
    '睡眠管理': 'src/app/admin/sleep/page.tsx',
    '运动管理': 'src/app/admin/exercise/page.tsx',
    '压力情绪管理': 'src/app/admin/stress-mood/page.tsx',
    '血管评估管理': 'src/app/admin/vascular-assessment/page.tsx',
    '系统设置': 'src/app/admin/settings/page.tsx',
    '管理员侧边栏': 'src/components/layout/admin-sidebar.tsx',
    '步行运动汇总': 'src/components/exercise/walking-summary.tsx'
  },
  
  // 后端负责人文件
  'backend': {
    '健康总览数据接口': 'src/app/api/dashboard/route.js',
    '健康记录接口': 'src/app/api/health-records/route.js',
    '模拟器控制接口': 'src/app/api/simulator/route.js',
    '睡眠报告接口': 'src/app/api/sleep-reports/route.js',
    '运动报告接口': 'src/app/api/exercise-reports/route.js',
    '压力情绪报告接口': 'src/app/api/stress-mood-reports/route.js',
    '血管评估报告接口': 'src/app/api/vascular-assessment-reports/route.js',
    'AI健康总览接口': 'src/app/api/ai-health-overview/route.js',
    'AI健康问答接口': 'src/app/api/ai-health-chat/route.js',
    'AI模型列表接口': 'src/app/api/ai-models/route.js',
    '数据库统一入口': 'src/lib/db.js',
    'JSON数据库核心': 'src/lib/db-json.js',
    '统一数据库抽象': 'src/lib/db-unified.js',
    '数据库配置管理': 'src/lib/database-manager.js',
    '数据迁移处理': 'src/lib/data-migration.js',
    '健康数据模拟': 'src/lib/health-simulator.js',
    '健康告警生成': 'src/lib/health-alerts.js',
    'AI运行时配置': 'src/lib/ai-runtime-config.js',
    '服务端启动入口': 'src/server.ts'
  },
  
  // 补充注意文件
  'supplementary': {
    '全局布局': 'src/app/layout.tsx',
    '登录页面': 'src/app/login/page.tsx',
    '全局样式': 'src/app/globals.css',
    '工具函数': 'src/lib/utils.ts'
  },
  
  // 配置文件
  'config': {
    '项目依赖配置': 'package.json',
    'Next.js配置': 'next.config.ts',
    'TypeScript配置': 'tsconfig.json'
  }
};

// 功能模块到文件的映射
const FUNCTION_MODULES = {
  '健康评分': ['src/components/dashboard/health-score.tsx', 'src/app/user/page.tsx', 'src/app/admin/page.tsx'],
  '心率监测': ['src/app/user/heart-rate/page.tsx', 'src/components/dashboard/heart-rate-trend.tsx', 'src/app/api/health-records/route.js'],
  '血压监测': ['src/app/user/blood-pressure/page.tsx', 'src/components/history/health-history-view.tsx'],
  '血氧监测': ['src/app/user/blood-oxygen/page.tsx', 'src/components/history/health-history-view.tsx'],
  '体温监测': ['src/app/user/body-temperature/page.tsx', 'src/components/history/health-history-view.tsx'],
  '睡眠分析': ['src/app/user/sleep/page.tsx', 'src/components/dashboard/sleep-summary.tsx', 'src/app/api/sleep-reports/route.js'],
  '运动管理': ['src/app/user/exercise/page.tsx', 'src/components/dashboard/exercise-summary.tsx', 'src/components/exercise/walking-summary.tsx'],
  '压力情绪': ['src/app/user/stress-mood/page.tsx', 'src/app/api/stress-mood-reports/route.js'],
  '血管评估': ['src/app/user/vascular-assessment/page.tsx', 'src/app/api/vascular-assessment-reports/route.js'],
  '设备管理': ['src/app/user/devices/page.tsx', 'src/app/api/devices/route.js'],
  '报警管理': ['src/app/user/alarms/page.tsx', 'src/components/dashboard/alarm-summary.tsx', 'src/app/api/alarm-records/route.js'],
  'AI健康解读': ['src/components/dashboard/health-ai-insight.tsx', 'src/app/api/ai-health-overview/route.js', 'src/app/api/ai-health-chat/route.js'],
  '数据模拟': ['src/lib/health-simulator.js', 'src/app/api/simulator/route.js'],
  '数据库操作': ['src/lib/db.js', 'src/lib/db-json.js', 'src/lib/db-unified.js']
};

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m'
};

/**
 * 检查文件是否存在
 */
function checkFileExists(filePath) {
  const fullPath = path.join(process.cwd(), filePath);
  return fs.existsSync(fullPath);
}

/**
 * 显示文件信息
 */
function showFileInfo(filePath, description = '') {
  const exists = checkFileExists(filePath);
  const status = exists ? `${colors.green}✓ 存在${colors.reset}` : `${colors.red}✗ 不存在${colors.reset}`;
  
  console.log(`${colors.cyan}${filePath}${colors.reset}`);
  if (description) {
    console.log(`  ${colors.dim}${description}${colors.reset}`);
  }
  console.log(`  ${status}`);
  
  if (exists) {
    try {
      const fullPath = path.join(process.cwd(), filePath);
      const stats = fs.statSync(fullPath);
      const size = (stats.size / 1024).toFixed(2);
      console.log(`  ${colors.dim}大小: ${size} KB, 修改时间: ${stats.mtime.toLocaleString()}${colors.reset}`);
    } catch (err) {
      console.log(`  ${colors.dim}无法获取文件详情${colors.reset}`);
    }
  }
  
  console.log();
}

/**
 * 按负责人搜索文件
 */
function searchByResponsible(responsible) {
  console.log(`${colors.bright}${colors.yellow}=== ${responsible} 负责的文件 ===${colors.reset}\n`);
  
  const files = FILE_MAPPINGS[responsible];
  if (!files) {
    console.log(`${colors.red}未知的负责人: ${responsible}${colors.reset}`);
    console.log(`可用负责人: ${Object.keys(FILE_MAPPINGS).join(', ')}`);
    return;
  }
  
  for (const [description, filePath] of Object.entries(files)) {
    showFileInfo(filePath, description);
  }
}

/**
 * 按功能模块搜索文件
 */
function searchByFunction(moduleName) {
  console.log(`${colors.bright}${colors.yellow}=== ${moduleName} 相关文件 ===${colors.reset}\n`);
  
  const files = FUNCTION_MODULES[moduleName];
  if (!files) {
    console.log(`${colors.red}未知的功能模块: ${moduleName}${colors.reset}`);
    console.log(`可用模块: ${Object.keys(FUNCTION_MODULES).join(', ')}`);
    return;
  }
  
  for (const filePath of files) {
    showFileInfo(filePath);
  }
}

/**
 * 搜索包含关键词的文件
 */
function searchByKeyword(keyword) {
  console.log(`${colors.bright}${colors.yellow}=== 搜索关键词: "${keyword}" ===${colors.reset}\n`);
  
  const results = [];
  
  // 搜索所有映射
  for (const [responsible, files] of Object.entries(FILE_MAPPINGS)) {
    for (const [description, filePath] of Object.entries(files)) {
      if (description.includes(keyword) || filePath.includes(keyword)) {
        results.push({ filePath, description, responsible });
      }
    }
  }
  
  // 搜索功能模块
  for (const [moduleName, files] of Object.entries(FUNCTION_MODULES)) {
    if (moduleName.includes(keyword)) {
      for (const filePath of files) {
        results.push({ filePath, description: `属于 ${moduleName} 模块`, responsible: 'function' });
      }
    }
  }
  
  if (results.length === 0) {
    console.log(`${colors.dim}未找到包含 "${keyword}" 的文件${colors.reset}`);
    return;
  }
  
  // 按负责人分组显示
  const grouped = {};
  for (const result of results) {
    if (!grouped[result.responsible]) {
      grouped[result.responsible] = [];
    }
    grouped[result.responsible].push(result);
  }
  
  for (const [responsible, items] of Object.entries(grouped)) {
    console.log(`${colors.magenta}${responsible}:${colors.reset}`);
    for (const item of items) {
      showFileInfo(item.filePath, item.description);
    }
  }
}

/**
 * 显示所有可用选项
 */
function showHelp() {
  console.log(`${colors.bright}${colors.cyan}IoT健康监测系统 - 文件搜索工具${colors.reset}`);
  console.log(`${colors.dim}========================================${colors.reset}\n`);
  
  console.log(`${colors.bright}使用方法:${colors.reset}`);
  console.log(`  node 文件搜索工具.js [选项] [参数]\n`);
  
  console.log(`${colors.bright}选项:${colors.reset}`);
  console.log(`  --responsible <负责人>  按负责人搜索文件`);
  console.log(`  --function <功能模块>    按功能模块搜索文件`);
  console.log(`  --search <关键词>       搜索包含关键词的文件`);
  console.log(`  --list-responsibles     列出所有负责人`);
  console.log(`  --list-functions        列出所有功能模块`);
  console.log(`  --help                  显示帮助信息\n`);
  
  console.log(`${colors.bright}示例:${colors.reset}`);
  console.log(`  node 文件搜索工具.js --responsible user-frontend`);
  console.log(`  node 文件搜索工具.js --function "健康评分"`);
  console.log(`  node 文件搜索工具.js --search "dashboard"`);
  console.log(`  node 文件搜索工具.js --list-responsibles\n`);
  
  console.log(`${colors.dim}更多信息请查看: 文件路径关联系统.md${colors.reset}`);
}

/**
 * 列出所有负责人
 */
function listResponsibles() {
  console.log(`${colors.bright}${colors.yellow}=== 所有负责人 ===${colors.reset}\n`);
  
  for (const responsible of Object.keys(FILE_MAPPINGS)) {
    const count = Object.keys(FILE_MAPPINGS[responsible]).length;
    console.log(`${colors.cyan}${responsible}${colors.reset} (${count} 个文件)`);
  }
}

/**
 * 列出所有功能模块
 */
function listFunctions() {
  console.log(`${colors.bright}${colors.yellow}=== 所有功能模块 ===${colors.reset}\n`);
  
  for (const [moduleName, files] of Object.entries(FUNCTION_MODULES)) {
    console.log(`${colors.cyan}${moduleName}${colors.reset} (${files.length} 个相关文件)`);
  }
}

/**
 * 主函数
 */
function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    showHelp();
    return;
  }
  
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    switch (arg) {
      case '--responsible':
        if (i + 1 < args.length) {
          searchByResponsible(args[++i]);
        } else {
          console.log(`${colors.red}错误: --responsible 需要参数${colors.reset}`);
        }
        break;
        
      case '--function':
        if (i + 1 < args.length) {
          searchByFunction(args[++i]);
        } else {
          console.log(`${colors.red}错误: --function 需要参数${colors.reset}`);
        }
        break;
        
      case '--search':
        if (i + 1 < args.length) {
          searchByKeyword(args[++i]);
        } else {
          console.log(`${colors.red}错误: --search 需要参数${colors.reset}`);
        }
        break;
        
      case '--list-responsibles':
        listResponsibles();
        break;
        
      case '--list-functions':
        listFunctions();
        break;
        
      case '--help':
        showHelp();
        break;
        
      default:
        console.log(`${colors.red}未知选项: ${arg}${colors.reset}`);
        console.log(`使用 --help 查看可用选项`);
        break;
    }
  }
}

// 运行主函数
if (require.main === module) {
  main();
}

module.exports = {
  FILE_MAPPINGS,
  FUNCTION_MODULES,
  searchByResponsible,
  searchByFunction,
  searchByKeyword,
  checkFileExists
};