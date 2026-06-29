// MySQL 数据库实现 - 使用 Drizzle ORM
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from '@/storage/database/mysql/schema';

let pool = null;
let dbInstance = null;

export async function getMySQLConnection() {
  if (!process.env.MYSQL_HOST) {
    throw new Error('MySQL 未配置，请设置 MYSQL_HOST 环境变量');
  }

  if (dbInstance) {
    return dbInstance;
  }

  try {
    pool = mysql.createPool({
      host: process.env.MYSQL_HOST || 'localhost',
      port: parseInt(process.env.MYSQL_PORT || '3306', 10),
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'iot_health',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

    await pool.getConnection();
    dbInstance = drizzle(pool, { schema, mode: 'default' });
    console.log('✅ MySQL 数据库连接成功');
    return dbInstance;
  } catch (error) {
    console.error('❌ MySQL 数据库连接失败:', error);
    throw error;
  }
}

export async function closeMySQLConnection() {
  if (pool) {
    await pool.end();
    pool = null;
    dbInstance = null;
    console.log('MySQL 数据库连接已关闭');
  }
}

function safeJsonParse(data) {
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch {
      return data;
    }
  }
  if (Array.isArray(data)) {
    return JSON.stringify(data);
  }
  if (typeof data === 'object' && data !== null) {
    return JSON.stringify(data);
  }
  return data;
}

function safeDate(dateValue) {
  if (!dateValue) {
    return new Date();
  }
  if (dateValue instanceof Date) {
    return dateValue;
  }
  if (typeof dateValue === 'string') {
    try {
      const d = new Date(dateValue);
      if (!isNaN(d.getTime())) {
        return d;
      }
    } catch {
      // 忽略错误，返回当前日期
    }
  }
  return new Date();
}

// 被监测人员
export const monitoredPersons = {
  async insert(persons) {
    const db = await getMySQLConnection();
    const insertData = Array.isArray(persons) ? persons : [persons];
    const result = await db.insert(schema.monitored_persons).values(insertData.map(p => ({
      name: p.name,
      age: p.age,
      gender: p.gender,
      avatar_url: p.avatar_url,
      phone: p.phone,
      emergency_contact: p.emergency_contact,
      emergency_phone: p.emergency_phone,
      status: p.status || 'active',
      created_at: safeDate(p.created_at),
      updated_at: safeDate(p.updated_at),
    }))).execute();
    return result;
  },

  async getAllActive() {
    const db = await getMySQLConnection();
    return await db.select().from(schema.monitored_persons).where(schema.monitored_persons.status === 'active').execute();
  },

  async getById(id) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.monitored_persons).where(schema.monitored_persons.id === id).limit(1).execute();
    return results[0] || null;
  },

  async update(id, updates) {
    const db = await getMySQLConnection();
    const result = await db.update(schema.monitored_persons).set({
      ...updates,
      updated_at: new Date(),
    }).where(schema.monitored_persons.id === id).execute();
    return result;
  },

  async delete(id) {
    const db = await getMySQLConnection();
    const result = await db.update(schema.monitored_persons).set({
      status: 'inactive',
      updated_at: new Date(),
    }).where(schema.monitored_persons.id === id).execute();
    return result;
  },
};

// 用户
export const users = {
  async getAll() {
    const db = await getMySQLConnection();
    return await db.select().from(schema.users).execute();
  },

  async getById(id) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.users).where(schema.users.id === id).limit(1).execute();
    return results[0] || null;
  },

  async getByPersonId(personId) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.users).where(schema.users.person_id === personId).limit(1).execute();
    return results[0] || null;
  },

  async getByUsername(username) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.users).where(schema.users.username === username).limit(1).execute();
    return results[0] || null;
  },

  async isUsernameTaken(username, excludeId = null) {
    const db = await getMySQLConnection();
    let query = db.select().from(schema.users).where(schema.users.username === username);
    if (excludeId) {
      query = query.where(schema.users.id !== excludeId);
    }
    const results = await query.limit(1).execute();
    return results.length > 0;
  },

  async isPasswordTaken(password, excludeId = null) {
    const db = await getMySQLConnection();
    let query = db.select().from(schema.users).where(schema.users.password === password);
    if (excludeId) {
      query = query.where(schema.users.id !== excludeId);
    }
    const results = await query.limit(1).execute();
    return results.length > 0;
  },

  async insert(userData) {
    const db = await getMySQLConnection();
    const result = await db.insert(schema.users).values({
      username: userData.username,
      password: userData.password,
      email: userData.email || '',
      role: userData.role || 'user',
      person_id: userData.person_id,
      status: userData.status || 'active',
      name: userData.name || '',
      created_at: new Date(),
    }).execute();
    return result;
  },

  async update(id, updates) {
    const db = await getMySQLConnection();
    const result = await db.update(schema.users).set({
      ...updates,
      updated_at: new Date(),
    }).where(schema.users.id === id).execute();
    return result;
  },

  async deleteByPersonId(personId) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.users).where(schema.users.person_id === personId).execute();
    return result;
  },

  async authenticate(username, password) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.users)
      .where(schema.users.username === username)
      .where(schema.users.password === password)
      .where(schema.users.status === 'active')
      .limit(1).execute();
    return results[0] || null;
  },
};

