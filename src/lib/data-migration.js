// 数据迁移工具 - 从 JSON 数据库迁移到 MySQL
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { saveDbConfig, loadDbConfig } from './database-manager';
import * as mysqlDb from './db-mysql';
import * as jsonDb from './db-json';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JSON_DB_PATH = path.join(__dirname, '../../database.json');

/*读取本地 JSON 数据库原始文件*/
function loadJsonDatabase() {
  if (!fs.existsSync(JSON_DB_PATH)) {
    throw new Error('JSON database not found');
  }
  return JSON.parse(fs.readFileSync(JSON_DB_PATH, 'utf8'));
}

/*记录迁移过程中的表数、记录数和错误信息*/
let migrationStats = {
  tablesProcessed: 0,
  recordsMigrated: 0,
  errors: [],
  startedAt: null,
  completedAt: null
};

/*开始迁移前重置统计对象*/
function resetMigrationStats() {
  migrationStats = {
    tablesProcessed: 0,
    recordsMigrated: 0,
    errors: [],
    startedAt: new Date().toISOString(),
    completedAt: null
  };
}

/*把数组或对象字段安全转换为 JSON 字符串*/
function safeJsonStringify(data) {
  if (typeof data === 'string') return data;
  if (Array.isArray(data) || (typeof data === 'object' && data !== null)) {
    return JSON.stringify(data);
  }
  return data;
}

/*按表顺序把 JSON 数据迁移到 MySQL*/
export async function migrateToMySQL() {
  resetMigrationStats();
  
  console.log('🚀 开始从 JSON 迁移数据到 MySQL...');
  
  try {
    /*先验证目标 MySQL 是否可连接*/
    await mysqlDb.getMySQLConnection();
    console.log('✅ MySQL 连接成功');
    
    /*读取源 JSON 数据库数据*/
    const jsonData = loadJsonDatabase();
    console.log('✅ JSON 数据加载成功');
    
    /*按业务依赖顺序逐表迁移数据*/
    await migrateMonitoredPersons(jsonData.monitored_persons || []);
    await migrateUsers(jsonData.users || []);
    await migrateDevices(jsonData.devices || []);
    await migrateHealthRecords(jsonData.health_records || []);
    await migrateSleepRecords(jsonData.sleep_records || []);
    await migrateSleepSessions(jsonData.sleep_sessions || []);
    await migrateSleepStageEvents(jsonData.sleep_stage_events || []);
    await migrateSleepReports(jsonData.sleep_reports || []);
    await migrateExerciseRecords(jsonData.exercise_records || []);
    await migrateExerciseReports(jsonData.exercise_reports || []);
    await migrateStressMoodRecords(jsonData.stress_mood_records || []);
    await migrateStressMoodReports(jsonData.stress_mood_reports || []);
    await migrateVascularAssessments(jsonData.vascular_assessments || []);
    await migrateVascularAssessmentReports(jsonData.vascular_assessment_reports || []);
    await migrateAlarmRecords(jsonData.alarms || []);
    await migrateThresholdConfigs(jsonData.threshold_configs || []);
    
    /*迁移完成后写回系统配置*/
    const config = loadDbConfig();
    config.migrated = true;
    config.migratedAt = new Date().toISOString();
    config.databaseType = 'mysql'; // 切换到 MySQL
    saveDbConfig(config);
    
    migrationStats.completedAt = new Date().toISOString();
    
    console.log('✅ 数据迁移完成！');
    console.log(`📊 统计：${migrationStats.tablesProcessed} 个表，${migrationStats.recordsMigrated} 条记录`);
    
    return {
      success: true,
      stats: migrationStats,
      message: '数据迁移成功'
    };
    
  } catch (error) {
    console.error('❌ 迁移失败：', error);
    migrationStats.errors.push(error.message);
    throw error;
  }
}

