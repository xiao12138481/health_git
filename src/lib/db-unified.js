// 统一的数据库抽象层
import { getCurrentDbType, loadDbConfig } from './database-manager';
import {
  initDB as initJsonDB,
  monitoredPersons as jsonMonitoredPersons,
  users as jsonUsers,
  devices as jsonDevices,
  healthRecords as jsonHealthRecords,
  sleepRecords as jsonSleepRecords,
  sleepSessions as jsonSleepSessions,
  sleepStageEvents as jsonSleepStageEvents,
  sleepReports as jsonSleepReports,
  exerciseRecords as jsonExerciseRecords,
  exerciseReports as jsonExerciseReports,
  stressMoodRecords as jsonStressMoodRecords,
  stressMoodReports as jsonStressMoodReports,
  vascularAssessments as jsonVascularAssessments,
  vascularAssessmentReports as jsonVascularAssessmentReports,
  alarms as jsonAlarms,
} from './db';
import { getMySQLConnection } from './db-mysql';

let dbInitialized = false;

/*按当前数据库配置初始化 JSON 或 MySQL 连接*/
export async function initUnifiedDB() {
  if (dbInitialized) return;

  const dbType = getCurrentDbType();
  
  if (dbType === 'json') {
    initJsonDB();
    console.log('✅ JSON 数据库已初始化');
  } else {
    try {
      await getMySQLConnection();
      console.log('✅ MySQL 数据库已初始化');
    } catch (error) {
      console.warn('⚠️ MySQL 连接失败，回退到 JSON 数据库:', error.message);
      initJsonDB();
    }
  }
  
  dbInitialized = true;
}

/*读取当前系统正在使用的数据库类型*/
export function getDbType() {
  return getCurrentDbType();
}

/*统一封装被监测人员表的读写接口*/
export const monitoredPersons = {
  async insert(persons) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonMonitoredPersons.insert(persons);
    }
    const db = await getMySQLConnection();
    // 这里实现 MySQL 的插入逻辑
    console.log('MySQL 插入 monitored_persons', persons);
  },
  async getAllActive() {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonMonitoredPersons.getAllActive();
    }
    const db = await getMySQLConnection();
    // 这里实现 MySQL 的查询逻辑
    return [];
  },
  async getById(id) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonMonitoredPersons.getById(id);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async update(id, updates) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonMonitoredPersons.update(id, updates);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async delete(id) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonMonitoredPersons.delete(id);
    }
    const db = await getMySQLConnection();
    return 0;
  }
};

/*统一封装用户表的读写接口*/
export const users = {
  async getAll() {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonUsers.getAll();
    }
    const db = await getMySQLConnection();
    return [];
  },
  async getById(id) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonUsers.getById(id);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async getByPersonId(personId) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonUsers.getByPersonId(personId);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async getByUsername(username) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonUsers.getByUsername(username);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async isUsernameTaken(username, excludeId = null) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonUsers.isUsernameTaken(username, excludeId);
    }
    const db = await getMySQLConnection();
    return false;
  },
  async insert(userData) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonUsers.insert(userData);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async update(id, updates) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonUsers.update(id, updates);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async authenticate(username, password) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonUsers.authenticate(username, password);
    }
    const db = await getMySQLConnection();
    return null;
  }
};

// 设备操作
/*统一封装设备表的读写接口*/
export const devices = {
  async insert(deviceData) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonDevices.insert(deviceData);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async getAllWithPersons() {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonDevices.getAllWithPersons();
    }
    const db = await getMySQLConnection();
    return [];
  },
  async getByPersonId(personId) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonDevices.getByPersonId(personId);
    }
    const db = await getMySQLConnection();
    return [];
  },
  async getById(id) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonDevices.getById(id);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async getDetailById(id, options = {}) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonDevices.getDetailById(id, options);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async delete(id) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonDevices.delete(id);
    }
    const db = await getMySQLConnection();
    return 0;
  },
  async update(id, updates) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonDevices.update(id, updates);
    }
    const db = await getMySQLConnection();
    return null;
  }
};

// 健康记录操作
/*统一封装健康记录表的读写接口*/
export const healthRecords = {
  async insert(records) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonHealthRecords.insert(records);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async getByPersonId(personId, options = {}) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonHealthRecords.getByPersonId(personId, options);
    }
    const db = await getMySQLConnection();
    return [];
  },
  async deleteByPersonId(personId) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonHealthRecords.deleteByPersonId(personId);
    }
    const db = await getMySQLConnection();
    return 0;
  },
  async getLatestByPersonId(personId) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonHealthRecords.getLatestByPersonId(personId);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async getTodaySteps(personId) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonHealthRecords.getTodaySteps(personId);
    }
    const db = await getMySQLConnection();
    return 0;
  },
  async get24hHeartRate(personId) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonHealthRecords.get24hHeartRate(personId);
    }
    const db = await getMySQLConnection();
    return [];
  }
};