// 设备
export const devices = {
  async insert(deviceData) {
    const db = await getMySQLConnection();
    const insertData = Array.isArray(deviceData) ? deviceData : [deviceData];
    const result = await db.insert(schema.devices).values(insertData.map(d => ({
      name: d.name || d.model || '未命名设备',
      model: d.model,
      firmware_version: d.firmware_version,
      battery_level: d.battery_level,
      status: d.status,
      last_sync_at: d.last_sync_at ? safeDate(d.last_sync_at) : null,
      person_id: d.person_id,
      created_at: new Date(),
    }))).execute();
    return result;
  },

  getStatsById(id) {
    return { health_record_count: 0, alarm_count: 0 };
  },

  getBindingSummaryByIds(ids = []) {
    return { device_count: 0 };
  },

  async getAllWithPersons() {
    const db = await getMySQLConnection();
    return await db.select().from(schema.devices).execute();
  },

  async getByPersonId(personId) {
    const db = await getMySQLConnection();
    return await db.select().from(schema.devices).where(schema.devices.person_id === personId).execute();
  },

  async getById(id) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.devices).where(schema.devices.id === id).limit(1).execute();
    return results[0] || null;
  },

  async getDetailById(id, options = {}) {
    const db = await getMySQLConnection();
    const deviceResult = await db.select().from(schema.devices).where(schema.devices.id === id).limit(1).execute();
    return deviceResult[0] || null;
  },

  async delete(id) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.devices).where(schema.devices.id === id).execute();
    return result;
  },

  async deleteByIds(ids = []) {
    if (!ids.length) return 0;
    const db = await getMySQLConnection();
    const result = await db.delete(schema.devices).where(schema.devices.id.in(ids)).execute();
    return result;
  },

  async update(id, updates) {
    const db = await getMySQLConnection();
    const result = await db.update(schema.devices).set({
      ...updates,
    }).where(schema.devices.id === id).execute();
    return result;
  },

  async updateByIds(ids = [], updates = {}) {
    if (!ids.length) return 0;
    const db = await getMySQLConnection();
    const result = await db.update(schema.devices).set(updates).where(schema.devices.id.in(ids)).execute();
    return result;
  },
};

// 健康记录
export const healthRecords = {
  async insert(records) {
    const db = await getMySQLConnection();
    const insertData = Array.isArray(records) ? records : [records];
    const result = await db.insert(schema.health_records).values(insertData.map(r => ({
      person_id: r.person_id,
      heart_rate: r.heart_rate,
      blood_oxygen: r.blood_oxygen,
      systolic_bp: r.systolic_bp,
      diastolic_bp: r.diastolic_bp,
      body_temp: r.body_temp,
      steps: r.steps,
      recorded_at: safeDate(r.recorded_at),
      created_at: new Date(),
    }))).execute();
    return result;
  },

  async getByPersonId(personId, options = {}) {
    const db = await getMySQLConnection();
    let query = db.select().from(schema.health_records).where(schema.health_records.person_id === personId);
    
    if (options.startDate) {
      query = query.where(schema.health_records.recorded_at >= new Date(options.startDate));
    }
    if (options.endDate) {
      query = query.where(schema.health_records.recorded_at <= new Date(options.endDate));
    }
    
    return await query.orderBy(schema.health_records.recorded_at).execute();
  },

  async deleteByPersonId(personId) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.health_records).where(schema.health_records.person_id === personId).execute();
    return result;
  },

  async getLatestByPersonId(personId) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.health_records)
      .where(schema.health_records.person_id === personId)
      .orderBy(schema.health_records.recorded_at)
      .limit(1)
      .execute();
    return results[0] || null;
  },

  async getLatestBloodPressureByPersonId(personId) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.health_records)
      .where(schema.health_records.person_id === personId)
      .where(schema.health_records.systolic_bp.isNotNull())
      .where(schema.health_records.diastolic_bp.isNotNull())
      .orderBy(schema.health_records.recorded_at)
      .limit(1)
      .execute();
    return results[0] || null;
  },

  async getTodaySteps(personId) {
    const db = await getMySQLConnection();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const results = await db.select().from(schema.health_records)
      .where(schema.health_records.person_id === personId)
      .where(schema.health_records.recorded_at >= today)
      .where(schema.health_records.recorded_at < tomorrow)
      .execute();
    
    return results.reduce((sum, r) => sum + (r.steps || 0), 0);
  },

  async get24hHeartRate(personId) {
    const db = await getMySQLConnection();
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return await db.select().from(schema.health_records)
      .where(schema.health_records.person_id === personId)
      .where(schema.health_records.heart_rate.isNotNull())
      .where(schema.health_records.recorded_at >= oneDayAgo)
      .orderBy(schema.health_records.recorded_at)
      .execute();
  },

  async get24hBloodPressure(personId) {
    const db = await getMySQLConnection();
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return await db.select().from(schema.health_records)
      .where(schema.health_records.person_id === personId)
      .where(schema.health_records.systolic_bp.isNotNull())
      .where(schema.health_records.diastolic_bp.isNotNull())
      .where(schema.health_records.recorded_at >= oneDayAgo)
      .orderBy(schema.health_records.recorded_at)
      .execute();
  },
};