/*迁移被监测人员表*/
async function migrateMonitoredPersons(data) {
  if (!data || !data.length) return;
  
  console.log(`📋 正在迁移 ${data.length} 条被监测人员记录...`);
  
  for (const person of data) {
    try {
      /*沿用原始记录字段，尽量保持 id 和时间信息连续*/
      await mysqlDb.monitoredPersons.insert([{
        ...person,
        created_at: person.created_at || new Date().toISOString(),
        updated_at: person.updated_at || new Date().toISOString()
      }]);
      migrationStats.recordsMigrated++;
    } catch (error) {
      console.warn(`⚠️  无法迁移人员 ${person.id}：${error.message}`);
      migrationStats.errors.push(`人员 ${person.id}：${error.message}`);
    }
  }
  
  migrationStats.tablesProcessed++;
  console.log('✅ 被监测人员表迁移完成');
}

/*迁移用户表*/
async function migrateUsers(data) {
  if (!data || !data.length) return;
  
  console.log(`👥 正在迁移 ${data.length} 条用户记录...`);
  
  for (const user of data) {
    try {
      await mysqlDb.users.insert({
        ...user,
        created_at: user.created_at || new Date().toISOString()
      });
      migrationStats.recordsMigrated++;
    } catch (error) {
      console.warn(`⚠️  无法迁移用户 ${user.id}：${error.message}`);
      migrationStats.errors.push(`用户 ${user.id}：${error.message}`);
    }
  }
  
  migrationStats.tablesProcessed++;
  console.log('✅ 用户表迁移完成');
}

/*迁移设备表*/
async function migrateDevices(data) {
  if (!data || !data.length) return;
  
  console.log(`📱 正在迁移 ${data.length} 条设备记录...`);
  
  for (const device of data) {
    try {
      await mysqlDb.devices.insert([{
        ...device,
        created_at: device.created_at || new Date().toISOString()
      }]);
      migrationStats.recordsMigrated++;
    } catch (error) {
      console.warn(`⚠️  无法迁移设备 ${device.id}：${error.message}`);
      migrationStats.errors.push(`设备 ${device.id}：${error.message}`);
    }
  }
  
  migrationStats.tablesProcessed++;
  console.log('✅ 设备表迁移完成');
}

/*迁移健康记录表*/
async function migrateHealthRecords(data) {
  if (!data || !data.length) return;
  
  console.log(`❤️ 正在迁移 ${data.length} 条健康记录...`);
  
  for (const record of data) {
    try {
      await mysqlDb.healthRecords.insert([record]);
      migrationStats.recordsMigrated++;
    } catch (error) {
      console.warn(`⚠️  无法迁移健康记录 ${record.id}：${error.message}`);
      migrationStats.errors.push(`健康记录 ${record.id}：${error.message}`);
    }
  }
  
  migrationStats.tablesProcessed++;
  console.log('✅ 健康记录表迁移完成');
}

/*迁移睡眠记录表*/
async function migrateSleepRecords(data) {
  if (!data || !data.length) return;
  
  console.log(`😴 正在迁移 ${data.length} 条睡眠记录...`);
  
  for (const record of data) {
    try {
      await mysqlDb.sleepRecords.insert([record]);
      migrationStats.recordsMigrated++;
    } catch (error) {
      console.warn(`⚠️  无法迁移睡眠记录 ${record.id}：${error.message}`);
      migrationStats.errors.push(`睡眠记录 ${record.id}：${error.message}`);
    }
  }
  
  migrationStats.tablesProcessed++;
  console.log('✅ 睡眠记录表迁移完成');
}

/*迁移睡眠会话表*/
async function migrateSleepSessions(data) {
  if (!data || !data.length) return;
  
  console.log(`🌙 正在迁移 ${data.length} 条睡眠会话...`);
  
  for (const session of data) {
    try {
      /*先把复杂字段转换成可入库的 JSON 字符串*/
      const preparedSession = {
        ...session,
        stage_plan: safeJsonStringify(session.stage_plan)
      };
      await mysqlDb.sleepSessions.create(preparedSession);
      migrationStats.recordsMigrated++;
    } catch (error) {
      console.warn(`⚠️  无法迁移睡眠会话 ${session.id}：${error.message}`);
      migrationStats.errors.push(`睡眠会话 ${session.id}：${error.message}`);
    }
  }
  
  migrationStats.tablesProcessed++;
  console.log('✅ 睡眠会话表迁移完成');
}