// 报警操作
/*统一封装报警表的读写接口*/
export const alarms = {
  async insert(alarmData) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonAlarms.insert(alarmData);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async getAll(options = {}) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonAlarms.getAll(options);
    }
    const db = await getMySQLConnection();
    return [];
  },
  async getByPersonId(personId, options = {}) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonAlarms.getByPersonId(personId, options);
    }
    const db = await getMySQLConnection();
    return [];
  },
  async acknowledge(id, acknowledgedBy) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonAlarms.acknowledge(id, acknowledgedBy);
    }
    const db = await getMySQLConnection();
  }
};

// 睡眠记录操作
/*统一封装睡眠记录表的读写接口*/
export const sleepRecords = {
  async insert(records) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonSleepRecords.insert(records);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async getLatestByPersonId(personId) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonSleepRecords.getLatestByPersonId(personId);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async getByPersonId(personId, options = {}) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonSleepRecords.getByPersonId(personId, options);
    }
    const db = await getMySQLConnection();
    return [];
  },
  async deleteByPersonId(personId) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonSleepRecords.deleteByPersonId(personId);
    }
    const db = await getMySQLConnection();
    return 0;
  }
};

// 睡眠会话操作
/*统一封装睡眠会话表的读写接口*/
export const sleepSessions = {
  async create(session) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonSleepSessions.create(session);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async getActiveByPersonId(personId) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonSleepSessions.getActiveByPersonId(personId);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async getLatestByPersonId(personId) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonSleepSessions.getLatestByPersonId(personId);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async update(id, updates) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonSleepSessions.update(id, updates);
    }
    const db = await getMySQLConnection();
    return null;
  }
};

// 睡眠阶段事件操作
/*统一封装睡眠阶段事件表的读写接口*/
export const sleepStageEvents = {
  async insert(events) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonSleepStageEvents.insert(events);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async getBySessionId(sessionId) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonSleepStageEvents.getBySessionId(sessionId);
    }
    const db = await getMySQLConnection();
    return [];
  }
};

// 睡眠报告操作
/*统一封装睡眠报告表的读写接口*/
export const sleepReports = {
  async createFromSleepRecord(personId, sleepRecord, options = {}) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonSleepReports.createFromSleepRecord(personId, sleepRecord, options);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async update(reportId, updates) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonSleepReports.update(reportId, updates);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async getByPersonId(personId, options = {}) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonSleepReports.getByPersonId(personId, options);
    }
    const db = await getMySQLConnection();
    return [];
  },
  buildFromSleepRecord(personId, sleepRecord, options = {}) {
    return jsonSleepReports.buildFromSleepRecord(personId, sleepRecord, options);
  }
};

// 运动记录操作
/*统一封装运动记录表的读写接口*/
export const exerciseRecords = {
  async insert(records) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonExerciseRecords.insert(records);
    }
    const db = await getMySQLConnection();
    return null;
  }
};

// 运动报告操作
/*统一封装运动报告表的读写接口*/
export const exerciseReports = {
  async getByPersonId(personId, options = {}) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonExerciseReports.getByPersonId(personId, options);
    }
    const db = await getMySQLConnection();
    return [];
  }
};

// 压力情绪记录操作
/*统一封装压力情绪记录表的读写接口*/
export const stressMoodRecords = {
  async insert(records) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonStressMoodRecords.insert(records);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async getByPersonId(personId, options = {}) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonStressMoodRecords.getByPersonId(personId, options);
    }
    const db = await getMySQLConnection();
    return [];
  }
};

// 压力情绪报告操作
/*统一封装压力情绪报告表的读写接口*/
export const stressMoodReports = {
  async getByPersonId(personId, options = {}) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonStressMoodReports.getByPersonId(personId, options);
    }
    const db = await getMySQLConnection();
    return [];
  }
};

// 血管评估操作
/*统一封装血管评估表的读写接口*/
export const vascularAssessments = {
  async insert(records) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonVascularAssessments.insert(records);
    }
    const db = await getMySQLConnection();
    return null;
  },
  async getByPersonId(personId, options = {}) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonVascularAssessments.getByPersonId(personId, options);
    }
    const db = await getMySQLConnection();
    return [];
  }
};

// 血管评估报告操作
/*统一封装血管评估报告表的读写接口*/
export const vascularAssessmentReports = {
  async getByPersonId(personId, options = {}) {
    const dbType = getCurrentDbType();
    if (dbType === 'json') {
      return jsonVascularAssessmentReports.getByPersonId(personId, options);
    }
    const db = await getMySQLConnection();
    return [];
  }
};