// 报警记录
export const alarms = {
  async insert(alarmData) {
    const db = await getMySQLConnection();
    const insertData = Array.isArray(alarmData) ? alarmData : [alarmData];
    const result = await db.insert(schema.alarm_records).values(insertData.map(a => ({
      person_id: a.person_id,
      device_id: a.device_id,
      alarm_type: a.alarm_type,
      alarm_level: a.alarm_level,
      message: a.message,
      value: a.value,
      threshold: a.threshold,
      is_acknowledged: false,
      created_at: safeDate(a.created_at),
    }))).execute();
    return result;
  },

  async getAll(options = {}) {
    const db = await getMySQLConnection();
    let query = db.select().from(schema.alarm_records);
    
    if (options.acknowledged === false) {
      query = query.where(schema.alarm_records.is_acknowledged === false);
    }
    
    return await query.orderBy(schema.alarm_records.created_at).execute();
  },

  async getByPersonId(personId, options = {}) {
    const db = await getMySQLConnection();
    let query = db.select().from(schema.alarm_records).where(schema.alarm_records.person_id === personId);
    
    if (options.acknowledged === false) {
      query = query.where(schema.alarm_records.is_acknowledged === false);
    }
    
    return await query.orderBy(schema.alarm_records.created_at).execute();
  },

  async getUnacknowledgedCountByPersonId(personId) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.alarm_records)
      .where(schema.alarm_records.person_id === personId)
      .where(schema.alarm_records.is_acknowledged === false)
      .execute();
    return results.length;
  },

  async acknowledge(id, acknowledgedBy) {
    const db = await getMySQLConnection();
    const result = await db.update(schema.alarm_records).set({
      is_acknowledged: true,
      acknowledged_at: new Date(),
      acknowledged_by: acknowledgedBy,
    }).where(schema.alarm_records.id === id).execute();
    return result;
  },

  async acknowledgeAll(acknowledgedBy) {
    const db = await getMySQLConnection();
    const result = await db.update(schema.alarm_records).set({
      is_acknowledged: true,
      acknowledged_at: new Date(),
      acknowledged_by: acknowledgedBy,
    }).where(schema.alarm_records.is_acknowledged === false).execute();
    return result;
  },

  async acknowledgeAllByPersonId(personId, acknowledgedBy) {
    const db = await getMySQLConnection();
    const result = await db.update(schema.alarm_records).set({
      is_acknowledged: true,
      acknowledged_at: new Date(),
      acknowledged_by: acknowledgedBy,
    }).where(schema.alarm_records.person_id === personId)
      .where(schema.alarm_records.is_acknowledged === false)
      .execute();
    return result;
  },

  async deleteByPersonId(personId) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.alarm_records).where(schema.alarm_records.person_id === personId).execute();
    return result;
  },

  async countUnacknowledged(personId) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.alarm_records)
      .where(schema.alarm_records.person_id === personId)
      .where(schema.alarm_records.is_acknowledged === false)
      .execute();
    return results.length;
  },
};

// 睡眠记录
export const sleepRecords = {
  async insert(records) {
    const db = await getMySQLConnection();
    const insertData = Array.isArray(records) ? records : [records];
    const result = await db.insert(schema.sleep_records).values(insertData.map(r => ({
      person_id: r.person_id,
      start_time: safeDate(r.start_time),
      end_time: safeDate(r.end_time),
      deep_sleep_min: r.deep_sleep_min,
      light_sleep_min: r.light_sleep_min,
      rem_sleep_min: r.rem_sleep_min,
      awake_min: r.awake_min,
      score: r.score,
      recorded_at: safeDate(r.recorded_at),
      created_at: new Date(),
    }))).execute();
    return result;
  },

  async getLatestByPersonId(personId) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.sleep_records)
      .where(schema.sleep_records.person_id === personId)
      .orderBy(schema.sleep_records.recorded_at)
      .limit(1)
      .execute();
    return results[0] || null;
  },

  async getByPersonId(personId, options = {}) {
    const db = await getMySQLConnection();
    let query = db.select().from(schema.sleep_records).where(schema.sleep_records.person_id === personId);
    
    if (options.startDate) {
      query = query.where(schema.sleep_records.recorded_at >= new Date(options.startDate));
    }
    if (options.endDate) {
      query = query.where(schema.sleep_records.recorded_at <= new Date(options.endDate));
    }
    if (options.limit) {
      query = query.limit(options.limit);
    }
    
    return await query.orderBy(schema.sleep_records.recorded_at).execute();
  },

  async deleteByPersonId(personId) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.sleep_records).where(schema.sleep_records.person_id === personId).execute();
    return result;
  },

  async delete(id) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.sleep_records).where(schema.sleep_records.id === id).execute();
    return result;
  },

  async deleteByIds(ids = []) {
    if (!ids.length) return 0;
    const db = await getMySQLConnection();
    const result = await db.delete(schema.sleep_records).where(schema.sleep_records.id.in(ids)).execute();
    return result;
  },

  async getLatest(personId) {
    return await this.getLatestByPersonId(personId);
  },
};