/*迁移睡眠阶段事件表*/
async function migrateSleepStageEvents(data) {
  if (!data || !data.length) return;
  
  console.log(`📊 正在迁移 ${data.length} 条睡眠阶段事件...`);
  
  for (const event of data) {
    try {
      await mysqlDb.sleepStageEvents.insert([event]);
      migrationStats.recordsMigrated++;
    } catch (error) {
      console.warn(`⚠️  无法迁移睡眠阶段事件 ${event.id}：${error.message}`);
      migrationStats.errors.push(`睡眠阶段事件 ${event.id}：${error.message}`);
    }
  }
  
  migrationStats.tablesProcessed++;
  console.log('✅ 睡眠阶段事件表迁移完成');
}

// 迁移睡眠报告
async function migrateSleepReports(data) {
  if (!data || !data.length) return;
  
  console.log(`📑 正在迁移 ${data.length} 条睡眠报告...`);
  
  for (const report of data) {
    try {
      // 构建报告时保持原有数据
      const preparedReport = {
        ...report,
        recommendations: safeJsonStringify(report.recommendations),
        risk_flags: safeJsonStringify(report.risk_flags)
      };
      
      // 直接插入（不重新生成）
      const db = await mysqlDb.getMySQLConnection();
      await db.insert('sleep_reports').values(preparedReport).execute();
      migrationStats.recordsMigrated++;
    } catch (error) {
      console.warn(`⚠️  无法迁移睡眠报告 ${report.id}：${error.message}`);
      migrationStats.errors.push(`睡眠报告 ${report.id}：${error.message}`);
    }
  }
  
  migrationStats.tablesProcessed++;
  console.log('✅ 睡眠报告表迁移完成');
}

// 迁移运动记录
async function migrateExerciseRecords(data) {
  if (!data || !data.length) return;
  
  console.log(`🏃 正在迁移 ${data.length} 条运动记录...`);
  
  for (const record of data) {
    try {
      await mysqlDb.exerciseRecords.insert([record]);
      migrationStats.recordsMigrated++;
    } catch (error) {
      console.warn(`⚠️  无法迁移运动记录 ${record.id}：${error.message}`);
      migrationStats.errors.push(`运动记录 ${record.id}：${error.message}`);
    }
  }
  
  migrationStats.tablesProcessed++;
  console.log('✅ 运动记录表迁移完成');
}

// 迁移运动报告
async function migrateExerciseReports(data) {
  if (!data || !data.length) return;
  
  console.log(`📈 正在迁移 ${data.length} 条运动报告...`);
  
  for (const report of data) {
    try {
      const preparedReport = {
        ...report,
        recommendations: safeJsonStringify(report.recommendations),
        risk_flags: safeJsonStringify(report.risk_flags)
      };
      
      const db = await mysqlDb.getMySQLConnection();
      await db.insert('exercise_reports').values(preparedReport).execute();
      migrationStats.recordsMigrated++;
    } catch (error) {
      console.warn(`⚠️  无法迁移运动报告 ${report.id}：${error.message}`);
      migrationStats.errors.push(`运动报告 ${report.id}：${error.message}`);
    }
  }
  
  migrationStats.tablesProcessed++;
  console.log('✅ 运动报告表迁移完成');
}

// 迁移压力情绪记录
async function migrateStressMoodRecords(data) {
  if (!data || !data.length) return;
  
  console.log(`💆 正在迁移 ${data.length} 条压力情绪记录...`);
  
  for (const record of data) {
    try {
      await mysqlDb.stressMoodRecords.insert([record]);
      migrationStats.recordsMigrated++;
    } catch (error) {
      console.warn(`⚠️  无法迁移压力情绪记录 ${record.id}：${error.message}`);
      migrationStats.errors.push(`压力情绪记录 ${record.id}：${error.message}`);
    }
  }
  
  migrationStats.tablesProcessed++;
  console.log('✅ 压力情绪记录表迁移完成');
}

