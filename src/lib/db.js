// 统一的数据库入口 - 强制使用 JSON 数据库（安全稳定）
import * as jsonDb from './db-json';

/*初始化 JSON 数据库并输出当前使用的实现*/
export function initDB() {
  console.log('✅ 使用 JSON 数据库');
  jsonDb.initDB();
}

// ========== 直接导出 JSON 数据库的所有操作 ==========

// 被监测人员
export const monitoredPersons = jsonDb.monitoredPersons;

// 用户
export const users = jsonDb.users;

// 设备
export const devices = jsonDb.devices;

// 健康记录
export const healthRecords = jsonDb.healthRecords;

// 报警记录
export const alarms = jsonDb.alarms;
export const alarmRecords = jsonDb.alarmRecords;

// 睡眠记录
export const sleepRecords = jsonDb.sleepRecords;

// 睡眠会话
export const sleepSessions = jsonDb.sleepSessions;

// 睡眠阶段事件
export const sleepStageEvents = jsonDb.sleepStageEvents;

// 睡眠报告
export const sleepReports = jsonDb.sleepReports;

// 运动记录
export const exerciseRecords = jsonDb.exerciseRecords;

// 运动报告
export const exerciseReports = jsonDb.exerciseReports;

// 压力情绪记录
export const stressMoodRecords = jsonDb.stressMoodRecords;

// 压力情绪报告
export const stressMoodReports = jsonDb.stressMoodReports;

// 血管评估
export const vascularAssessments = jsonDb.vascularAssessments;

// 血管评估报告
export const vascularAssessmentReports = jsonDb.vascularAssessmentReports;

// 阈值配置
export const thresholds = jsonDb.thresholds;
export const thresholdConfigs = jsonDb.thresholdConfigs;

// 兼容别名
export const persons = jsonDb.monitoredPersons;

/*导出数据库清空、检查和导出能力*/
export const truncateAllTables = jsonDb.truncateAllTables;
export const hasData = jsonDb.hasData;
export const exportDB = jsonDb.exportDB;