// 睡眠会话
export const sleepSessions = {
  async create(session) {
    const db = await getMySQLConnection();
    const result = await db.insert(schema.sleep_sessions).values({
      person_id: session.person_id,
      scenario: session.scenario,
      status: session.status || 'pending',
      demo_mode: session.demo_mode || false,
      planned_epochs: session.planned_epochs,
      completed_epochs: session.completed_epochs || 0,
      epoch_minutes: session.epoch_minutes,
      session_start_time: session.session_start_time ? safeDate(session.session_start_time) : null,
      session_end_time: session.session_end_time ? safeDate(session.session_end_time) : null,
      current_stage: session.current_stage,
      stage_plan: safeJsonParse(session.stage_plan),
      report_generated: session.report_generated || false,
      source_scenario: session.source_scenario || session.scenario,
      recorded_at: safeDate(session.recorded_at),
      created_at: new Date(),
      updated_at: new Date(),
    }).execute();
    return result;
  },

  async getActiveByPersonId(personId) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.sleep_sessions)
      .where(schema.sleep_sessions.person_id === personId)
      .where(schema.sleep_sessions.status === 'active')
      .orderBy(schema.sleep_sessions.updated_at)
      .limit(1)
      .execute();
    return results[0] || null;
  },

  async getLatestByPersonId(personId) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.sleep_sessions)
      .where(schema.sleep_sessions.person_id === personId)
      .orderBy(schema.sleep_sessions.updated_at)
      .limit(1)
      .execute();
    return results[0] || null;
  },

  async getById(id) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.sleep_sessions).where(schema.sleep_sessions.id === id).limit(1).execute();
    return results[0] || null;
  },

  async update(id, updates) {
    const db = await getMySQLConnection();
    const result = await db.update(schema.sleep_sessions).set({
      ...updates,
      updated_at: new Date(),
    }).where(schema.sleep_sessions.id === id).execute();
    return result;
  },

  async deleteByPersonId(personId) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.sleep_sessions).where(schema.sleep_sessions.person_id === personId).execute();
    return result;
  },
};

// 睡眠阶段事件
export const sleepStageEvents = {
  async insert(events) {
    const db = await getMySQLConnection();
    const insertData = Array.isArray(events) ? events : [events];
    const result = await db.insert(schema.sleep_stage_events).values(insertData.map(e => ({
      session_id: e.session_id,
      person_id: e.person_id,
      epoch_index: e.epoch_index || 0,
      stage: e.stage,
      simulated_at: e.simulated_at ? safeDate(e.simulated_at) : null,
      heart_rate: e.heart_rate,
      blood_oxygen: e.blood_oxygen,
      body_temp: e.body_temp,
      movement_level: e.movement_level,
      respiratory_rate: e.respiratory_rate,
      recorded_at: safeDate(e.recorded_at),
      created_at: new Date(),
    }))).execute();
    return result;
  },

  async getBySessionId(sessionId) {
    const db = await getMySQLConnection();
    return await db.select().from(schema.sleep_stage_events)
      .where(schema.sleep_stage_events.session_id === sessionId)
      .orderBy(schema.sleep_stage_events.epoch_index)
      .execute();
  },

  async deleteBySessionId(sessionId) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.sleep_stage_events).where(schema.sleep_stage_events.session_id === sessionId).execute();
    return result;
  },

  async deleteByPersonId(personId) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.sleep_stage_events).where(schema.sleep_stage_events.person_id === personId).execute();
    return result;
  },
};

// 睡眠报告
export const sleepReports = {
  pruneExpired() {},

  buildFromSleepRecord(personId, sleepRecord, options = {}) {
    const jsonDb = require('./db-json');
    return jsonDb.sleepReports.buildFromSleepRecord(personId, sleepRecord, options);
  },

  async createFromSleepRecord(personId, sleepRecord, options = {}) {
    const db = await getMySQLConnection();
    const report = this.buildFromSleepRecord(personId, sleepRecord, options);
    const result = await db.insert(schema.sleep_reports).values({
      person_id: report.person_id,
      source_sleep_record_id: report.source_sleep_record_id,
      report_no: report.report_no,
      report_title: report.report_title,
      report_summary: report.report_summary,
      score: report.score,
      sleep_level: report.sleep_level,
      analysis: report.analysis,
      recommendations: safeJsonParse(report.recommendations),
      risk_flags: safeJsonParse(report.risk_flags),
      generated_by: report.generated_by || 'rules',
      recorded_at: safeDate(report.recorded_at),
      created_at: new Date(),
      expires_at: report.expires_at ? safeDate(report.expires_at) : null,
    }).execute();
    return result;
  },

  async update(reportId, updates) {
    const db = await getMySQLConnection();
    const updateData = { ...updates };
    if (updateData.recommendations) {
      updateData.recommendations = safeJsonParse(updateData.recommendations);
    }
    if (updateData.risk_flags) {
      updateData.risk_flags = safeJsonParse(updateData.risk_flags);
    }
    const result = await db.update(schema.sleep_reports).set(updateData).where(schema.sleep_reports.id === reportId).execute();
    return result;
  },

  async getByPersonId(personId, options = {}) {
    const db = await getMySQLConnection();
    let query = db.select().from(schema.sleep_reports).where(schema.sleep_reports.person_id === personId);
    
    if (options.sleepLevel) {
      query = query.where(schema.sleep_reports.sleep_level === options.sleepLevel);
    }
    if (options.generatedBy) {
      query = query.where(schema.sleep_reports.generated_by === options.generatedBy);
    }
    if (options.startDate) {
      query = query.where(schema.sleep_reports.recorded_at >= new Date(options.startDate));
    }
    if (options.endDate) {
      query = query.where(schema.sleep_reports.recorded_at <= new Date(options.endDate));
    }
    if (options.limit) {
      query = query.limit(options.limit);
    }
    
    return await query.orderBy(schema.sleep_reports.recorded_at).execute();
  },

  async getById(id) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.sleep_reports).where(schema.sleep_reports.id === id).limit(1).execute();
    return results[0] || null;
  },

  async delete(id) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.sleep_reports).where(schema.sleep_reports.id === id).execute();
    return result ? 1 : 0;
  },

  async deleteByIds(ids = []) {
    if (!ids.length) return 0;
    const db = await getMySQLConnection();
    const result = await db.delete(schema.sleep_reports).where(schema.sleep_reports.id.in(ids)).execute();
    return result;
  },
};