// 迁移压力情绪报告
async function migrateStressMoodReports(data) {
  if (!data || !data.length) return;
  
  console.log(`📝 正在迁移 ${data.length} 条压力情绪报告...`);
  
  for (const report of data) {
    try {
      const preparedReport = {
        ...report,
        recommendations: safeJsonStringify(report.recommendations),
        risk_flags: safeJsonStringify(report.risk_flags)
      };
      
      const db = await mysqlDb.getMySQLConnection();
      await db.insert('stress_mood_reports').values(preparedReport).execute();
      migrationStats.recordsMigrated++;
    } catch (error) {
      console.warn(`⚠️  无法迁移压力情绪报告 ${report.id}：${error.message}`);
      migrationStats.errors.push(`压力情绪报告 ${report.id}：${error.message}`);
    }
  }
  
  migrationStats.tablesProcessed++;
  console.log('✅ 压力情绪报告表迁移完成');
}

// 迁移血管评估
async function migrateVascularAssessments(data) {
  if (!data || !data.length) return;
  
  console.log(`🩺 正在迁移 ${data.length} 条血管评估...`);
  
  for (const assessment of data) {
    try {
      await mysqlDb.vascularAssessments.insert([assessment]);
      migrationStats.recordsMigrated++;
    } catch (error) {
      console.warn(`⚠️  无法迁移血管评估 ${assessment.id}：${error.message}`);
      migrationStats.errors.push(`血管评估 ${assessment.id}：${error.message}`);
    }
  }
  
  migrationStats.tablesProcessed++;
  console.log('✅ 血管评估表迁移完成');
}

// 迁移血管评估报告
async function migrateVascularAssessmentReports(data) {
  if (!data || !data.length) return;
  
  console.log(`📊 正在迁移 ${data.length} 条血管评估报告...`);
  
  for (const report of data) {
    try {
      const preparedReport = {
        ...report,
        findings: safeJsonStringify(report.findings),
        recommendations: safeJsonStringify(report.recommendations),
        risk_flags: safeJsonStringify(report.risk_flags),
        blood_pressure_summary: safeJsonStringify(report.blood_pressure_summary)
      };
      
      const db = await mysqlDb.getMySQLConnection();
      await db.insert('vascular_assessment_reports').values(preparedReport).execute();
      migrationStats.recordsMigrated++;
    } catch (error) {
      console.warn(`⚠️  无法迁移血管评估报告 ${report.id}：${error.message}`);
      migrationStats.errors.push(`血管评估报告 ${report.id}：${error.message}`);
    }
  }
  
  migrationStats.tablesProcessed++;
  console.log('✅ 血管评估报告表迁移完成');
}

// 迁移报警记录
async function migrateAlarmRecords(data) {
  if (!data || !data.length) return;
  
  console.log(`🔔 正在迁移 ${data.length} 条报警记录...`);
  
  for (const alarm of data) {
    try {
      await mysqlDb.alarms.insert([alarm]);
      migrationStats.recordsMigrated++;
    } catch (error) {
      console.warn(`⚠️  无法迁移报警记录 ${alarm.id}：${error.message}`);
      migrationStats.errors.push(`报警记录 ${alarm.id}：${error.message}`);
    }
  }
  
  migrationStats.tablesProcessed++;
  console.log('✅ 报警记录表迁移完成');
}

// 迁移阈值配置
async function migrateThresholdConfigs(data) {
  if (!data || !data.length) return;
  
  console.log(`⚙️  正在迁移 ${data.length} 条阈值配置...`);
  
  for (const config of data) {
    try {
      await mysqlDb.thresholds.update(config.person_id, {
        heart_rate_min: config.heart_rate_min,
        heart_rate_max: config.heart_rate_max,
        blood_oxygen_min: config.blood_oxygen_min,
        body_temp_max: config.body_temp_max,
        body_temp_min: config.body_temp_min,
        steps_goal: config.steps_goal,
        sleep_goal_min: config.sleep_goal_min,
        systolic_bp_max: config.systolic_bp_max,
        systolic_bp_min: config.systolic_bp_min,
        diastolic_bp_max: config.diastolic_bp_max,
        diastolic_bp_min: config.diastolic_bp_min
      });
      migrationStats.recordsMigrated++;
    } catch (error) {
      console.warn(`⚠️  无法迁移阈值配置 ${config.id}：${error.message}`);
      migrationStats.errors.push(`阈值配置 ${config.id}：${error.message}`);
    }
  }
  
  migrationStats.tablesProcessed++;
  console.log('✅ 阈值配置表迁移完成');
}