// 运动记录
export const exerciseRecords = {
  async insert(records) {
    const db = await getMySQLConnection();
    const insertData = Array.isArray(records) ? records : [records];
    const result = await db.insert(schema.exercise_records).values(insertData.map(r => ({
      person_id: r.person_id,
      sport_type: r.sport_type,
      duration_min: r.duration_min,
      distance_km: r.distance_km,
      calories: r.calories,
      average_speed_kmh: r.average_speed_kmh,
      average_heart_rate: r.average_heart_rate,
      fitness_age: r.fitness_age,
      heart_rate_zones: safeJsonParse(r.heart_rate_zones),
      pace_segments: safeJsonParse(r.pace_segments),
      pace_min_per_km: r.pace_min_per_km,
      pause_count: r.pause_count,
      notes: r.notes,
      started_at: r.started_at ? safeDate(r.started_at) : null,
      ended_at: r.ended_at ? safeDate(r.ended_at) : null,
      recorded_at: safeDate(r.recorded_at),
      created_at: new Date(),
    }))).execute();
    return result;
  },

  async create(inputOrPersonId, sportTypeArg, durationMinArg, notesArg = null, recordedAtArg = null) {
    const payload =
      typeof inputOrPersonId === 'object' && inputOrPersonId !== null
        ? inputOrPersonId
        : {
            personId: inputOrPersonId,
            sportType: sportTypeArg,
            durationMin: durationMinArg,
            notes: notesArg,
            recordedAt: recordedAtArg,
          };

    const record = {
      person_id: payload.personId,
      sport_type: payload.sportType,
      duration_min: payload.durationMin,
      distance_km: payload.distanceKm || 0,
      calories: payload.calories ?? null,
      pace_min_per_km: payload.paceMinPerKm ?? null,
      average_speed_kmh: payload.averageSpeedKmh ?? null,
      average_heart_rate: payload.averageHeartRate ?? null,
      fitness_age: payload.fitnessAge ?? null,
      heart_rate_zones: payload.heartRateZones ?? null,
      pace_segments: payload.paceSegments ?? null,
      notes: payload.notes || null,
      started_at: safeDate(payload.startedAt || payload.recordedAt),
      ended_at: payload.endedAt ? safeDate(payload.endedAt) : null,
      pause_count: payload.pauseCount || 0,
      recorded_at: safeDate(payload.endedAt || payload.recordedAt)
    };
    const inserted = await this.insert([record]);
    return inserted[0];
  },

  async getByPersonId(personId, options = {}) {
    const db = await getMySQLConnection();
    return await db.select().from(schema.exercise_records)
      .where(schema.exercise_records.person_id === personId)
      .orderBy(schema.exercise_records.recorded_at)
      .execute();
  },

  async deleteByPersonId(personId) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.exercise_records).where(schema.exercise_records.person_id === personId).execute();
    return result;
  },

  async delete(id) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.exercise_records).where(schema.exercise_records.id === id).execute();
    return result;
  },

  async deleteByIds(ids = []) {
    if (!ids.length) return 0;
    const db = await getMySQLConnection();
    const result = await db.delete(schema.exercise_records).where(schema.exercise_records.id.in(ids)).execute();
    return result;
  },
};

// 运动报告
export const exerciseReports = {
  pruneExpired() {},

  buildFromExerciseRecords(personId, records, options = {}) {
    const jsonDb = require('./db-json');
    return jsonDb.exerciseReports.buildFromExerciseRecords(personId, records, options);
  },

  async createFromExerciseRecords(personId, records, options = {}) {
    const db = await getMySQLConnection();
    const report = this.buildFromExerciseRecords(personId, records, options);
    const result = await db.insert(schema.exercise_reports).values({
      person_id: report.person_id,
      report_no: report.report_no,
      report_title: report.report_title,
      report_summary: report.report_summary,
      activity_level: report.activity_level,
      total_steps: report.total_steps,
      goal_reached_days: report.goal_reached_days,
      active_days: report.active_days,
      low_activity_days: report.low_activity_days,
      peak_day_steps: report.peak_day_steps,
      peak_day_date: report.peak_day_date ? safeDate(report.peak_day_date) : null,
      total_calories: report.total_calories,
      total_distance_km: report.total_distance_km,
      total_active_min: report.total_active_min,
      sample_count: report.sample_count,
      analysis: report.analysis,
      recommendations: safeJsonParse(report.recommendations),
      risk_flags: safeJsonParse(report.risk_flags),
      daily_breakdown: safeJsonParse(report.daily_breakdown),
      report_start: report.report_start ? safeDate(report.report_start) : null,
      report_end: report.report_end ? safeDate(report.report_end) : null,
      generated_by: report.generated_by || 'rules',
      recorded_at: safeDate(report.recorded_at),
      created_at: new Date(),
      expires_at: report.expires_at ? safeDate(report.expires_at) : null,
    }).execute();
    return result;
  },

  async update(reportId, updates) {
    const db = await getMySQLConnection();
    const updateData = { ...updates };
    if (updateData.recommendations) {
      updateData.recommendations = safeJsonParse(updateData.recommendations);
    }
    if (updateData.risk_flags) {
      updateData.risk_flags = safeJsonParse(updateData.risk_flags);
    }
    const result = await db.update(schema.exercise_reports).set(updateData).where(schema.exercise_reports.id === reportId).execute();
    return result;
  },

  async getByPersonId(personId, options = {}) {
    const db = await getMySQLConnection();
    let query = db.select().from(schema.exercise_reports).where(schema.exercise_reports.person_id === personId);
    return await query.orderBy(schema.exercise_reports.recorded_at).execute();
  },

  async getById(id) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.exercise_reports).where(schema.exercise_reports.id === id).limit(1).execute();
    return results[0] || null;
  },

  async delete(id) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.exercise_reports).where(schema.exercise_reports.id === id).execute();
    return result ? 1 : 0;
  },

  async deleteByIds(ids = []) {
    if (!ids.length) return 0;
    const db = await getMySQLConnection();
    const result = await db.delete(schema.exercise_reports).where(schema.exercise_reports.id.in(ids)).execute();
    return result;
  },
};

// 压力情绪记录
export const stressMoodRecords = {
  async insert(records) {
    const db = await getMySQLConnection();
    const insertData = Array.isArray(records) ? records : [records];
    const result = await db.insert(schema.stress_mood_records).values(insertData.map(r => ({
      person_id: r.person_id,
      hrv_mean: r.hrv_mean,
      hrv_sdnn: r.hrv_sdnn,
      hrv_rmssd: r.hrv_rmssd,
      hrv_pnn50: r.hrv_pnn50,
      stress_score: r.stress_score,
      stress_level: r.stress_level,
      mood_state: r.mood_state,
      autonomic_balance: r.autonomic_balance,
      analysis: r.analysis,
      recommendations: r.recommendations,
      heart_rate: r.heart_rate,
      blood_oxygen: r.blood_oxygen,
      recorded_at: safeDate(r.recorded_at),
      created_at: new Date(),
    }))).execute();
    return result;
  },

  async createFromHeartRate(personId, heartRate, recordedAt) {
    // 计算压力分数
    let score = 50;
    if (heartRate < 60) score = 20 + (heartRate / 60) * 20;
    else if (heartRate <= 80) score = 30;
    else if (heartRate <= 100) score = 45;
    else score = Math.min(70 + (heartRate - 100) * 0.8, 100);

    let stressLevel = 'low';
    let moodState = 'calm';
    let autonomicBalance = 'balanced';
    
    if (score < 30) {
      stressLevel = 'low'; moodState = 'calm'; autonomicBalance = 'balanced';
    } else if (score < 50) {
      stressLevel = 'moderate'; moodState = 'neutral'; autonomicBalance = 'balanced';
    } else if (score < 70) {
      stressLevel = 'high'; moodState = 'anxious'; autonomicBalance = 'sympathetic';
    } else {
      stressLevel = 'severe'; moodState = 'stressed'; autonomicBalance = 'sympathetic';
    }
    
    // 生成分析和建议
    let analysis = '心率平稳，心态放松，自主神经平衡良好。';
    let recommendations = '继续保持良好的作息习惯，适量运动，保持心情愉悦。';
    if (stressLevel === 'moderate') {
      analysis = '心率略微偏高，可能存在轻度压力或焦虑。';
      recommendations = '建议进行深呼吸练习，或做一些轻松的伸展运动。';
    } else if (stressLevel === 'high') {
      analysis = '心率偏快，压力水平较高，需要注意放松。';
      recommendations = '建议立即休息，尝试冥想或渐进式肌肉放松练习。';
    } else if (stressLevel === 'severe') {
      analysis = '心率过快！压力水平严重，需要高度关注。';
      recommendations = '请立即停止工作，找一个安静的地方休息，必要时寻求医疗帮助。';
    }

    const record = {
      person_id: personId,
      hrv_mean: Math.max(30, 100 - heartRate),
      hrv_sdnn: Math.max(15, 60 - Math.abs(heartRate - 70)),
      hrv_rmssd: Math.max(10, 45 - Math.abs(heartRate - 70) * 0.5),
      hrv_pnn50: Math.max(5, 25 - Math.abs(heartRate - 70) * 0.3),
      stress_score: score,
      stress_level: stressLevel,
      mood_state: moodState,
      autonomic_balance: autonomicBalance,
      analysis: analysis,
      recommendations: recommendations,
      heart_rate: heartRate,
      blood_oxygen: null,
      recorded_at: safeDate(recordedAt),
      created_at: new Date()
    };

    return await this.insert([record]);
  },

  async getByPersonId(personId, options = {}) {
    const db = await getMySQLConnection();
    let query = db.select().from(schema.stress_mood_records)
      .where(schema.stress_mood_records.person_id === personId);
    
    if (options.limit) {
      query = query.limit(options.limit);
    }
    
    return await query.orderBy(schema.stress_mood_records.recorded_at)
      .execute();
  },

  async deleteByPersonId(personId) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.stress_mood_records).where(schema.stress_mood_records.person_id === personId).execute();
    return result;
  },
};

// 压力情绪报告
export const stressMoodReports = {
  pruneExpired() {},

  buildFromRecords(personId, records, options = {}) {
    const jsonDb = require('./db-json');
    return jsonDb.stressMoodReports.buildFromRecords(personId, records, options);
  },

  async createFromRecords(personId, records, options = {}) {
    const db = await getMySQLConnection();
    const report = this.buildFromRecords(personId, records, options);
    const result = await db.insert(schema.stress_mood_reports).values({
      person_id: report.person_id,
      report_no: report.report_no,
      report_title: report.report_title,
      report_summary: report.report_summary,
      analysis: report.analysis,
      recommendations: safeJsonParse(report.recommendations),
      risk_flags: safeJsonParse(report.risk_flags),
      generated_by: report.generated_by || 'rules',
      recorded_at: safeDate(report.recorded_at),
      created_at: new Date(),
      expires_at: report.expires_at ? safeDate(report.expires_at) : null,
    }).execute();
    return result;
  },

  async update(reportId, updates) {
    const db = await getMySQLConnection();
    const updateData = { ...updates };
    if (updateData.recommendations) {
      updateData.recommendations = safeJsonParse(updateData.recommendations);
    }
    if (updateData.risk_flags) {
      updateData.risk_flags = safeJsonParse(updateData.risk_flags);
    }
    const result = await db.update(schema.stress_mood_reports).set(updateData).where(schema.stress_mood_reports.id === reportId).execute();
    return result;
  },

  async getByPersonId(personId, options = {}) {
    const db = await getMySQLConnection();
    let query = db.select().from(schema.stress_mood_reports).where(schema.stress_mood_reports.person_id === personId);
    return await query.orderBy(schema.stress_mood_reports.recorded_at).execute();
  },

  async getById(id) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.stress_mood_reports).where(schema.stress_mood_reports.id === id).limit(1).execute();
    return results[0] || null;
  },

  async delete(id) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.stress_mood_reports).where(schema.stress_mood_reports.id === id).execute();
    return result ? 1 : 0;
  },

  async deleteByIds(ids = []) {
    if (!ids.length) return 0;
    const db = await getMySQLConnection();
    const result = await db.delete(schema.stress_mood_reports).where(schema.stress_mood_reports.id.in(ids)).execute();
    return result;
  },
};

// 血管评估
export const vascularAssessments = {
  async insert(records) {
    const db = await getMySQLConnection();
    const insertData = Array.isArray(records) ? records : [records];
    const result = await db.insert(schema.vascular_assessments).values(insertData.map(r => ({
      person_id: r.person_id,
      systolic_min: r.systolic_min,
      systolic_max: r.systolic_max,
      diastolic_min: r.diastolic_min,
      diastolic_max: r.diastolic_max,
      systolic_range: r.systolic_range,
      diastolic_range: r.diastolic_range,
      health_score: r.health_score,
      elasticity_level: r.elasticity_level,
      assessment_result: r.assessment_result,
      findings: safeJsonParse(r.findings),
      recommendations: safeJsonParse(r.recommendations),
      bp_measurement_count: r.bp_measurement_count,
      recorded_at: safeDate(r.recorded_at),
      created_at: new Date(),
    }))).execute();
    return result;
  },

  async getByDateRange(personId, startDate, endDate) {
    return this.getByPersonId(personId, { startDate, endDate });
  },

  async delete(id) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.vascular_assessments).where(schema.vascular_assessments.id === id).execute();
    return result;
  },

  async assessFromHealthRecords(personId, assessmentDate) {
    // 这个函数需要处理复杂的评估逻辑，我们暂时只返回 null，或者直接调用 db-json 的实现
    // 为兼容性考虑，暂时返回 null，后续可以完善完整实现
    const jsonDb = require('./db-json');
    return null;
  },

  async getByPersonId(personId, options = {}) {
    const db = await getMySQLConnection();
    let query = db.select().from(schema.vascular_assessments)
      .where(schema.vascular_assessments.person_id === personId);
    
    if (options.startDate) {
      query = query.where(schema.vascular_assessments.recorded_at >= new Date(options.startDate));
    }
    if (options.endDate) {
      query = query.where(schema.vascular_assessments.recorded_at <= new Date(options.endDate));
    }
    
    return await query.orderBy(schema.vascular_assessments.recorded_at).execute();
  },

  async deleteByPersonId(personId) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.vascular_assessments).where(schema.vascular_assessments.person_id === personId).execute();
    return result;
  },
};

// 血管评估报告
export const vascularAssessmentReports = {
  pruneExpired() {},

  buildFromAssessment(personId, assessment, options = {}) {
    const jsonDb = require('./db-json');
    return jsonDb.vascularAssessmentReports.buildFromAssessment(personId, assessment, options);
  },

  async createFromAssessment(personId, assessment, options = {}) {
    const db = await getMySQLConnection();
    const report = this.buildFromAssessment(personId, assessment, options);
    const result = await db.insert(schema.vascular_assessment_reports).values({
      person_id: report.person_id,
      source_vascular_assessment_id: report.source_vascular_assessment_id,
      report_no: report.report_no,
      report_title: report.report_title,
      report_summary: report.report_summary,
      findings: safeJsonParse(report.findings),
      assessment_result: report.assessment_result,
      recommendations: safeJsonParse(report.recommendations),
      risk_flags: safeJsonParse(report.risk_flags),
      generated_by: report.generated_by || 'rules',
      blood_pressure_summary: safeJsonParse(report.blood_pressure_summary),
      recorded_at: safeDate(report.recorded_at),
      created_at: new Date(),
      expires_at: report.expires_at ? safeDate(report.expires_at) : null,
    }).execute();
    return result;
  },

  async update(reportId, updates) {
    const db = await getMySQLConnection();
    const updateData = { ...updates };
    if (updateData.findings) {
      updateData.findings = safeJsonParse(updateData.findings);
    }
    if (updateData.recommendations) {
      updateData.recommendations = safeJsonParse(updateData.recommendations);
    }
    if (updateData.risk_flags) {
      updateData.risk_flags = safeJsonParse(updateData.risk_flags);
    }
    if (updateData.blood_pressure_summary) {
      updateData.blood_pressure_summary = safeJsonParse(updateData.blood_pressure_summary);
    }
    const result = await db.update(schema.vascular_assessment_reports).set(updateData).where(schema.vascular_assessment_reports.id === reportId).execute();
    return result;
  },

  async getByPersonId(personId, options = {}) {
    const db = await getMySQLConnection();
    let query = db.select().from(schema.vascular_assessment_reports).where(schema.vascular_assessment_reports.person_id === personId);
    return await query.orderBy(schema.vascular_assessment_reports.recorded_at).execute();
  },

  async getById(id) {
    const db = await getMySQLConnection();
    const results = await db.select().from(schema.vascular_assessment_reports).where(schema.vascular_assessment_reports.id === id).limit(1).execute();
    return results[0] || null;
  },

  async delete(id) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.vascular_assessment_reports).where(schema.vascular_assessment_reports.id === id).execute();
    return result ? 1 : 0;
  },

  async deleteByPersonId(personId) {
    const db = await getMySQLConnection();
    const result = await db.delete(schema.vascular_assessment_reports).where(schema.vascular_assessment_reports.person_id === personId).execute();
    return result;
  },

  async deleteByIds(ids) {
    if (!ids || !ids.length) return 0;
    const db = await getMySQLConnection();
    const result = await db.delete(schema.vascular_assessment_reports).where(schema.vascular_assessment_reports.id.in(ids)).execute();
    return result;
  },
};

// 阈值配置
export const thresholds = {
  async get(personId = null) {
    const defaultThresholds = {
      heart_rate_min: 55,
      heart_rate_max: 100,
      blood_oxygen_min: 94,
      blood_oxygen_max: 100,
      body_temp_min: 36.0,
      body_temp_max: 37.3,
      steps_goal: 8000,
      sleep_goal_min: 420,
      systolic_bp_max: 140,
      systolic_bp_min: 90,
      diastolic_bp_max: 90,
      diastolic_bp_min: 60
    };

    // 如果指定了personId，返回个人阈值
    if (personId) {
      const db = await getMySQLConnection();
      const results = await db.select().from(schema.threshold_configs)
        .where(schema.threshold_configs.person_id === personId)
        .limit(1)
        .execute();
      
      if (results.length === 0) {
        // 如果个人阈值不存在，创建默认值
        await db.insert(schema.threshold_configs).values({
          person_id: personId,
          ...defaultThresholds,
          created_at: new Date(),
          updated_at: new Date(),
        }).execute();
        return defaultThresholds;
      }
      return results[0];
    }

    // 如果没有指定personId，返回全局阈值（兼容旧代码）
    return defaultThresholds;
  },

  async getByPersonId(personId) {
    return await this.get(personId);
  },

  async update(personId, updates) {
    const db = await getMySQLConnection();
    const existing = await this.getByPersonId(personId);
    
    if (existing) {
      return await db.update(schema.threshold_configs).set({
        ...updates,
        updated_at: new Date(),
      }).where(schema.threshold_configs.person_id === personId).execute();
    } else {
      return await db.insert(schema.threshold_configs).values({
        person_id: personId,
        ...updates,
        created_at: new Date(),
        updated_at: new Date(),
      }).execute();
    }
  },
};

// 兼容别名
export const alarmRecords = alarms;
export const thresholdConfigs = {
  async getByPersonId(personId) {
    return await thresholds.get(personId);
  },
  
  async update(personId, updates) {
    return await thresholds.update(personId, updates);
  }
};

// 清空全部表
export async function truncateAllTables() {
  const db = await getMySQLConnection();
  
  // 按依赖关系顺序清空表
  await db.delete(schema.vascular_assessment_reports).execute();
  await db.delete(schema.vascular_assessments).execute();
  await db.delete(schema.stress_mood_reports).execute();
  await db.delete(schema.stress_mood_records).execute();
  await db.delete(schema.exercise_reports).execute();
  await db.delete(schema.exercise_records).execute();
  await db.delete(schema.sleep_reports).execute();
  await db.delete(schema.sleep_stage_events).execute();
  await db.delete(schema.sleep_sessions).execute();
  await db.delete(schema.sleep_records).execute();
  await db.delete(schema.alarm_records).execute();
  await db.delete(schema.health_records).execute();
  await db.delete(schema.devices).execute();
  await db.delete(schema.users).execute();
  await db.delete(schema.monitored_persons).execute();
  
  // 保留阈值配置
}

// 检查是否有数据
export async function hasData() {
  const db = await getMySQLConnection();
  const [personsResult, healthResult] = await Promise.all([
    db.select().from(schema.monitored_persons).limit(1).execute(),
    db.select().from(schema.health_records).limit(1).execute()
  ]);
  
  return personsResult.length > 0 || healthResult.length > 0;
}

// 导出当前数据库（对于 MySQL 返回空结构）
export function exportDB() {
  return {
    monitored_persons: [],
    users: [],
    devices: [],
    health_records: [],
    alarm_records: [],
    sleep_records: [],
    sleep_sessions: [],
    sleep_stage_events: [],
    sleep_reports: [],
    exercise_records: [],
    exercise_reports: [],
    stress_mood_records: [],
    stress_mood_reports: [],
    vascular_assessments: [],
    vascular_assessment_reports: [],
    thresholds: null
  };
}

// 导出别名，保持向后兼容
export const persons = monitoredPersons;

// 初始化数据库
export function initDB() {
  // MySQL 数据库不需要特别初始化
  console.log('✅ MySQL 数据库已准备好');
}

// 初始化连接
initDB();
