/**
 * JSON 文件数据库 - 开发超级方便
 * 
 * 功能说明：
 * 1. 使用本地JSON文件作为数据库存储
 * 2. 提供简单的CRUD操作接口
 * 3. 支持数据初始化和结构验证
 * 4. 自动管理用户账号和权限
 * 5. 自动清理过期报告数据
 */
import fs from 'fs';
import path from 'path';

/** 数据库文件路径 */
const DB_FILE = path.join(process.cwd(), 'database.json');

/**
 * 数据库初始化结构
 * 定义了所有数据表和初始状态
 */
const initialStructure = {
  /** 用户账号表 */
  users: [],
  /** 监测人员表 */
  monitored_persons: [],
  /** 设备表 */
  devices: [],
  /** 健康记录表 */
  health_records: [],
  /** 报警记录表 */
  alarms: [],
  /** 睡眠记录表 */
  sleep_records: [],
  /** 睡眠会话表 */
  sleep_sessions: [],
  /** 睡眠阶段事件表 */
  sleep_stage_events: [],
  /** 睡眠报告表 */
  sleep_reports: [],
  /** 运动报告表 */
  exercise_reports: [],
  /** 运动记录表 */
  exercise_records: [],
  /** 压力情绪记录表 */
  stress_mood_records: [],
  /** 压力情绪报告表 */
  stress_mood_reports: [],
  /** 血管评估报告表 */
  vascular_assessment_reports: [],
  /** 血管评估表 */
  vascular_assessments: [],
  /** 阈值配置 */
  thresholds: null,
  /** 各表下一个ID分配器 */
  nextIds: {
    users: 1,
    monitored_persons: 1,
    devices: 1,
    health_records: 1,
    alarms: 1,
    sleep_records: 1,
    sleep_sessions: 1,
    sleep_stage_events: 1,
    sleep_reports: 1,
    exercise_reports: 1,
    exercise_records: 1,
    stress_mood_records: 1,
    stress_mood_reports: 1,
    vascular_assessment_reports: 1,
    vascular_assessments: 1
  }
};

/** 内存中的数据库数据 */
let dbData = null;

/**
 * 初始化数据库
 * 功能：
 * 1. 检查数据库文件是否存在
 * 2. 存在则加载，不存在则创建
 * 3. 验证数据结构完整性
 * 4. 自动清理过期数据
 */
/*初始化 JSON 数据库并补齐基础结构*/
export function initDB() {
  if (fs.existsSync(DB_FILE)) {
    try {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      dbData = JSON.parse(data);
      console.log('✅ JSON 数据库已加载');
    } catch (e) {
      console.warn('⚠️ 数据库文件损坏，重建中...');
      dbData = { ...initialStructure };
      saveDB();
    }
  } else {
    dbData = { ...initialStructure };
    saveDB();
    console.log('✅ 新建 JSON 数据库');
  }

  ensureDBShape();
}

/*补齐数据库缺失结构并修正基础数据*/
function ensureDBShape() {
  let changed = false;

  for (const [key, value] of Object.entries(initialStructure)) {
    if (dbData[key] === undefined) {
      dbData[key] = Array.isArray(value)
        ? []
        : value && typeof value === 'object'
          ? { ...value }
          : value;
      changed = true;
    }
  }

  if (!dbData.nextIds) {
    dbData.nextIds = { ...initialStructure.nextIds };
    changed = true;
  } else {
    for (const [key, value] of Object.entries(initialStructure.nextIds)) {
      if (typeof dbData.nextIds[key] !== 'number') {
        dbData.nextIds[key] = value;
        changed = true;
      }
    }
  }

  if (!Array.isArray(dbData.stress_mood_reports)) {
    dbData.stress_mood_reports = [];
    changed = true;
  }

  if (!Array.isArray(dbData.sleep_reports)) {
    dbData.sleep_reports = [];
    changed = true;
  }

  if (!Array.isArray(dbData.sleep_sessions)) {
    dbData.sleep_sessions = [];
    changed = true;
  }

  if (!Array.isArray(dbData.sleep_stage_events)) {
    dbData.sleep_stage_events = [];
    changed = true;
  }

  if (!Array.isArray(dbData.exercise_reports)) {
    dbData.exercise_reports = [];
    changed = true;
  }

  if (!Array.isArray(dbData.vascular_assessment_reports)) {
    dbData.vascular_assessment_reports = [];
    changed = true;
  }

  if (!Array.isArray(dbData.users)) {
    dbData.users = [];
    changed = true;
  }

  const userChanged = ensureUserAccounts();
  if (userChanged) {
    changed = true;
  }

  const alarmIdChanged = ensureUniqueAlarmIds();
  if (alarmIdChanged) {
    changed = true;
  }

  const activeReports = dbData.stress_mood_reports.filter((report) => {
    if (!report?.expires_at) {
      return true;
    }

    return new Date(report.expires_at) > new Date();
  });

  if (activeReports.length !== dbData.stress_mood_reports.length) {
    dbData.stress_mood_reports = activeReports;
    changed = true;
  }

  const activeSleepReports = dbData.sleep_reports.filter((report) => {
    if (!report?.expires_at) {
      return true;
    }

    return new Date(report.expires_at) > new Date();
  });

  if (activeSleepReports.length !== dbData.sleep_reports.length) {
    dbData.sleep_reports = activeSleepReports;
    changed = true;
  }

  const activeExerciseReports = dbData.exercise_reports.filter((report) => {
    if (!report?.expires_at) {
      return true;
    }

    return new Date(report.expires_at) > new Date();
  });

  if (activeExerciseReports.length !== dbData.exercise_reports.length) {
    dbData.exercise_reports = activeExerciseReports;
    changed = true;
  }

  const activeVascularReports = dbData.vascular_assessment_reports.filter((report) => {
    if (!report?.expires_at) {
      return true;
    }

    return new Date(report.expires_at) > new Date();
  });

  if (activeVascularReports.length !== dbData.vascular_assessment_reports.length) {
    dbData.vascular_assessment_reports = activeVascularReports;
    changed = true;
  }

  if (changed) {
    saveDB();
  }
}

/*清理账号基础名，只保留字母数字*/
function sanitizeAccountBase(text, fallback = 'user') {
  const normalized = String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
  return normalized || fallback;
}

/*基于基础名生成下一个可用用户名*/
function getNextAvailableUsername(base) {
  const taken = new Set(dbData.users.map((user) => String(user.username || '').toLowerCase()));
  let candidate = base;
  let suffix = 1;

  while (taken.has(candidate.toLowerCase())) {
    candidate = `${base}${suffix}`;
    suffix += 1;
  }

  return candidate;
}

/*基于基础名生成下一个可用密码*/
function getNextAvailablePassword(base) {
  const taken = new Set(dbData.users.map((user) => String(user.password || '')));
  let candidate = base;
  let suffix = 1;

  while (taken.has(candidate)) {
    candidate = `${base}${suffix}`;
    suffix += 1;
  }

  return candidate;
}

/*确保管理员和监测人员账号自动补齐*/
function ensureUserAccounts() {
  let changed = false;

  const adminExists = dbData.users.some((user) => user.role === 'admin');
  if (!adminExists) {
    dbData.users.push({
      id: getNextId('users'),
      username: 'admin',
      password: 'admin123',
      role: 'admin',
      name: '系统管理员',
      email: 'admin@health.io',
      person_id: null,
      status: 'active',
      created_at: new Date().toISOString(),
    });
    changed = true;
  }

  for (const person of dbData.monitored_persons) {
    const existingUser = dbData.users.find((user) => user.role === 'user' && user.person_id === person.id);
    if (existingUser) {
      if (!existingUser.status) {
        existingUser.status = person.status === 'inactive' ? 'inactive' : 'active';
        changed = true;
      }
      if (!existingUser.name) {
        existingUser.name = person.name;
        changed = true;
      }
      continue;
    }

    const usernameBase = `user${person.id}`;
    const passwordBase = `user${person.id}pass`;
    dbData.users.push({
      id: getNextId('users'),
      username: getNextAvailableUsername(usernameBase),
      password: getNextAvailablePassword(passwordBase),
      role: 'user',
      name: person.name,
      email: null,
      person_id: person.id,
      status: person.status === 'inactive' ? 'inactive' : 'active',
      created_at: new Date().toISOString(),
    });
    changed = true;
  }

  return changed;
}

/**
 * 保存数据库到文件
 * 将内存中的数据库数据写入JSON文件
 */
/*把内存中的数据库内容落盘到 JSON 文件*/
function saveDB() {
  console.log('💾 saveDB 被调用，准备保存到:', DB_FILE);
  fs.writeFileSync(DB_FILE, JSON.stringify(dbData, null, 2), 'utf8');
  console.log('✅ saveDB 保存完成');
}

/*扫描并修复重复的报警主键 ID*/
function ensureUniqueAlarmIds() {
  if (!Array.isArray(dbData.alarms) || dbData.alarms.length === 0) {
    return false;
  }

  let changed = false;
  const usedIds = new Set();

  dbData.alarms = dbData.alarms.map((alarm) => {
    const numericId = Number(alarm?.id);
    if (Number.isFinite(numericId) && !usedIds.has(numericId)) {
      usedIds.add(numericId);
      return alarm;
    }

    changed = true;
    const nextId = getNextId('alarms');
    usedIds.add(nextId);
    return {
      ...alarm,
      id: nextId,
    };
  });

  return changed;
}

/**
 * 获取下一个ID
 * 优先使用nextIds种子，避免批量插入时重复
 * @param {string} table - 表名
 * @returns {number} 下一个可用ID
 */
/*生成指定数据表的下一个可用主键 ID*/
function getNextId(table) {
  let currentMaxId = 0;

  // 从表中找到当前最大的 id
  if (dbData[table] && Array.isArray(dbData[table])) {
    dbData[table].forEach(item => {
      if (item && item.id && Number(item.id) > currentMaxId) {
        currentMaxId = Number(item.id);
      }
    });
  }

  const nextIdSeed = Number(dbData.nextIds?.[table]);
  const id = Math.max(
    currentMaxId + 1,
    Number.isFinite(nextIdSeed) ? nextIdSeed : 1
  );

  if (!dbData.nextIds) {
    dbData.nextIds = {};
  }
  dbData.nextIds[table] = id + 1;

  return id;
}

/**
 * 监测人员表操作对象
 * 提供人员的增删改查功能
 */
/*监测人员表的增删改查入口*/
export const monitoredPersons = {
  /**
   * 新增人员
   * @param {Array<Object>} persons - 人员数据数组
   * @returns {Promise<Array<Object>>} 新增的人员记录
   */
  async insert(persons) {
    if (!persons || persons.length === 0) return;
    const inserted = persons.map(p => ({
      id: getNextId('monitored_persons'),
      name: p.name,
      age: p.age,
      gender: p.gender,
      avatar_url: p.avatar_url || null,
      phone: p.phone || null,
      emergency_contact: p.emergency_contact || null,
      emergency_phone: p.emergency_phone || null,
      status: p.status || 'active',
      created_at: new Date().toISOString()
    }));
    dbData.monitored_persons.push(...inserted);
    saveDB();
    return inserted;
  },
  
  /**
   * 获取所有活跃人员
   * @returns {Promise<Array<Object>>} 活跃人员列表
   */
  async getAllActive() {
    return dbData.monitored_persons.filter(p => p.status === 'active');
  },
  
  /**
   * 根据ID获取人员
   * @param {number} id - 人员ID
   * @returns {Promise<Object|null>} 人员对象或null
   */
  async getById(id) {
    return dbData.monitored_persons.find(p => p.id === id) || null;
  },

  /**
   * 更新人员信息
   * @param {number} id - 人员ID
   * @param {Object} updates - 更新数据
   * @returns {Promise<Object|null>} 更新后的人员对象
   */
  async update(id, updates) {
    const idx = dbData.monitored_persons.findIndex(p => p.id === id);
    if (idx === -1) {
      return null;
    }

    dbData.monitored_persons[idx] = {
      ...dbData.monitored_persons[idx],
      ...updates,
    };
    saveDB();
    return dbData.monitored_persons[idx];
  },

  /**
   * 删除人员（软删除，设置为inactive）
   * @param {number} id - 人员ID
   * @returns {Promise<number>} 删除数量（1或0）
   */
  async delete(id) {
    const idx = dbData.monitored_persons.findIndex(p => p.id === id);
    if (idx === -1) {
      return 0;
    }

    await healthRecords.deleteByPersonId(id);
    await alarms.deleteByPersonId(id);
    await sleepRecords.deleteByPersonId(id);
    await sleepSessions.deleteByPersonId(id);
    await sleepStageEvents.deleteByPersonId(id);
    await sleepReports.deleteByPersonId(id);
    await exerciseReports.deleteByPersonId(id);
    await exerciseRecords.deleteByPersonId(id);
    await stressMoodRecords.deleteByPersonId(id);
    await stressMoodReports.deleteByPersonId(id);
    await vascularAssessmentReports.deleteAllByPersonId(id);
    await users.deleteByPersonId(id);

    dbData.monitored_persons[idx] = {
      ...dbData.monitored_persons[idx],
      status: 'inactive',
    };

    dbData.devices = dbData.devices.map((device) => (
      device.person_id === id
        ? { ...device, person_id: null }
        : device
    ));

    saveDB();
    return 1;
  }
};

/**
 * 用户表操作对象
 * 提供用户账号的增删改查和认证功能
 */
/*用户账号表的增删改查和登录入口*/
export const users = {
  /**
   * 获取所有用户
   * @returns {Promise<Array<Object>>} 用户列表
   */
  async getAll() {
    return dbData.users;
  },

  /**
   * 根据ID获取用户
   * @param {number} id - 用户ID
   * @returns {Promise<Object|null>} 用户对象或null
   */
  async getById(id) {
    return dbData.users.find((user) => user.id === id) || null;
  },

  /**
   * 根据人员ID获取用户
   * @param {number} personId - 人员ID
   * @returns {Promise<Object|null>} 用户对象或null
   */
  async getByPersonId(personId) {
    return dbData.users.find((user) => user.role === 'user' && user.person_id === personId) || null;
  },

  /**
   * 根据用户名获取用户
   * @param {string} username - 用户名
   * @returns {Promise<Object|null>} 用户对象或null
   */
  async getByUsername(username) {
    return dbData.users.find((user) => String(user.username).toLowerCase() === String(username).toLowerCase()) || null;
  },

  /**
   * 检查用户名是否已被占用
   * @param {string} username - 用户名
   * @param {number|null} excludeId - 排除的用户ID
   * @returns {Promise<boolean>} 是否被占用
   */
  async isUsernameTaken(username, excludeId = null) {
    return dbData.users.some((user) => user.id !== excludeId && String(user.username).toLowerCase() === String(username).toLowerCase());
  },

  /**
   * 检查密码是否已被占用
   * @param {string} password - 密码
   * @param {number|null} excludeId - 排除的用户ID
   * @returns {Promise<boolean>} 是否被占用
   */
  async isPasswordTaken(password, excludeId = null) {
    return dbData.users.some((user) => user.id !== excludeId && String(user.password) === String(password));
  },

  /**
   * 新增用户
   * @param {Object} userData - 用户数据
   * @returns {Promise<Object>} 新增的用户记录
   */
  async insert(userData) {
    const record = {
      id: getNextId('users'),
      username: userData.username,
      password: userData.password,
      role: userData.role || 'user',
      name: userData.name || '',
      email: userData.email || null,
      person_id: userData.person_id ?? null,
      status: userData.status || 'active',
      created_at: new Date().toISOString(),
    };
    dbData.users.push(record);
    saveDB();
    return record;
  },

  /**
   * 更新用户信息
   * @param {number} id - 用户ID
   * @param {Object} updates - 更新数据
   * @returns {Promise<Object|null>} 更新后的用户对象
   */
  async update(id, updates) {
    const idx = dbData.users.findIndex((user) => user.id === id);
    if (idx === -1) {
      return null;
    }

    dbData.users[idx] = {
      ...dbData.users[idx],
      ...updates,
    };
    saveDB();
    return dbData.users[idx];
  },

  /**
   * 根据人员ID删除用户
   * @param {number} personId - 人员ID
   * @returns {Promise<number>} 删除的用户数量
   */
  async deleteByPersonId(personId) {
    const beforeLen = dbData.users.length;
    dbData.users = dbData.users.filter((user) => !(user.role === 'user' && user.person_id === personId));
    saveDB();
    return beforeLen - dbData.users.length;
  },

  /**
   * 用户登录认证
   * @param {string} username - 用户名
   * @param {string} password - 密码
   * @returns {Promise<Object|null>} 认证成功返回用户信息，失败返回null
   */
  async authenticate(username, password) {
    const user = dbData.users.find((item) => (
      String(item.username).toLowerCase() === String(username).toLowerCase()
      && String(item.password) === String(password)
      && item.status === 'active'
    )) || null;

    if (!user) {
      return null;
    }

    return {
      id: user.id,
      username: user.username,
      email: user.email || null,
      role: user.role,
      name: user.name,
      personId: user.role === 'user' ? user.person_id ?? undefined : undefined,
    };
  },
};

/**
 * 设备表操作对象
 * 提供设备的增删改查和统计功能
 */
/*设备表的增删改查和统计入口*/
export const devices = {
  /**
   * 新增设备
   * @param {Array<Object>} deviceData - 设备数据数组
   * @returns {Promise<Array<Object>>} 新增的设备记录
   */
  async insert(deviceData) {
    if (!deviceData || deviceData.length === 0) return;
    const inserted = deviceData.map(d => ({
      id: getNextId('devices'),
      name: d.name || d.model || '未命名设备',
      model: d.model,
      firmware_version: d.firmware_version || null,
      battery_level: d.battery_level,
      status: d.status,
      person_id: d.person_id ?? null,
      last_sync_at: d.last_sync_at || null,
      created_at: new Date().toISOString()
    }));
    dbData.devices.push(...inserted);
    saveDB();
    return inserted;
  },
  
  /**
   * 获取设备统计数据
   * @param {number} id - 设备ID
   * @returns {Object} 设备统计信息
   */
  getStatsById(id) {
    const healthRecords = dbData.health_records.filter((record) => record.device_id === id);
    const alarms = dbData.alarms.filter((alarm) => alarm.device_id === id);
    const latestHealthRecord = healthRecords.sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at))[0] || null;
    const latestAlarm = alarms.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0] || null;

    return {
      health_record_count: healthRecords.length,
      alarm_count: alarms.length,
      unacknowledged_alarm_count: alarms.filter((alarm) => !alarm.is_acknowledged).length,
      latest_health_record_at: latestHealthRecord?.recorded_at || null,
      latest_alarm_at: latestAlarm?.created_at || null,
    };
  },

  /**
   * 获取设备绑定摘要信息
   * @param {Array<number>} ids - 设备ID数组
   * @returns {Object} 绑定摘要信息
   */
  getBindingSummaryByIds(ids = []) {
    const idSet = new Set(ids);
    const targets = dbData.devices.filter((device) => idSet.has(device.id));
    const bindingNames = Array.from(new Set(
      targets
        .map((device) => dbData.monitored_persons.find((person) => person.id === device.person_id)?.name || null)
        .filter(Boolean)
    ));

    return {
      device_count: targets.length,
      binding_names: bindingNames,
      bound_device_count: targets.filter((device) => device.person_id !== null).length,
    };
  },

  /**
   * 获取所有设备及其关联人员信息
   * @returns {Promise<Array<Object>>} 设备列表（含人员信息）
   */
  async getAllWithPersons() {
    return dbData.devices.map(d => {
      const normalizedPersonId = d.person_id ?? null;
      const person = dbData.monitored_persons.find(p => p.id === normalizedPersonId) || null;
      const stats = this.getStatsById(d.id);

      return {
        ...d,
        person_id: normalizedPersonId,
        name: d.name || d.model || '未命名设备',
        person_name: person?.name || null,
        monitored_persons: person ? { name: person.name } : null,
        stats,
      };
    });
  },
  
  /**
   * 根据人员ID获取设备列表
   * @param {number} personId - 人员ID
   * @returns {Promise<Array<Object>>} 设备列表
   */
  async getByPersonId(personId) {
    return dbData.devices.filter(d => d.person_id === personId);
  },

  /**
   * 根据ID获取设备
   * @param {number} id - 设备ID
   * @returns {Promise<Object|null>} 设备对象或null
   */
  async getById(id) {
    return dbData.devices.find((device) => device.id === id) || null;
  },

  /**
   * 获取设备详细信息（含健康记录和报警）
   * @param {number} id - 设备ID
   * @param {Object} options - 查询选项
   * @returns {Promise<Object|null>} 设备详细信息
   */
  async getDetailById(id, options = {}) {
    const device = await this.getById(id);
    if (!device) {
      return null;
    }

    const healthPage = Math.max(1, options.healthPage || 1);
    const healthPageSize = Math.max(1, options.healthPageSize || 5);
    const alarmPage = Math.max(1, options.alarmPage || 1);
    const alarmPageSize = Math.max(1, options.alarmPageSize || 5);
    const healthRecords = dbData.health_records
      .filter((record) => record.device_id === id)
      .sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at));
    const alarms = dbData.alarms
      .filter((alarm) => alarm.device_id === id)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const normalizedPersonId = device.person_id ?? null;
    const person = dbData.monitored_persons.find((item) => item.id === normalizedPersonId) || null;
    return {
      ...device,
      person_id: normalizedPersonId,
      name: device.name || device.model || '未命名设备',
      person_name: person?.name || null,
      monitored_persons: person ? { name: person.name } : null,
      stats: this.getStatsById(id),
      recent_health_records: healthRecords.slice((healthPage - 1) * healthPageSize, healthPage * healthPageSize),
      recent_alarms: alarms.slice((alarmPage - 1) * alarmPageSize, alarmPage * alarmPageSize),
      health_pagination: {
        page: healthPage,
        page_size: healthPageSize,
        total: healthRecords.length,
        total_pages: Math.max(1, Math.ceil(healthRecords.length / healthPageSize)),
      },
      alarm_pagination: {
        page: alarmPage,
        page_size: alarmPageSize,
        total: alarms.length,
        total_pages: Math.max(1, Math.ceil(alarms.length / alarmPageSize)),
      },
    };
  },

  /**
   * 删除设备
   * @param {number} id - 设备ID
   * @returns {Promise<number>} 删除数量（0或1）
   */
  async delete(id) {
    const beforeLen = dbData.devices.length;
    dbData.devices = dbData.devices.filter((device) => device.id !== id);

    if (beforeLen === dbData.devices.length) {
      return 0;
    }

    dbData.health_records = dbData.health_records.map((record) => (
      record.device_id === id
        ? { ...record, device_id: null }
        : record
    ));

    dbData.alarms = dbData.alarms.map((alarm) => (
      alarm.device_id === id
        ? { ...alarm, device_id: null }
        : alarm
    ));

    saveDB();
    return 1;
  },

  /**
   * 批量删除设备
   * @param {Array<number>} ids - 设备ID数组
   * @returns {Promise<number>} 删除数量
   */
  async deleteByIds(ids = []) {
    if (!Array.isArray(ids) || ids.length === 0) {
      return 0;
    }

    const idSet = new Set(ids);
    const beforeLen = dbData.devices.length;
    dbData.devices = dbData.devices.filter((device) => !idSet.has(device.id));

    const deletedCount = beforeLen - dbData.devices.length;
    if (deletedCount === 0) {
      return 0;
    }

    dbData.health_records = dbData.health_records.map((record) => (
      idSet.has(record.device_id)
        ? { ...record, device_id: null }
        : record
    ));

    dbData.alarms = dbData.alarms.map((alarm) => (
      idSet.has(alarm.device_id)
        ? { ...alarm, device_id: null }
        : alarm
    ));

    saveDB();
    return deletedCount;
  },
  
  /**
   * 更新设备信息
   * @param {number} id - 设备ID
   * @param {Object} updates - 更新数据
   */
  async update(id, updates) {
    const idx = dbData.devices.findIndex(d => d.id === id);
    if (idx !== -1) {
      dbData.devices[idx] = {
        ...dbData.devices[idx],
        ...updates,
        name: updates.name || dbData.devices[idx].name || dbData.devices[idx].model || '未命名设备',
      };
      saveDB();
    }
  },

  /**
   * 批量更新设备
   * @param {Array<number>} ids - 设备ID数组
   * @param {Object} updates - 更新数据
   * @returns {Promise<number>} 更新数量
   */
  async updateByIds(ids = [], updates = {}) {
    if (!Array.isArray(ids) || ids.length === 0) {
      return 0;
    }

    const idSet = new Set(ids);
    let changedCount = 0;

    dbData.devices = dbData.devices.map((device) => {
      if (!idSet.has(device.id)) {
        return device;
      }

      changedCount += 1;
      return {
        ...device,
        ...updates,
        name: updates.name || device.name || device.model || '未命名设备',
      };
    });

    if (changedCount > 0) {
      saveDB();
    }

    return changedCount;
  }
};

/**
 * 健康记录表操作对象
 * 提供健康记录的增删改查功能
 */
/*健康记录表的写入查询入口*/
export const healthRecords = {
  /**
   * 新增健康记录
   * @param {Array<Object>} records - 健康记录数据数组
   * @returns {Promise<Array<Object>>} 新增的健康记录
   */
  async insert(records) {
    if (!records || records.length === 0) return;
    const inserted = records.map(r => ({
      id: getNextId('health_records'),
      person_id: r.person_id,
      device_id: r.device_id ?? null,
      heart_rate: r.heart_rate ?? null,
      blood_oxygen: r.blood_oxygen ?? null,
      systolic_bp: r.systolic_bp ?? null,
      diastolic_bp: r.diastolic_bp ?? null,
      body_temp: r.body_temp ?? null,
      steps: r.steps ?? null,
      recorded_at: r.recorded_at || new Date().toISOString(),
      created_at: new Date().toISOString()
    }));
    dbData.health_records.push(...inserted);
    saveDB();
    return inserted;
  },
  
  /**
   * 根据人员ID获取健康记录
   * @param {number} personId - 人员ID
   * @param {Object} options - 查询选项
   * @returns {Promise<Array<Object>>} 健康记录列表
   */
  async getByPersonId(personId, options = {}) {
    const startDate = options.startDate || options.start || null;
    const endDate = options.endDate || options.end || null;

    let records = dbData.health_records.filter(r => r.person_id === personId);

    if (options.type === 'heart_rate') {
      records = records.filter(r => r.heart_rate !== null);
    } else if (options.type === 'blood_pressure') {
      records = records.filter(r => r.systolic_bp !== null && r.diastolic_bp !== null);
    } else if (options.type === 'blood_oxygen') {
      records = records.filter(r => r.blood_oxygen !== null);
    } else if (options.type === 'body_temp') {
      records = records.filter(r => r.body_temp !== null);
    }

    if (startDate) {
      records = records.filter(r => new Date(r.recorded_at) >= new Date(startDate));
    }
    if (endDate) {
      records = records.filter(r => new Date(r.recorded_at) <= new Date(endDate));
    }
    if (options.limit) {
      records = records.slice(-options.limit);
    }
    return records.sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at));
  },
  
  /**
   * 根据人员ID删除健康记录
   * @param {number} personId - 人员ID
   * @returns {Promise<number>} 删除的记录数
   */
  async deleteByPersonId(personId) {
    const beforeLen = dbData.health_records.length;
    dbData.health_records = dbData.health_records.filter(r => r.person_id !== personId);
    saveDB();
    return beforeLen - dbData.health_records.length;
  },
  
  /**
   * 获取人员最新的健康记录
   * @param {number} personId - 人员ID
   * @returns {Promise<Object|null>} 最新健康记录
   */
  async getLatestByPersonId(personId) {
    const now = new Date();
    const nowISO = now.toISOString(); // 使用ISO字符串进行时间比较
    
    const records = dbData.health_records
      .filter(r => r.person_id === personId && r.recorded_at <= nowISO)
      .sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at));
    
    // 发送调试日志
    try {
      await fetch('http://localhost:9321/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'get_latest_by_person_id',
          level: 'info',
          message: `getLatestByPersonId查询: person_id=${personId}`,
          data: {
            personId,
            totalRecords: dbData.health_records.length,
            filteredRecords: records.length,
            latestRecord: records[0] ? {
              id: records[0].id,
              recorded_at: records[0].recorded_at,
              heart_rate: records[0].heart_rate
            } : null,
            sampleRecords: records.slice(0, 3).map(r => ({
              id: r.id,
              recorded_at: r.recorded_at,
              heart_rate: r.heart_rate
            })),
            now: nowISO,
            filterCondition: `recorded_at <= ${nowISO}`
          }
        })
      });
    } catch (err) {
      console.warn('调试日志发送失败:', err.message);
    }
    
    return records[0] || null;
  },
  
  /**
   * 获取人员最新的血压记录
   * @param {number} personId - 人员ID
   * @returns {Promise<Object|null>} 最新血压记录
   */
  async getLatestBloodPressureByPersonId(personId) {
    const nowISO = new Date().toISOString();
    const records = dbData.health_records
      .filter(
        r =>
          r.person_id === personId &&
          r.systolic_bp !== null &&
          r.diastolic_bp !== null &&
          r.recorded_at <= nowISO
      )
      .sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at));
    return records[0] || null;
  },
  
  /**
   * 获取人员今日步数
   * @param {number} personId - 人员ID
   * @returns {Promise<number>} 今日步数
   */
  async getTodaySteps(personId) {
    const today = new Date().toISOString().split('T')[0];
    const records = dbData.health_records.filter(r => {
      if (r.person_id !== personId || r.steps === null) return false;
      return r.recorded_at && r.recorded_at.startsWith(today);
    });
    return records.reduce((sum, r) => sum + (r.steps || 0), 0);
  },
  
  /**
   * 获取人员24小时内心率数据
   * @param {number} personId - 人员ID
   * @returns {Promise<Array<Object>>} 心率数据列表
   */
  async get24hHeartRate(personId) {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return dbData.health_records
      .filter(r => r.person_id === personId && r.heart_rate !== null && new Date(r.recorded_at) >= oneDayAgo)
      .sort((a, b) => new Date(a.recorded_at) - new Date(b.recorded_at));
  },
  
  /**
   * 获取人员24小时内血压数据
   * @param {number} personId - 人员ID
   * @returns {Promise<Array<Object>>} 血压数据列表
   */
  async get24hBloodPressure(personId) {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const now = new Date();
    return dbData.health_records
      .filter(
        r =>
          r.person_id === personId &&
          r.systolic_bp !== null &&
          r.diastolic_bp !== null &&
          new Date(r.recorded_at) >= oneDayAgo &&
          new Date(r.recorded_at) <= now
      )
      .sort((a, b) => new Date(a.recorded_at) - new Date(b.recorded_at));
  }
};

/**
 * 报警记录表操作对象
 * 提供报警的增删改查和确认功能
 */
/*报警记录表的写入查询和确认入口*/
export const alarms = {
  /**
   * 新增报警
   * @param {Array<Object>} alarmData - 报警数据数组
   * @returns {Promise<Array<Object>>} 新增的报警记录
   */
  async insert(alarmData) {
    if (!alarmData || alarmData.length === 0) return;
    const inserted = alarmData.map(a => ({
      id: getNextId('alarms'),
      person_id: a.person_id,
      device_id: a.device_id ?? null,
      alarm_type: a.alarm_type,
      alarm_level: a.alarm_level,
      message: a.message,
      value: a.value ?? null,
      threshold: a.threshold ?? null,
      is_acknowledged: false,
      acknowledged_at: null,
      acknowledged_by: null,
      created_at: a.created_at || new Date().toISOString()
    }));
    dbData.alarms.push(...inserted);
    saveDB();
    return inserted;
  },
  
  /**
   * 获取所有报警
   * @param {Object} options - 查询选项
   * @returns {Promise<Array<Object>>} 报警列表
   */
  async getAll(options = {}) {
    let records = [...dbData.alarms];
    if (options.acknowledged === false) {
      records = records.filter(a => !a.is_acknowledged);
    }
    if (options.limit) {
      records = records.slice(0, options.limit);
    }
    return records.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },
  
  /**
   * 根据人员ID获取报警
   * @param {number} personId - 人员ID
   * @param {Object} options - 查询选项
   * @returns {Promise<Array<Object>>} 报警列表
   */
  async getByPersonId(personId, options = {}) {
    let records = dbData.alarms.filter(a => a.person_id === personId);
    if (options.acknowledged === false) {
      records = records.filter(a => !a.is_acknowledged);
    }
    if (options.limit) {
      records = records.slice(0, options.limit);
    }
    return records.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },
  
  /**
   * 获取人员未确认报警数量
   * @param {number} personId - 人员ID
   * @returns {Promise<number>} 未确认报警数量
   */
  async getUnacknowledgedCountByPersonId(personId) {
    return dbData.alarms.filter(a => a.person_id === personId && !a.is_acknowledged).length;
  },
  
  /**
   * 确认单个报警
   * @param {number} id - 报警ID
   * @param {string} acknowledgedBy - 确认人
   */
  async acknowledge(id, acknowledgedBy) {
    const idx = dbData.alarms.findIndex(a => a.id === id);
    if (idx !== -1) {
      dbData.alarms[idx] = {
        ...dbData.alarms[idx],
        is_acknowledged: true,
        acknowledged_at: new Date().toISOString(),
        acknowledged_by: acknowledgedBy
      };
      saveDB();
    }
  },

  /**
   * 确认所有报警
   * @param {string} acknowledgedBy - 确认人
   * @returns {Promise<number>} 更新的数量
   */
  async acknowledgeAll(acknowledgedBy) {
    let updatedCount = 0;

    dbData.alarms = dbData.alarms.map((alarm) => {
      if (alarm.is_acknowledged) {
        return alarm;
      }

      updatedCount += 1;
      return {
        ...alarm,
        is_acknowledged: true,
        acknowledged_at: new Date().toISOString(),
        acknowledged_by: acknowledgedBy,
      };
    });

    if (updatedCount > 0) {
      saveDB();
    }

    return updatedCount;
  },

  /**
   * 确认指定人员的所有报警
   * @param {number} personId - 人员ID
   * @param {string} acknowledgedBy - 确认人
   * @returns {Promise<number>} 更新的数量
   */
  async acknowledgeAllByPersonId(personId, acknowledgedBy) {
    let updatedCount = 0;

    dbData.alarms = dbData.alarms.map((alarm) => {
      if (alarm.person_id !== personId || alarm.is_acknowledged) {
        return alarm;
      }

      updatedCount += 1;
      return {
        ...alarm,
        is_acknowledged: true,
        acknowledged_at: new Date().toISOString(),
        acknowledged_by: acknowledgedBy,
      };
    });

    if (updatedCount > 0) {
      saveDB();
    }

    return updatedCount;
  },
  
  /**
   * 根据人员ID删除报警
   * @param {number} personId - 人员ID
   * @returns {Promise<number>} 删除的报警数
   */
  async deleteByPersonId(personId) {
    const beforeLen = dbData.alarms.length;
    dbData.alarms = dbData.alarms.filter(a => a.person_id !== personId);
    saveDB();
    return beforeLen - dbData.alarms.length;
  },
  
  /**
   * 统计人员未确认报警数量
   * @param {number} personId - 人员ID
   * @returns {Promise<number>} 未确认报警数量
   */
  async countUnacknowledged(personId) {
    return dbData.alarms.filter(a => a.person_id === personId && !a.is_acknowledged).length;
  }
};

/**
 * 睡眠记录表操作对象
 * 提供睡眠记录的增删改查功能
 */
/*睡眠记录表的写入查询入口*/
export const sleepRecords = {
  /**
   * 新增睡眠记录
   * @param {Array<Object>} records - 睡眠记录数据数组
   * @returns {Promise<Array<Object>>} 新增的睡眠记录
   */
  async insert(records) {
    if (!records || records.length === 0) return;
    const inserted = records.map(r => ({
      id: getNextId('sleep_records'),
      person_id: r.person_id,
      source_sleep_session_id: r.source_sleep_session_id || null,
      start_time: r.start_time,
      end_time: r.end_time,
      deep_sleep_min: r.deep_sleep_min,
      light_sleep_min: r.light_sleep_min,
      rem_sleep_min: r.rem_sleep_min,
      awake_min: r.awake_min,
      score: r.score,
      source_scenario: r.source_scenario || null,
      recorded_at: r.recorded_at || new Date().toISOString(),
      created_at: new Date().toISOString()
    }));
    dbData.sleep_records.push(...inserted);
    saveDB();
    return inserted;
  },
  
  /**
   * 获取人员最新的睡眠记录
   * @param {number} personId - 人员ID
   * @returns {Promise<Object|null>} 最新睡眠记录
   */
  async getLatestByPersonId(personId) {
    const records = dbData.sleep_records.filter(r => r.person_id === personId);
    return records.sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at))[0] || null;
  },
  
  /**
   * 根据人员ID获取睡眠记录
   * @param {number} personId - 人员ID
   * @param {Object|number} options - 查询选项或限制数量
   * @returns {Promise<Array<Object>>} 睡眠记录列表
   */
  async getByPersonId(personId, options = {}) {
    const limit = typeof options === 'number' ? options : options.limit ?? 30;
    let records = dbData.sleep_records.filter(r => r.person_id === personId);

    if (typeof options === 'object') {
      if (options.startDate) {
        records = records.filter((r) => new Date(r.recorded_at) >= new Date(options.startDate));
      }
      if (options.endDate) {
        records = records.filter((r) => new Date(r.recorded_at) <= new Date(options.endDate));
      }
      if (options.scoreLevel) {
        records = records.filter((r) => {
          if (options.scoreLevel === 'excellent') return r.score >= 85;
          if (options.scoreLevel === 'good') return r.score >= 75 && r.score < 85;
          if (options.scoreLevel === 'fair') return r.score >= 60 && r.score < 75;
          if (options.scoreLevel === 'poor') return r.score < 60;
          return true;
        });
      }
    }

    return records.sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at)).slice(0, limit);
  },
  
  /**
   * 根据人员ID删除睡眠记录
   * @param {number} personId - 人员ID
   * @returns {Promise<number>} 删除的记录数
   */
  async deleteByPersonId(personId) {
    const beforeLen = dbData.sleep_records.length;
    dbData.sleep_records = dbData.sleep_records.filter(r => r.person_id !== personId);
    saveDB();
    return beforeLen - dbData.sleep_records.length;
  },

  /**
   * 删除单个睡眠记录
   * @param {number} id - 记录ID
   * @returns {Promise<number>} 删除的记录数（0或1）
   */
  async delete(id) {
    const beforeLen = dbData.sleep_records.length;
    dbData.sleep_records = dbData.sleep_records.filter(r => r.id !== id);
    saveDB();
    return beforeLen - dbData.sleep_records.length;
  },

  /**
   * 批量删除睡眠记录
   * @param {Array<number>} ids - 记录ID数组
   * @returns {Promise<number>} 删除的记录数
   */
  async deleteByIds(ids = []) {
    if (!Array.isArray(ids) || ids.length === 0) {
      return 0;
    }

    const idSet = new Set(ids);
    const beforeLen = dbData.sleep_records.length;
    dbData.sleep_records = dbData.sleep_records.filter((record) => !idSet.has(record.id));
    saveDB();
    return beforeLen - dbData.sleep_records.length;
  },
  
  /**
   * 获取人员最新的睡眠记录
   * @param {number} personId - 人员ID
   * @returns {Promise<Object|null>} 最新睡眠记录
   */
  async getLatest(personId) {
    const records = dbData.sleep_records
      .filter(r => r.person_id === personId)
      .sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at));
    return records[0] || null;
  }
};

/**
 * 睡眠会话表操作对象
 * 提供睡眠会话的增删改查功能
 */
/*睡眠会话表的创建更新入口*/
export const sleepSessions = {
  /**
   * 创建睡眠会话
   * @param {Object} session - 会话数据
   * @returns {Promise<Object>} 创建的会话记录
   */
  async create(session) {
    const record = {
      id: getNextId('sleep_sessions'),
      person_id: session.person_id,
      scenario: session.scenario,
      status: session.status || 'active',
      demo_mode: Boolean(session.demo_mode),
      planned_epochs: session.planned_epochs,
      completed_epochs: session.completed_epochs || 0,
      epoch_minutes: session.epoch_minutes,
      session_start_time: session.session_start_time,
      session_end_time: session.session_end_time,
      current_stage: session.current_stage || null,
      stage_plan: Array.isArray(session.stage_plan) ? session.stage_plan : [],
      report_generated: Boolean(session.report_generated),
      source_scenario: session.source_scenario || session.scenario || null,
      recorded_at: session.recorded_at || new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    dbData.sleep_sessions.push(record);
    saveDB();
    return record;
  },

  /**
   * 获取人员进行中的睡眠会话
   * @param {number} personId - 人员ID
   * @returns {Promise<Object|null>} 进行中的会话
   */
  async getActiveByPersonId(personId) {
    const sessions = dbData.sleep_sessions
      .filter((session) => session.person_id === personId && session.status === 'active')
      .sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at));
    return sessions[0] || null;
  },

  /**
   * 获取人员最新的睡眠会话
   * @param {number} personId - 人员ID
   * @returns {Promise<Object|null>} 最新的会话
   */
  async getLatestByPersonId(personId) {
    const sessions = dbData.sleep_sessions
      .filter((session) => session.person_id === personId)
      .sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at));
    return sessions[0] || null;
  },

  /**
   * 根据ID获取睡眠会话
   * @param {number} id - 会话ID
   * @returns {Promise<Object|null>} 会话对象
   */
  async getById(id) {
    return dbData.sleep_sessions.find((session) => session.id === id) || null;
  },

  /**
   * 更新睡眠会话
   * @param {number} id - 会话ID
   * @param {Object} updates - 更新数据
   * @returns {Promise<Object|null>} 更新后的会话
   */
  async update(id, updates) {
    const idx = dbData.sleep_sessions.findIndex((session) => session.id === id);
    if (idx === -1) {
      return null;
    }

    dbData.sleep_sessions[idx] = {
      ...dbData.sleep_sessions[idx],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    saveDB();
    return dbData.sleep_sessions[idx];
  },

  /**
   * 根据人员ID删除睡眠会话
   * @param {number} personId - 人员ID
   * @returns {Promise<number>} 删除的会话数
   */
  async deleteByPersonId(personId) {
    const sessionIds = dbData.sleep_sessions
      .filter((session) => session.person_id === personId)
      .map((session) => session.id);

    const beforeLen = dbData.sleep_sessions.length;
    dbData.sleep_sessions = dbData.sleep_sessions.filter((session) => session.person_id !== personId);

    if (sessionIds.length > 0) {
      const sessionIdSet = new Set(sessionIds);
      dbData.sleep_stage_events = dbData.sleep_stage_events.filter((event) => !sessionIdSet.has(event.session_id));
    }

    saveDB();
    return beforeLen - dbData.sleep_sessions.length;
  },
};

/**
 * 睡眠阶段事件表操作对象
 * 提供睡眠阶段事件的增删改查功能
 */
/*睡眠阶段事件表的写入查询入口*/
export const sleepStageEvents = {
  /**
   * 新增睡眠阶段事件
   * @param {Array<Object>} events - 事件数据数组
   * @returns {Promise<Array<Object>>} 新增的事件
   */
  async insert(events) {
    if (!events || events.length === 0) return [];

    const inserted = events.map((event) => ({
      id: getNextId('sleep_stage_events'),
      session_id: event.session_id,
      person_id: event.person_id,
      epoch_index: event.epoch_index,
      stage: event.stage,
      simulated_at: event.simulated_at,
      heart_rate: event.heart_rate ?? null,
      blood_oxygen: event.blood_oxygen ?? null,
      body_temp: event.body_temp ?? null,
      movement_level: event.movement_level ?? null,
      respiratory_rate: event.respiratory_rate ?? null,
      recorded_at: event.recorded_at || new Date().toISOString(),
      created_at: new Date().toISOString(),
    }));

    dbData.sleep_stage_events.push(...inserted);
    saveDB();
    return inserted;
  },

  /**
   * 根据会话ID获取事件
   * @param {number} sessionId - 会话ID
   * @returns {Promise<Array<Object>>} 事件列表
   */
  async getBySessionId(sessionId) {
    return dbData.sleep_stage_events
      .filter((event) => event.session_id === sessionId)
      .sort((a, b) => a.epoch_index - b.epoch_index);
  },

  /**
   * 根据会话ID删除事件
   * @param {number} sessionId - 会话ID
   * @returns {Promise<number>} 删除的事件数
   */
  async deleteBySessionId(sessionId) {
    const beforeLen = dbData.sleep_stage_events.length;
    dbData.sleep_stage_events = dbData.sleep_stage_events.filter((event) => event.session_id !== sessionId);
    saveDB();
    return beforeLen - dbData.sleep_stage_events.length;
  },

  /**
   * 根据人员ID删除事件
   * @param {number} personId - 人员ID
   * @returns {Promise<number>} 删除的事件数
   */
  async deleteByPersonId(personId) {
    const beforeLen = dbData.sleep_stage_events.length;
    dbData.sleep_stage_events = dbData.sleep_stage_events.filter((event) => event.person_id !== personId);
    saveDB();
    return beforeLen - dbData.sleep_stage_events.length;
  },
};

/**
 * 睡眠报告表操作对象
 * 提供睡眠报告的增删改查功能
 */
/*睡眠分析报告的生成和查询入口*/
export const sleepReports = {
  /**
   * 清理过期的报告
   */
  pruneExpired() {
    const before = dbData.sleep_reports.length;
    dbData.sleep_reports = dbData.sleep_reports.filter((report) => {
      if (!report?.expires_at) {
        return true;
      }

      return new Date(report.expires_at) > new Date();
    });

    if (dbData.sleep_reports.length !== before) {
      saveDB();
    }
  },

  /**
   * 从睡眠记录构建报告
   * @param {number} personId - 人员ID
   * @param {Object} sleepRecord - 睡眠记录
   * @param {Object} options - 选项
   * @returns {Object} 报告对象
   */
  buildFromSleepRecord(personId, sleepRecord, options = {}) {
    if (!sleepRecord) {
      throw new Error('缺少可用于生成报告的睡眠记录');
    }

    const totalMinutes =
      sleepRecord.deep_sleep_min +
      sleepRecord.light_sleep_min +
      sleepRecord.rem_sleep_min +
      sleepRecord.awake_min;
    const asleepMinutes = totalMinutes - sleepRecord.awake_min;
    const deepRatio = asleepMinutes > 0 ? Math.round((sleepRecord.deep_sleep_min / asleepMinutes) * 100) : 0;
    const remRatio = asleepMinutes > 0 ? Math.round((sleepRecord.rem_sleep_min / asleepMinutes) * 100) : 0;
    const awakeRatio = totalMinutes > 0 ? Math.round((sleepRecord.awake_min / totalMinutes) * 100) : 0;

    let sleepLevel = 'poor';
    if (sleepRecord.score >= 85) sleepLevel = 'excellent';
    else if (sleepRecord.score >= 75) sleepLevel = 'good';
    else if (sleepRecord.score >= 60) sleepLevel = 'fair';

    const riskFlags = [];
    if (sleepRecord.awake_min >= 60) {
      riskFlags.push('夜间清醒时间偏长');
    }
    if (deepRatio < 18) {
      riskFlags.push('深睡比例偏低');
    }
    if (asleepMinutes < 360) {
      riskFlags.push('总睡眠时长不足');
    }
    if (sleepRecord.score < 60) {
      riskFlags.push('睡眠评分处于较差区间');
    }

    const recommendations = [];
    if (sleepLevel === 'excellent') {
      recommendations.push('继续保持当前作息节奏，维持稳定的入睡与起床时间。');
      recommendations.push('可通过轻量运动和规律晒太阳进一步稳定睡眠节律。');
    } else if (sleepLevel === 'good') {
      recommendations.push('总体睡眠表现良好，建议继续维持规律作息并减少睡前刺激。');
      recommendations.push('保持卧室安静和黑暗环境，有助于继续提升睡眠连续性。');
    } else if (sleepLevel === 'fair') {
      recommendations.push('建议提前放下电子设备，睡前 30 分钟进入放松状态。');
      recommendations.push('减少晚间咖啡因和重口饮食，提升深睡比例。');
    } else {
      recommendations.push('建议优先改善睡眠时长和夜间觉醒情况，连续观察近 1 周睡眠变化。');
      recommendations.push('如持续出现睡眠差、白天疲劳或频繁夜醒，建议进一步咨询医生。');
    }

    if (deepRatio < 18) {
      recommendations.push('深睡偏少，建议增加白天活动量并避免过晚运动。');
    }
    if (awakeRatio >= 15) {
      recommendations.push('夜间清醒占比较高，建议优化卧室温度与光线，并减少睡前饮水。');
    }

    const reportCreatedAt = options.generatedAt || new Date().toISOString();
    const expiresAt = new Date(new Date(reportCreatedAt).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const reportId = getNextId('sleep_reports');
    const reportNo = `SLR-${new Date(reportCreatedAt).toISOString().slice(0, 10).replace(/-/g, '')}-${String(reportId).padStart(4, '0')}`;
    const summary = `本次报告基于 ${new Date(sleepRecord.start_time).toLocaleDateString('zh-CN')} 的睡眠记录生成，总睡眠时长 ${Math.round(totalMinutes / 60)} 小时，评分 ${sleepRecord.score} 分，判定为${sleepLevel === 'excellent' ? '优秀' : sleepLevel === 'good' ? '良好' : sleepLevel === 'fair' ? '一般' : '较差'}。`;

    return {
      id: reportId,
      person_id: personId,
      source_sleep_record_id: sleepRecord.id,
      report_no: reportNo,
      report_title: '睡眠分析报告',
      report_summary: summary,
      score: sleepRecord.score,
      sleep_level: sleepLevel,
      start_time: sleepRecord.start_time,
      end_time: sleepRecord.end_time,
      deep_sleep_min: sleepRecord.deep_sleep_min,
      light_sleep_min: sleepRecord.light_sleep_min,
      rem_sleep_min: sleepRecord.rem_sleep_min,
      awake_min: sleepRecord.awake_min,
      total_sleep_min: totalMinutes,
      deep_sleep_ratio: deepRatio,
      rem_sleep_ratio: remRatio,
      awake_ratio: awakeRatio,
      analysis:
        sleepLevel === 'excellent'
          ? '睡眠结构均衡，夜间恢复质量较好。'
          : sleepLevel === 'good'
            ? '整体睡眠质量较稳定，但仍有少量可优化空间。'
            : sleepLevel === 'fair'
              ? '睡眠连续性或睡眠结构存在轻度不足，需要进一步优化。'
              : '睡眠质量较差，建议尽快关注夜间觉醒与睡眠时长问题。',
      recommendations,
      risk_flags: riskFlags,
      recorded_at: reportCreatedAt,
      created_at: reportCreatedAt,
      expires_at: expiresAt,
      generated_by: options.generatedBy || 'rules',
    };
  },

  async createFromSleepRecord(personId, sleepRecord, options = {}) {
    this.pruneExpired();
    const report = this.buildFromSleepRecord(personId, sleepRecord, options);
    dbData.sleep_reports.push(report);
    saveDB();
    return report;
  },

  async update(reportId, updates) {
    const idx = dbData.sleep_reports.findIndex((report) => report.id === reportId);
    if (idx !== -1) {
      dbData.sleep_reports[idx] = { ...dbData.sleep_reports[idx], ...updates };
      saveDB();
      return dbData.sleep_reports[idx];
    }
    return null;
  },

  async getByPersonId(personId, options = {}) {
    this.pruneExpired();

    let records = dbData.sleep_reports.filter((report) => report.person_id === personId);

    if (options.sleepLevel) {
      records = records.filter((report) => report.sleep_level === options.sleepLevel);
    }
    if (options.generatedBy) {
      records = records.filter((report) => report.generated_by === options.generatedBy);
    }
    if (options.startDate) {
      records = records.filter((report) => new Date(report.recorded_at) >= new Date(options.startDate));
    }
    if (options.endDate) {
      records = records.filter((report) => new Date(report.recorded_at) <= new Date(options.endDate));
    }
    if (options.limit) {
      records = records.slice(-options.limit);
    }

    return records.sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at));
  },

  async getById(id) {
    this.pruneExpired();
    return dbData.sleep_reports.find((report) => report.id === id) || null;
  },

  async delete(id) {
    const idx = dbData.sleep_reports.findIndex((report) => report.id === id);
    if (idx !== -1) {
      dbData.sleep_reports.splice(idx, 1);
      saveDB();
    }
  },

  async deleteByPersonId(personId) {
    const beforeLen = dbData.sleep_reports.length;
    dbData.sleep_reports = dbData.sleep_reports.filter((report) => report.person_id !== personId);
    saveDB();
    return beforeLen - dbData.sleep_reports.length;
  },
};

/*运动分析报告的生成和查询入口*/
export const exerciseReports = {
  pruneExpired() {
    const before = dbData.exercise_reports.length;
    dbData.exercise_reports = dbData.exercise_reports.filter((report) => {
      if (!report?.expires_at) {
        return true;
      }

      return new Date(report.expires_at) > new Date();
    });

    if (dbData.exercise_reports.length !== before) {
      saveDB();
    }
  },

  buildFromHealthRecords(personId, healthRecords, options = {}) {
    const validRecords = healthRecords
      .filter((record) => typeof record.steps === 'number' && record.steps > 0)
      .sort((a, b) => new Date(a.recorded_at) - new Date(b.recorded_at));

    if (validRecords.length === 0) {
      throw new Error('缺少可用于生成报告的运动数据');
    }

    const reportCreatedAt = options.generatedAt || new Date().toISOString();
    const reportStart = options.reportStart || validRecords[0].recorded_at;
    const reportEnd = options.reportEnd || validRecords[validRecords.length - 1].recorded_at;
    const goalSteps = Number(options.goalSteps ?? dbData.thresholds?.steps_goal ?? 8000);
    const startDate = new Date(reportStart);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(reportEnd);
    endDate.setHours(0, 0, 0, 0);

    const dailyMap = new Map();
    for (let cursor = new Date(startDate); cursor <= endDate; cursor.setDate(cursor.getDate() + 1)) {
      const key = cursor.toISOString().split('T')[0];
      dailyMap.set(key, 0);
    }

    for (const record of validRecords) {
      const key = new Date(record.recorded_at).toISOString().split('T')[0];
      if (!dailyMap.has(key)) {
        dailyMap.set(key, 0);
      }
      dailyMap.set(key, dailyMap.get(key) + record.steps);
    }

    const dailyBreakdown = Array.from(dailyMap.entries()).map(([date, steps]) => ({
      date,
      label: new Date(date).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' }),
      steps,
      goal_reached: steps >= goalSteps,
    }));

    const dayCount = dailyBreakdown.length || 1;
    const totalSteps = dailyBreakdown.reduce((sum, item) => sum + item.steps, 0);
    const avgDailySteps = Math.round(totalSteps / dayCount);
    const goalReachedDays = dailyBreakdown.filter((item) => item.goal_reached).length;
    const activeDays = dailyBreakdown.filter((item) => item.steps >= 3000).length;
    const lowActivityDays = dailyBreakdown.filter((item) => item.steps < Math.round(goalSteps * 0.4)).length;
    const peakDay = dailyBreakdown.reduce((max, item) => (item.steps > max.steps ? item : max), dailyBreakdown[0]);
    const totalCalories = Math.round(totalSteps * 0.04);
    const totalDistanceKm = Number((totalSteps * 0.7 / 1000).toFixed(1));
    const totalActiveMin = Math.round(totalSteps / 100);

    let activityLevel = 'low';
    if (avgDailySteps >= goalSteps * 1.1) activityLevel = 'excellent';
    else if (avgDailySteps >= goalSteps * 0.85) activityLevel = 'good';
    else if (avgDailySteps >= goalSteps * 0.6) activityLevel = 'fair';

    const activityLevelLabel =
      activityLevel === 'excellent'
        ? '优秀'
        : activityLevel === 'good'
          ? '良好'
          : activityLevel === 'fair'
            ? '一般'
            : '偏低';

    const riskFlags = [];
    if (avgDailySteps < goalSteps * 0.6) {
      riskFlags.push('平均步数明显低于目标');
    }
    if (goalReachedDays <= Math.max(1, Math.floor(dayCount / 4))) {
      riskFlags.push('目标达成天数偏少');
    }
    if (lowActivityDays >= Math.max(2, Math.ceil(dayCount / 3))) {
      riskFlags.push('多日处于低活动状态');
    }

    const recommendations = [];
    if (activityLevel === 'excellent') {
      recommendations.push('运动表现优秀，建议继续保持规律步行与轻中强度结合的活动节奏。');
      recommendations.push('可适当加入拉伸和力量训练，进一步提升整体运动质量。');
    } else if (activityLevel === 'good') {
      recommendations.push('整体活动量较好，建议继续保持当前节奏，并争取提高稳定达标天数。');
      recommendations.push('可在久坐时段增加短时步行，帮助进一步提升日均步数。');
    } else if (activityLevel === 'fair') {
      recommendations.push('当前活动量中等，建议增加日常步行频次，逐步接近每日目标步数。');
      recommendations.push('可设定固定散步时段，如饭后 20 到 30 分钟，提升连续性。');
    } else {
      recommendations.push('近期运动量偏低，建议优先从日常步行开始，循序渐进提升活动量。');
      recommendations.push('可将每日目标拆分到上午、下午和晚间，减少一次性完成的压力。');
    }

    if (lowActivityDays > 0) {
      recommendations.push('低活动日较多，建议减少久坐时间，每小时至少起身活动一次。');
    }
    if (goalReachedDays === 0) {
      recommendations.push('当前周期尚未达到目标，建议先从接近目标的 70% 开始逐步提升。');
    }

    const expiresAt = new Date(new Date(reportCreatedAt).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const reportId = getNextId('exercise_reports');
    const reportNo = `EXR-${new Date(reportCreatedAt).toISOString().slice(0, 10).replace(/-/g, '')}-${String(reportId).padStart(4, '0')}`;

    return {
      id: reportId,
      person_id: personId,
      report_no: reportNo,
      report_title: '运动追踪分析报告',
      report_summary: `本次报告基于 ${dayCount} 天运动数据生成，累计步数 ${totalSteps.toLocaleString()} 步，日均 ${avgDailySteps.toLocaleString()} 步，运动状态评估为${activityLevelLabel}。`,
      activity_level: activityLevel,
      goal_steps: goalSteps,
      total_steps: totalSteps,
      avg_daily_steps: avgDailySteps,
      goal_reached_days: goalReachedDays,
      active_days: activeDays,
      low_activity_days: lowActivityDays,
      peak_day_steps: peakDay.steps,
      peak_day_date: peakDay.date,
      total_calories: totalCalories,
      total_distance_km: totalDistanceKm,
      total_active_min: totalActiveMin,
      sample_count: validRecords.length,
      analysis:
        activityLevel === 'excellent'
          ? '近期运动积极性较高，日常活动量充足，目标完成度稳定。'
          : activityLevel === 'good'
            ? '整体活动情况良好，已经形成一定运动规律，但仍有进一步提升空间。'
            : activityLevel === 'fair'
              ? '运动量处于中等水平，活动连续性和目标完成率仍需加强。'
              : '近期整体活动量偏低，建议尽快建立稳定的日常运动习惯。',
      recommendations,
      risk_flags: riskFlags,
      daily_breakdown: dailyBreakdown,
      report_start: reportStart,
      report_end: reportEnd,
      recorded_at: reportCreatedAt,
      created_at: reportCreatedAt,
      expires_at: expiresAt,
    };
  },

  async createFromHealthRecords(personId, healthRecords, options = {}) {
    this.pruneExpired();
    const report = this.buildFromHealthRecords(personId, healthRecords, options);
    dbData.exercise_reports.push(report);
    saveDB();
    return report;
  },

  async getByPersonId(personId, options = {}) {
    this.pruneExpired();

    let records = dbData.exercise_reports.filter((report) => report.person_id === personId);

    if (options.activityLevel) {
      records = records.filter((report) => report.activity_level === options.activityLevel);
    }
    if (options.startDate) {
      records = records.filter((report) => new Date(report.recorded_at) >= new Date(options.startDate));
    }
    if (options.endDate) {
      records = records.filter((report) => new Date(report.recorded_at) <= new Date(options.endDate));
    }
    if (options.limit) {
      records = records.slice(-options.limit);
    }

    return records.sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at));
  },

  async getById(id) {
    this.pruneExpired();
    return dbData.exercise_reports.find((report) => report.id === id) || null;
  },

  async delete(id) {
    const idx = dbData.exercise_reports.findIndex((report) => report.id === id);
    if (idx !== -1) {
      dbData.exercise_reports.splice(idx, 1);
      saveDB();
    }
  },

  async deleteByPersonId(personId) {
    const beforeLen = dbData.exercise_reports.length;
    dbData.exercise_reports = dbData.exercise_reports.filter((report) => report.person_id !== personId);
    saveDB();
    return beforeLen - dbData.exercise_reports.length;
  },
};

/*压力情绪记录的生成和查询入口*/
export const stressMoodRecords = {
  calculateFromHeartRate(heartRate) {
    let score = 50;
    if (heartRate < 60) score = 30 + (heartRate / 60) * 20;
    else if (heartRate <= 80) score = 25;
    else if (heartRate <= 100) score = 45;
    else score = Math.min(70 + (heartRate - 100) * 0.8, 100);
    return Math.round(score);
  },
  
  getStressAnalysisAndRecommendations(score, level, heartRate) {
    let analysis = '';
    let recommendations = '';
    switch (level) {
      case 'low':
        analysis = '心率平稳，心态放松，自主神经平衡良好。';
        recommendations = '继续保持良好的作息习惯，适量运动，保持心情愉悦。';
        break;
      case 'moderate':
        analysis = '心率略微偏高，可能存在轻度压力或焦虑。';
        recommendations = '建议进行深呼吸练习，或做一些轻松的伸展运动。';
        break;
      case 'high':
        analysis = '心率偏快，压力水平较高，需要注意放松。';
        recommendations = '建议立即休息，尝试冥想或渐进式肌肉放松练习。';
        break;
      case 'severe':
        analysis = '心率过快！压力水平严重，需要高度关注。';
        recommendations = '请立即停止工作，找一个安静的地方休息，必要时寻求医疗帮助。';
        break;
    }
    return { analysis, recommendations };
  },
  
  async createFromHeartRate(personId, heartRate, recordedAt) {
    const score = this.calculateFromHeartRate(heartRate);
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
    
    const { analysis, recommendations } = this.getStressAnalysisAndRecommendations(score, stressLevel, heartRate);
    
    const record = {
      id: getNextId('stress_mood_records'),
      person_id: personId,
      hrv_mean: Math.max(30, 100 - heartRate),
      hrv_sdnn: Math.max(15, 60 - Math.abs(heartRate - 70)),
      hrv_rmssd: Math.max(10, 45 - Math.abs(heartRate - 70) * 0.5),
      hrv_pnn50: Math.max(5, 25 - Math.abs(heartRate - 70) * 0.3),
      stress_score: score,
      stress_level: stressLevel,
      mood_state: moodState,
      autonomic_balance: autonomicBalance,
      analysis,
      recommendations,
      recorded_at: recordedAt || new Date().toISOString(),
      created_at: new Date().toISOString()
    };
    
    dbData.stress_mood_records.push(record);
    saveDB();
    return record;
  },
  
  async insert(records) {
    if (!records || records.length === 0) return;
    const inserted = records.map(r => ({
      id: getNextId('stress_mood_records'),
      person_id: r.person_id,
      hrv_mean: r.hrv_mean || null,
      hrv_sdnn: r.hrv_sdnn || null,
      hrv_rmssd: r.hrv_rmssd || null,
      hrv_pnn50: r.hrv_pnn50 || null,
      stress_score: r.stress_score,
      stress_level: r.stress_level,
      mood_state: r.mood_state,
      autonomic_balance: r.autonomic_balance,
      analysis: r.analysis,
      recommendations: r.recommendations,
      recorded_at: r.recorded_at,
      created_at: new Date().toISOString()
    }));
    dbData.stress_mood_records.push(...inserted);
    saveDB();
    return inserted;
  },
  
  async getByPersonId(personId, options = {}) {
    let records = dbData.stress_mood_records.filter(r => r.person_id === personId);
    if (options.startDate) {
      records = records.filter(r => new Date(r.recorded_at) >= new Date(options.startDate));
    }
    if (options.endDate) {
      records = records.filter(r => new Date(r.recorded_at) <= new Date(options.endDate));
    }
    if (options.limit) {
      records = records.slice(-options.limit);
    }
    return records.sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at));
  },
  
  async delete(id) {
    const idx = dbData.stress_mood_records.findIndex(r => r.id === id);
    if (idx !== -1) {
      dbData.stress_mood_records.splice(idx, 1);
      saveDB();
    }
  },
  
  async deleteByPersonId(personId) {
    const beforeLen = dbData.stress_mood_records.length;
    dbData.stress_mood_records = dbData.stress_mood_records.filter(r => r.person_id !== personId);
    saveDB();
    return beforeLen - dbData.stress_mood_records.length;
  }
};

/*压力情绪报告的生成和查询入口*/
export const stressMoodReports = {
  pruneExpired() {
    const before = dbData.stress_mood_reports.length;
    dbData.stress_mood_reports = dbData.stress_mood_reports.filter((report) => {
      if (!report?.expires_at) {
        return true;
      }

      return new Date(report.expires_at) > new Date();
    });

    if (dbData.stress_mood_reports.length !== before) {
      saveDB();
    }
  },

  buildFromHeartRateRecords(personId, heartRateRecords, options = {}) {
    const validRecords = heartRateRecords
      .filter((record) => typeof record.heart_rate === 'number')
      .sort((a, b) => new Date(a.recorded_at) - new Date(b.recorded_at));

    if (validRecords.length === 0) {
      throw new Error('缺少可用于生成报告的心率数据');
    }

    const heartRates = validRecords.map((record) => record.heart_rate);
    const latestHeartRate = heartRates[heartRates.length - 1];
    const avgHeartRate = Math.round(heartRates.reduce((sum, value) => sum + value, 0) / heartRates.length);
    const minHeartRate = Math.min(...heartRates);
    const maxHeartRate = Math.max(...heartRates);
    const heartRateRange = maxHeartRate - minHeartRate;

    const scoreSamples = heartRates.map((heartRate) => stressMoodRecords.calculateFromHeartRate(heartRate));
    const avgScore = Math.round(scoreSamples.reduce((sum, value) => sum + value, 0) / scoreSamples.length);
    const latestScore = stressMoodRecords.calculateFromHeartRate(latestHeartRate);
    const peakScore = Math.max(...scoreSamples);
    const stressScore = Math.round(avgScore * 0.55 + latestScore * 0.2 + peakScore * 0.25);

    let stressLevel = 'low';
    let moodState = 'calm';
    let autonomicBalance = 'balanced';

    if (stressScore < 30) {
      stressLevel = 'low';
      moodState = 'calm';
      autonomicBalance = 'balanced';
    } else if (stressScore < 50) {
      stressLevel = 'moderate';
      moodState = 'neutral';
      autonomicBalance = 'balanced';
    } else if (stressScore < 70) {
      stressLevel = 'high';
      moodState = 'anxious';
      autonomicBalance = 'sympathetic';
    } else {
      stressLevel = 'severe';
      moodState = 'stressed';
      autonomicBalance = 'hyper_aroused';
    }

    const averageDeviation =
      heartRates.reduce((sum, value) => sum + Math.abs(value - avgHeartRate), 0) / heartRates.length;
    const hrvMean = Math.max(20, Math.round(95 - avgHeartRate + averageDeviation * 0.8));
    const hrvSdnn = Math.max(12, Math.round(58 - heartRateRange * 0.45 + averageDeviation));
    const hrvRmssd = Math.max(10, Math.round(42 - heartRateRange * 0.3 + averageDeviation * 0.8));
    const hrvPnn50 = Math.max(3, Number((22 - heartRateRange * 0.18 + averageDeviation * 0.35).toFixed(1)));

    const { analysis } = stressMoodRecords.getStressAnalysisAndRecommendations(stressScore, stressLevel, latestHeartRate);
    const riskFlags = [];

    if (maxHeartRate >= 100) {
      riskFlags.push('报告周期内存在高心率峰值');
    }
    if (heartRateRange >= 25) {
      riskFlags.push('心率波动幅度较大');
    }
    if (hrvMean <= 28) {
      riskFlags.push('HRV 偏低，提示恢复状态一般');
    }
    if (stressLevel === 'severe') {
      riskFlags.push('压力等级达到严重区间');
    } else if (stressLevel === 'high') {
      riskFlags.push('压力等级处于偏高区间');
    }

    const recommendations = [];
    if (stressLevel === 'low') {
      recommendations.push('维持当前作息节奏，继续保持规律运动和稳定睡眠。');
      recommendations.push('可通过散步、拉伸等轻活动巩固当前恢复状态。');
    } else if (stressLevel === 'moderate') {
      recommendations.push('建议安排 10 到 15 分钟深呼吸或放松训练，降低精神负荷。');
      recommendations.push('减少连续久坐和高强度脑力工作，适当增加间歇活动。');
    } else if (stressLevel === 'high') {
      recommendations.push('建议尽快安排休息，暂停高压任务，并进行呼吸放松或短时冥想。');
      recommendations.push('优先保证睡眠时长，避免咖啡因和情绪刺激继续放大压力反应。');
    } else {
      recommendations.push('建议立即休息并远离高压环境，如持续不适请及时联系家人或医护人员。');
      recommendations.push('后续需重点观察连续 24 小时心率与睡眠恢复情况。');
    }

    if (hrvMean <= 28) {
      recommendations.push('近期恢复能力偏弱，建议减少高强度训练和熬夜。');
    }
    if (heartRateRange >= 25) {
      recommendations.push('心率波动较明显，建议结合血压和睡眠情况做连续观察。');
    }

    const reportCreatedAt = options.generatedAt || new Date().toISOString();
    const reportStart = options.reportStart || validRecords[0].recorded_at;
    const reportEnd = options.reportEnd || validRecords[validRecords.length - 1].recorded_at;
    const expiresAt = new Date(new Date(reportCreatedAt).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const reportId = getNextId('stress_mood_reports');
    const reportNo = `SMR-${new Date(reportCreatedAt).toISOString().slice(0, 10).replace(/-/g, '')}-${String(reportId).padStart(4, '0')}`;
    const summary = `本次报告基于 ${validRecords.length} 条心率数据生成，平均心率 ${avgHeartRate} bpm，最高 ${maxHeartRate} bpm，综合压力评分 ${stressScore} 分，判定为${stressLevel === 'low' ? '低压力' : stressLevel === 'moderate' ? '中等压力' : stressLevel === 'high' ? '高压力' : '严重压力'}。`;

    return {
      id: reportId,
      person_id: personId,
      report_no: reportNo,
      report_title: '压力与情绪分析报告',
      report_summary: summary,
      stress_score: stressScore,
      stress_level: stressLevel,
      mood_state: moodState,
      autonomic_balance: autonomicBalance,
      avg_heart_rate: avgHeartRate,
      latest_heart_rate: latestHeartRate,
      min_heart_rate: minHeartRate,
      max_heart_rate: maxHeartRate,
      sample_count: validRecords.length,
      hrv_mean: hrvMean,
      hrv_sdnn: hrvSdnn,
      hrv_rmssd: hrvRmssd,
      hrv_pnn50: hrvPnn50,
      analysis,
      recommendations,
      risk_flags: riskFlags,
      report_start: reportStart,
      report_end: reportEnd,
      generated_from: 'heart_rate',
      recorded_at: reportCreatedAt,
      created_at: reportCreatedAt,
      expires_at: expiresAt,
      generated_by: options.generatedBy || 'rules',
    };
  },

  async createFromHeartRateRecords(personId, heartRateRecords, options = {}) {
    this.pruneExpired();
    const report = this.buildFromHeartRateRecords(personId, heartRateRecords, options);
    dbData.stress_mood_reports.push(report);
    saveDB();
    return report;
  },

  async update(reportId, updates) {
    const idx = dbData.stress_mood_reports.findIndex((report) => report.id === reportId);
    if (idx !== -1) {
      dbData.stress_mood_reports[idx] = { ...dbData.stress_mood_reports[idx], ...updates };
      saveDB();
      return dbData.stress_mood_reports[idx];
    }
    return null;
  },

  async getByPersonId(personId, options = {}) {
    this.pruneExpired();

    let records = dbData.stress_mood_reports.filter((report) => report.person_id === personId);

    if (options.stressLevel) {
      records = records.filter((report) => report.stress_level === options.stressLevel);
    }
    if (options.generatedBy) {
      records = records.filter((report) => report.generated_by === options.generatedBy);
    }
    if (options.startDate) {
      records = records.filter((report) => new Date(report.recorded_at) >= new Date(options.startDate));
    }
    if (options.endDate) {
      records = records.filter((report) => new Date(report.recorded_at) <= new Date(options.endDate));
    }
    if (options.limit) {
      records = records.slice(-options.limit);
    }

    return records.sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at));
  },

  async getById(id) {
    this.pruneExpired();
    return dbData.stress_mood_reports.find((report) => report.id === id) || null;
  },

  async delete(id) {
    const idx = dbData.stress_mood_reports.findIndex((report) => report.id === id);
    if (idx !== -1) {
      dbData.stress_mood_reports.splice(idx, 1);
      saveDB();
    }
  },

  async deleteByPersonId(personId) {
    const beforeLen = dbData.stress_mood_reports.length;
    dbData.stress_mood_reports = dbData.stress_mood_reports.filter((report) => report.person_id !== personId);
    saveDB();
    return beforeLen - dbData.stress_mood_reports.length;
  }
};

/*血管评估结果的计算和查询入口*/
export const vascularAssessments = {
  calculateFromBloodPressures(bpReadings) {
    // 首先对血压数据进行清洗和异常值过滤
    const validReadings = bpReadings
      .map(r => ({ 
        systolic: r.systolic_bp, 
        diastolic: r.diastolic_bp,
        recorded_at: r.recorded_at
      }))
      .filter(r => 
        r.systolic && r.diastolic && 
        r.systolic >= 60 && r.systolic <= 200 && // 合理的血压范围
        r.diastolic >= 40 && r.diastolic <= 120
      );

    if (validReadings.length < 3) return null;
    
    // 获取所有收缩压和舒张压值
    const systolicValues = validReadings.map(r => r.systolic).sort((a, b) => a - b);
    const diastolicValues = validReadings.map(r => r.diastolic).sort((a, b) => a - b);
    
    // 对极差计算使用 IQR（四分位距）方法，过滤掉异常值
    const getFilteredRange = (values) => {
      if (values.length < 4) {
        return {
          min: Math.min(...values),
          max: Math.max(...values)
        };
      }
      
      // 计算四分位数
      const q1Index = Math.floor(values.length * 0.25);
      const q3Index = Math.floor(values.length * 0.75);
      const q1 = values[q1Index];
      const q3 = values[q3Index];
      const iqr = q3 - q1;
      
      // 定义异常值边界
      const lowerBound = q1 - 1.5 * iqr;
      const upperBound = q3 + 1.5 * iqr;
      
      // 过滤掉异常值后重新计算范围
      const filtered = values.filter(v => v >= lowerBound && v <= upperBound);
      if (filtered.length < 2) {
        return { min: Math.min(...values), max: Math.max(...values) };
      }
      
      return {
        min: Math.min(...filtered),
        max: Math.max(...filtered)
      };
    };
    
    const systolicRangeData = getFilteredRange(systolicValues);
    const diastolicRangeData = getFilteredRange(diastolicValues);
    
    const maxSystolic = systolicRangeData.max;
    const minSystolic = systolicRangeData.min;
    const maxDiastolic = diastolicRangeData.max;
    const minDiastolic = diastolicRangeData.min;
    
    const systolicRange = maxSystolic - minSystolic;
    const diastolicRange = maxDiastolic - minDiastolic;
    
    // 更合理的评分计算逻辑
    // 理想：收缩压极差 <= 20, 舒张压极差 <= 15
    let score = 100;
    
    // 降低惩罚权重，避免因为少量异常数据导致分数骤降
    const systolicPenalty = Math.max(0, (systolicRange - 20) * 0.6);
    const diastolicPenalty = Math.max(0, (diastolicRange - 15) * 0.8);
    
    score -= systolicPenalty;
    score -= diastolicPenalty;
    
    // 额外的阶梯惩罚（更温和）
    const systolicExtraPenalty = 
      systolicRange > 60 ? 8 :
      systolicRange > 50 ? 5 :
      systolicRange > 40 ? 3 :
      systolicRange > 30 ? 2 : 0;
      
    const diastolicExtraPenalty = 
      diastolicRange > 40 ? 8 :
      diastolicRange > 35 ? 5 :
      diastolicRange > 30 ? 3 :
      diastolicRange > 20 ? 2 : 0;
    
    score -= systolicExtraPenalty;
    score -= diastolicExtraPenalty;
    
    // 设置最低分为 30，避免出现 0 分这种极端情况
    score = Math.max(30, Math.min(100, Math.round(score)));
    
    let elasticityLevel = 'excellent';
    if (score >= 90) elasticityLevel = 'excellent';
    else if (score >= 75) elasticityLevel = 'good';
    else if (score >= 55) elasticityLevel = 'fair';
    else if (score >= 35) elasticityLevel = 'poor';
    else elasticityLevel = 'danger';
    
    let findings = '血管弹性良好，血压波动处于理想范围。';
    let recommendations = '继续保持低盐饮食、规律作息和适量运动，按计划监测血压。';
    
    if (elasticityLevel === 'good') {
      findings = '血管弹性总体良好，但已出现轻度血压波动，建议持续观察。';
      recommendations = '保持规律监测，控制盐分与精制糖摄入，避免熬夜和情绪波动。';
    } else if (elasticityLevel === 'fair') {
      findings = '血压波动偏大，提示血管顺应性开始下降，需要尽早干预。';
      recommendations = '建议减少高盐高脂饮食，增加有氧运动，保证睡眠，并连续观察近1到2周血压变化。';
    } else if (elasticityLevel === 'poor') {
      findings = '血压波动明显，血管弹性较差，存在进一步硬化风险。';
      recommendations = '请严格控制饮食与体重，减少烟酒和精神压力，尽快进行更系统的心血管评估。';
    } else if (elasticityLevel === 'danger') {
      findings = '血压波动严重异常，血管弹性风险高，应尽快进一步检查。';
      recommendations = '建议尽快就医评估动态血压、血脂和血管功能，必要时在医生指导下进行干预。';
    }
    
    return {
      systolic_max: maxSystolic,
      systolic_min: minSystolic,
      systolic_range: systolicRange,
      diastolic_max: maxDiastolic,
      diastolic_min: minDiastolic,
      diastolic_range: diastolicRange,
      health_score: score,
      elasticity_level: elasticityLevel,
      assessment_result: findings,
      findings,
      recommendations,
      bp_measurement_count: validReadings.length
    };
  },

  async assessFromHealthRecords(personId, assessmentDate) {
    const datePrefix = new Date(assessmentDate).toISOString().split('T')[0];
    const bpReadings = dbData.health_records.filter((record) => (
      record.person_id === personId &&
      record.systolic_bp !== null &&
      record.diastolic_bp !== null &&
      typeof record.recorded_at === 'string' &&
      record.recorded_at.startsWith(datePrefix)
    ));

    const result = this.calculateFromBloodPressures(bpReadings);
    if (!result) return null;

    const record = {
      id: getNextId('vascular_assessments'),
      person_id: personId,
      assessment_date: datePrefix,
      systolic_max: result.systolic_max,
      systolic_min: result.systolic_min,
      systolic_range: result.systolic_range,
      diastolic_max: result.diastolic_max,
      diastolic_min: result.diastolic_min,
      diastolic_range: result.diastolic_range,
      health_score: result.health_score,
      elasticity_level: result.elasticity_level,
      assessment_result: result.assessment_result,
      findings: result.findings,
      recommendations: result.recommendations,
      bp_measurement_count: result.bp_measurement_count,
      recorded_at: new Date(`${datePrefix}T00:00:00.000Z`).toISOString(),
      created_at: new Date().toISOString()
    };

    dbData.vascular_assessments.push(record);
    saveDB();
    return record;
  },
  
  async createFromBloodPressures(personId, bpReadings, recordedAt) {
    const result = this.calculateFromBloodPressures(bpReadings);
    if (!result) return null;
    
    const record = {
      id: getNextId('vascular_assessments'),
      person_id: personId,
      systolic_range: result.systolic_range,
      diastolic_range: result.diastolic_range,
      health_score: result.health_score,
      elasticity_level: result.elasticity_level,
      findings: result.findings,
      recommendations: result.recommendations,
      assessment_date: recordedAt || new Date().toISOString().split('T')[0],
      recorded_at: recordedAt || new Date().toISOString(),
      created_at: new Date().toISOString()
    };
    
    dbData.vascular_assessments.push(record);
    saveDB();
    return record;
  },
  
  async insert(records) {
    if (!records || records.length === 0) return;
    const inserted = records.map(r => ({
      id: getNextId('vascular_assessments'),
      person_id: r.person_id,
      systolic_max: r.systolic_max ?? null,
      systolic_min: r.systolic_min ?? null,
      systolic_range: r.systolic_range,
      diastolic_max: r.diastolic_max ?? null,
      diastolic_min: r.diastolic_min ?? null,
      diastolic_range: r.diastolic_range,
      health_score: r.health_score,
      elasticity_level: r.elasticity_level,
      assessment_result: r.assessment_result ?? r.findings ?? null,
      findings: r.findings ?? r.assessment_result ?? null,
      recommendations: r.recommendations,
      assessment_date: r.assessment_date,
      bp_measurement_count: r.bp_measurement_count ?? null,
      recorded_at: r.recorded_at ?? new Date(`${r.assessment_date}T00:00:00.000Z`).toISOString(),
      created_at: new Date().toISOString()
    }));
    dbData.vascular_assessments.push(...inserted);
    saveDB();
    return inserted;
  },
  
  async getByPersonId(personId, options = {}) {
    let records = dbData.vascular_assessments.filter(r => r.person_id === personId);
    if (options.startDate) {
      records = records.filter(r => new Date(r.recorded_at) >= new Date(options.startDate));
    }
    if (options.endDate) {
      records = records.filter(r => new Date(r.recorded_at) <= new Date(options.endDate));
    }
    if (options.limit) {
      records = records.slice(-options.limit);
    }
    return records.sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at));
  },

  async getByDateRange(personId, startDate, endDate) {
    return this.getByPersonId(personId, { startDate, endDate });
  },
  
  async getLatestByPersonId(personId) {
    const records = dbData.vascular_assessments.filter(r => r.person_id === personId);
    return records.sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at))[0] || null;
  },

  async delete(id) {
    const idx = dbData.vascular_assessments.findIndex(r => r.id === id);
    if (idx !== -1) {
      dbData.vascular_assessments.splice(idx, 1);
      saveDB();
    }
  },
  
  async deleteByPersonId(personId) {
    const beforeLen = dbData.vascular_assessments.length;
    dbData.vascular_assessments = dbData.vascular_assessments.filter(r => r.person_id !== personId);
    saveDB();
    return beforeLen - dbData.vascular_assessments.length;
  }
};

/*血管评估报告的生成和查询入口*/
export const vascularAssessmentReports = {
  pruneExpired() {
    const before = dbData.vascular_assessment_reports.length;
    dbData.vascular_assessment_reports = dbData.vascular_assessment_reports.filter((report) => {
      if (!report?.expires_at) {
        return true;
      }

      return new Date(report.expires_at) > new Date();
    });

    if (dbData.vascular_assessment_reports.length !== before) {
      saveDB();
    }
  },

  buildFromAssessment(personId, assessment, options = {}) {
    if (!assessment) {
      throw new Error('缺少可用于生成报告的评估结果');
    }

    const reportCreatedAt = options.generatedAt || new Date().toISOString();
    const expiresAt = new Date(new Date(reportCreatedAt).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
    
    // 确保 ID 正确生成
    const reportId = getNextId('vascular_assessment_reports');
    
    // 生成报告编号，使用当前日期和 4 位序号
    const dateStr = new Date(reportCreatedAt).toISOString().slice(0, 10).replace(/-/g, '');
    const reportNo = `VAR-${dateStr}-${String(reportId).padStart(4, '0')}`;
    
    const elasticityTextMap = {
      excellent: '优秀',
      good: '良好',
      fair: '一般',
      moderate: '一般',
      poor: '较差',
      danger: '危险',
      critical: '危险',
    };
    const elasticityLabel = elasticityTextMap[assessment.elasticity_level] || '未知';

    const bpSummary = [
      `收缩压范围 ${assessment.systolic_min}~${assessment.systolic_max} mmHg，极差 ${assessment.systolic_range} mmHg`,
      `舒张压范围 ${assessment.diastolic_min}~${assessment.diastolic_max} mmHg，极差 ${assessment.diastolic_range} mmHg`,
      `共纳入 ${assessment.bp_measurement_count ?? 0} 次血压测量`,
    ];

    const riskFlags = [];
    if (assessment.systolic_range >= 35) {
      riskFlags.push('收缩压波动明显偏大');
    }
    if (assessment.diastolic_range >= 20) {
      riskFlags.push('舒张压波动明显偏大');
    }
    if (assessment.health_score < 55) {
      riskFlags.push('血管弹性评分进入风险区间');
    }
    if (assessment.elasticity_level === 'danger' || assessment.elasticity_level === 'critical') {
      riskFlags.push('建议尽快进行进一步心血管评估');
    }

    const recommendations = Array.isArray(assessment.recommendations)
      ? assessment.recommendations
      : String(assessment.recommendations || '')
          .split(/[；;。]\s*/)
          .map((item) => item.trim())
          .filter(Boolean);

    return {
      id: reportId,
      person_id: personId,
      assessment_id: assessment.id, // 存储关联的评估记录ID
      report_no: reportNo,
      report_title: '血管弹性评估报告',
      report_summary: `本次报告基于 ${assessment.bp_measurement_count ?? 0} 次血压测量生成，血管健康评分 ${assessment.health_score} 分，评估等级为${elasticityLabel}。`,
      health_score: assessment.health_score,
      elasticity_level: assessment.elasticity_level,
      systolic_max: assessment.systolic_max ?? null,
      systolic_min: assessment.systolic_min ?? null,
      systolic_range: assessment.systolic_range,
      diastolic_max: assessment.diastolic_max ?? null,
      diastolic_min: assessment.diastolic_min ?? null,
      diastolic_range: assessment.diastolic_range,
      bp_measurement_count: assessment.bp_measurement_count ?? 0,
      findings: assessment.findings ?? assessment.assessment_result ?? '',
      assessment_result: assessment.assessment_result ?? assessment.findings ?? '',
      recommendations,
      blood_pressure_summary: bpSummary,
      risk_flags: riskFlags,
      assessment_date: assessment.assessment_date,
      report_start: options.reportStart ?? assessment.recorded_at ?? new Date(`${assessment.assessment_date}T00:00:00.000Z`).toISOString(),
      report_end: options.reportEnd ?? assessment.recorded_at ?? new Date(`${assessment.assessment_date}T23:59:59.999Z`).toISOString(),
      recorded_at: reportCreatedAt,
      created_at: reportCreatedAt,
      expires_at: expiresAt,
      generated_by: options.generatedBy || 'rules',
    };
  },

  async createFromAssessment(personId, assessment, options = {}) {
    this.pruneExpired();
    const report = this.buildFromAssessment(personId, assessment, options);
    
    // 直接添加新报告，确保不重复
    dbData.vascular_assessment_reports.push(report);
    saveDB();
    return report;
  },

  async update(reportId, updates) {
    const idx = dbData.vascular_assessment_reports.findIndex((report) => report.id === reportId);
    if (idx !== -1) {
      dbData.vascular_assessment_reports[idx] = { ...dbData.vascular_assessment_reports[idx], ...updates };
      saveDB();
      return dbData.vascular_assessment_reports[idx];
    }
    return null;
  },

  async getByPersonId(personId, options = {}) {
    this.pruneExpired();

    let records = dbData.vascular_assessment_reports.filter((report) => report.person_id === personId);

    if (options.elasticityLevel) {
      records = records.filter((report) => report.elasticity_level === options.elasticityLevel);
    }
    if (options.generatedBy) {
      records = records.filter((report) => report.generated_by === options.generatedBy);
    }
    if (options.startDate) {
      records = records.filter((report) => new Date(report.recorded_at) >= new Date(options.startDate));
    }
    if (options.endDate) {
      records = records.filter((report) => new Date(report.recorded_at) <= new Date(options.endDate));
    }
    if (options.limit) {
      records = records.slice(-options.limit);
    }

    return records.sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at));
  },

  async getById(id) {
    this.pruneExpired();
    return dbData.vascular_assessment_reports.find((report) => report.id === id) || null;
  },

  async delete(id) {
    const idNum = Number(id);
    const report = dbData.vascular_assessment_reports.find(r => r.id === idNum);
    
    if (!report) {
      return false;
    }
    
    // 同时删除对应的评估记录
    if (report.assessment_id) {
      dbData.vascular_assessments = dbData.vascular_assessments.filter(
        (a) => a.id !== report.assessment_id
      );
    }
    
    // 删除报告
    const index = dbData.vascular_assessment_reports.findIndex((r) => r.id === idNum);
    if (index !== -1) {
      dbData.vascular_assessment_reports.splice(index, 1);
      saveDB();
      return true;
    }
    return false;
  },

  async deleteByPersonId(personId) {
    const beforeLen = dbData.vascular_assessment_reports.length;
    dbData.vascular_assessment_reports = dbData.vascular_assessment_reports.filter((report) => report.person_id !== personId);
    saveDB();
    return beforeLen - dbData.vascular_assessment_reports.length;
  },

  async deleteByIds(ids) {
    if (!Array.isArray(ids) || ids.length === 0) {
      return 0;
    }
    const idSet = new Set(ids.map(id => Number(id)));
    
    // 获取要删除的报告对应的 assessment_id
    const assessmentIdsToDelete = new Set();
    const reportsToDelete = dbData.vascular_assessment_reports.filter(r => idSet.has(r.id));
    
    reportsToDelete.forEach(report => {
      if (report.assessment_id) {
        assessmentIdsToDelete.add(report.assessment_id);
      }
    });
    
    // 删除报告
    const beforeReportsLen = dbData.vascular_assessment_reports.length;
    dbData.vascular_assessment_reports = dbData.vascular_assessment_reports.filter(
      (report) => !idSet.has(report.id)
    );
    
    // 删除对应的评估记录（根据 assessment_id）
    const beforeAssessmentsLen = dbData.vascular_assessments.length;
    if (assessmentIdsToDelete.size > 0) {
      dbData.vascular_assessments = dbData.vascular_assessments.filter(
        (assessment) => !assessmentIdsToDelete.has(assessment.id)
      );
    }
    
    saveDB();
    return beforeReportsLen - dbData.vascular_assessment_reports.length;
  },
};

// 运动类型配置
const SPORT_TYPES = {
  running: { name: '跑步', icon: '🏃', calorieFactor: 11.5, color: 'red' },
  swimming: { name: '游泳', icon: '🏊', calorieFactor: 10.5, color: 'blue' },
  cycling: { name: '骑行', icon: '🚴', calorieFactor: 8.2, color: 'cyan' },
  other: { name: '其他', icon: '🏅', calorieFactor: 7.3, color: 'orange' },
};

const HEART_RATE_ZONE_DEFS = {
  extreme: { name: '极限', color: '#ef4444' },
  anaerobic: { name: '无氧耐力', color: '#f97316' },
  aerobic: { name: '有氧耐力', color: '#22c55e' },
  fat_burn: { name: '燃脂', color: '#3b82f6' },
  warm_up: { name: '热身', color: '#a855f7' },
};

const HEART_RATE_ZONE_KEYS = ['extreme', 'anaerobic', 'aerobic', 'fat_burn', 'warm_up'];

/*规范化运动类型名称*/
function normalizeSportType(type) {
  return SPORT_TYPES[type] ? type : 'other';
}

/*根据距离和时长计算平均配速*/
function calculatePaceMinPerKm(distanceKm, durationMin) {
  if (!distanceKm || distanceKm <= 0 || !durationMin || durationMin <= 0) {
    return null;
  }
  return Number((durationMin / distanceKm).toFixed(2));
}

/*根据距离和时长计算平均速度*/
function calculateAverageSpeedKmh(distanceKm, durationMin) {
  if (!distanceKm || distanceKm <= 0 || !durationMin || durationMin <= 0) {
    return null;
  }
  return Number(((distanceKm / durationMin) * 60).toFixed(2));
}

/*读取监测人员年龄并提供默认值*/
function getPersonAge(personId) {
  const person = dbData.monitored_persons.find((item) => item.id === personId);
  return Number(person?.age) || 45;
}

/*估算运动记录的平均心率值*/
function estimateAverageHeartRate(personId, sportType, durationMin, providedHeartRate = null) {
  if (typeof providedHeartRate === 'number' && Number.isFinite(providedHeartRate) && providedHeartRate > 0) {
    return Math.round(providedHeartRate);
  }

  const personAge = getPersonAge(personId);
  const baselineBySport = {
    running: 146,
    swimming: 138,
    cycling: 134,
    other: 124,
  };
  const baseline = baselineBySport[sportType] || baselineBySport.other;
  const ageAdjustment = Math.round((personAge - 40) * 0.25);
  const durationAdjustment = Math.round(Math.min(10, Math.max(0, durationMin - 20) * 0.18));
  return Math.max(88, Math.min(182, baseline + ageAdjustment + durationAdjustment));
}

/*估算运动记录的体能年龄值*/
function estimateFitnessAge(personId, averageHeartRate, durationMin, sportType, providedFitnessAge = null) {
  if (typeof providedFitnessAge === 'number' && Number.isFinite(providedFitnessAge) && providedFitnessAge > 0) {
    return Math.round(providedFitnessAge);
  }

  const personAge = getPersonAge(personId);
  const sportBonus = {
    running: 4,
    swimming: 3,
    cycling: 2,
    other: 1,
  }[sportType] || 1;
  const durationBonus = Math.min(6, Math.round(durationMin / 15));
  const heartRatePenalty = Math.max(0, Math.round((averageHeartRate - 128) / 10));
  return Math.max(18, Math.min(80, personAge - sportBonus - durationBonus + heartRatePenalty));
}

/*按占比分配各心率区间的分钟数*/
function buildZoneMinutes(durationMin, ratios) {
  const roundedDuration = Math.max(1, Math.round(durationMin));
  const result = {};
  let allocated = 0;

  HEART_RATE_ZONE_KEYS.forEach((key, index) => {
    if (index === HEART_RATE_ZONE_KEYS.length - 1) {
      result[key] = Math.max(0, roundedDuration - allocated);
      return;
    }

    const minutes = Math.max(0, Math.round(roundedDuration * (ratios[key] || 0)));
    result[key] = minutes;
    allocated += minutes;
  });

  while (Object.values(result).reduce((sum, value) => sum + value, 0) > roundedDuration) {
    const reduceKey = HEART_RATE_ZONE_KEYS.find((key) => result[key] > 0);
    if (!reduceKey) break;
    result[reduceKey] -= 1;
  }

  while (Object.values(result).reduce((sum, value) => sum + value, 0) < roundedDuration) {
    const increaseKey = HEART_RATE_ZONE_KEYS.find((key) => key === 'aerobic' || key === 'fat_burn') || 'aerobic';
    result[increaseKey] += 1;
  }

  return result;
}

/*规范化或自动生成心率区间分布*/
function normalizeHeartRateZones(zones, durationMin, sportType, averageHeartRate) {
  if (zones && typeof zones === 'object') {
    const normalized = {};
    HEART_RATE_ZONE_KEYS.forEach((key) => {
      normalized[key] = Math.max(0, Math.round(Number(zones[key]) || 0));
    });
    return normalized;
  }

  const baseRatiosBySport = {
    running: { extreme: 0.14, anaerobic: 0.23, aerobic: 0.34, fat_burn: 0.19, warm_up: 0.1 },
    swimming: { extreme: 0.12, anaerobic: 0.24, aerobic: 0.36, fat_burn: 0.18, warm_up: 0.1 },
    cycling: { extreme: 0.08, anaerobic: 0.2, aerobic: 0.35, fat_burn: 0.25, warm_up: 0.12 },
    other: { extreme: 0.05, anaerobic: 0.15, aerobic: 0.3, fat_burn: 0.3, warm_up: 0.2 },
  };
  const ratios = { ...(baseRatiosBySport[sportType] || baseRatiosBySport.other) };

  if (averageHeartRate >= 155) {
    ratios.extreme += 0.06;
    ratios.anaerobic += 0.04;
    ratios.aerobic -= 0.04;
    ratios.fat_burn -= 0.04;
    ratios.warm_up -= 0.02;
  } else if (averageHeartRate >= 142) {
    ratios.extreme += 0.03;
    ratios.anaerobic += 0.03;
    ratios.fat_burn -= 0.03;
    ratios.warm_up -= 0.03;
  } else if (averageHeartRate <= 118) {
    ratios.extreme -= 0.03;
    ratios.anaerobic -= 0.04;
    ratios.aerobic -= 0.02;
    ratios.fat_burn += 0.04;
    ratios.warm_up += 0.05;
  }

  return buildZoneMinutes(durationMin, ratios);
}

/*规范化或自动生成分段配速列表*/
function normalizePaceSegments(segments, paceMinPerKm, durationMin, sportType) {
  if (Array.isArray(segments) && segments.length > 0) {
    return segments
      .map((segment, index) => ({
        minute: Math.max(1, Number(segment.minute) || index + 1),
        pace_min_per_km: Number(Number(segment.pace_min_per_km || paceMinPerKm || 0).toFixed(2)),
      }))
      .filter((segment) => segment.pace_min_per_km > 0)
      .sort((a, b) => a.minute - b.minute);
  }

  if (!paceMinPerKm || paceMinPerKm <= 0 || durationMin <= 0) {
    return [];
  }

  const segmentCount = Math.max(4, Math.min(8, Math.round(durationMin / 6)));
  const sportVariance = {
    running: 0.22,
    swimming: 1.4,
    cycling: 0.16,
    other: 0.3,
  }[sportType] || 0.2;

  const generated = [];
  for (let index = 0; index < segmentCount; index += 1) {
    const minute = Math.max(1, Math.round(((index + 1) / segmentCount) * durationMin));
    const direction = index % 2 === 0 ? -1 : 1;
    const offset = direction * (sportVariance * (0.4 + (index % 3) * 0.25));
    generated.push({
      minute,
      pace_min_per_km: Number(Math.max(0.5, paceMinPerKm + offset).toFixed(2)),
    });
  }

  return generated;
}

/*运动记录表的写入查询入口*/
export const exerciseRecords = {
  async insert(records) {
    if (!records || records.length === 0) return;
    const inserted = records.map(r => {
      const sportType = normalizeSportType(r.sport_type);
      const durationMin = Number(r.duration_min) || 0;
      const distanceKm = Number(r.distance_km) || 0;
      const averageHeartRate = estimateAverageHeartRate(r.person_id, sportType, durationMin, Number(r.average_heart_rate));
      const paceMinPerKm = r.pace_min_per_km ?? calculatePaceMinPerKm(distanceKm, durationMin);
      const averageSpeedKmh = r.average_speed_kmh ?? calculateAverageSpeedKmh(distanceKm, durationMin);
      const fitnessAge = estimateFitnessAge(r.person_id, averageHeartRate, durationMin, sportType, Number(r.fitness_age));
      const heartRateZones = normalizeHeartRateZones(r.heart_rate_zones, durationMin, sportType, averageHeartRate);
      const paceSegments = normalizePaceSegments(r.pace_segments, paceMinPerKm, durationMin, sportType);
      let calories = r.calories;
      if (calories === undefined || calories === null) {
        const factor = SPORT_TYPES[sportType]?.calorieFactor || 7.3;
        calories = Math.round(durationMin * factor);
      }

      return {
        id: getNextId('exercise_records'),
        person_id: r.person_id,
        sport_type: sportType,
        duration_min: durationMin,
        distance_km: Number(distanceKm.toFixed(2)),
        calories: calories,
        pace_min_per_km: paceMinPerKm,
        average_speed_kmh: averageSpeedKmh,
        average_heart_rate: averageHeartRate,
        fitness_age: fitnessAge,
        heart_rate_zones: heartRateZones,
        pace_segments: paceSegments,
        notes: r.notes || null,
        started_at: r.started_at || r.recorded_at || new Date().toISOString(),
        ended_at: r.ended_at || null,
        pause_count: Number(r.pause_count) || 0,
        recorded_at: r.recorded_at || new Date().toISOString(),
        created_at: new Date().toISOString()
      };
    });
    dbData.exercise_records.push(...inserted);
    saveDB();
    return inserted;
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
      sport_type: normalizeSportType(payload.sportType),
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
      started_at: payload.startedAt || payload.recordedAt || new Date().toISOString(),
      ended_at: payload.endedAt || null,
      pause_count: payload.pauseCount || 0,
      recorded_at: payload.endedAt || payload.recordedAt || new Date().toISOString()
    };
    const inserted = await this.insert([record]);
    return inserted[0];
  },
  
  async getByPersonId(personId, options = {}) {
    let records = dbData.exercise_records.filter(r => r.person_id === personId);
    
    if (options.startDate) {
      records = records.filter(r => new Date(r.recorded_at) >= new Date(options.startDate));
    }
    if (options.endDate) {
      records = records.filter(r => new Date(r.recorded_at) <= new Date(options.endDate));
    }
    if (options.sportType) {
      records = records.filter(r => r.sport_type === options.sportType);
    }
    if (options.limit) {
      records = records.slice(-options.limit);
    }
    
    return records
      .map(record => ({
        ...record,
        sport_type: normalizeSportType(record.sport_type),
        distance_km: Number(record.distance_km || 0),
        pace_min_per_km: record.pace_min_per_km ?? calculatePaceMinPerKm(record.distance_km || 0, record.duration_min),
        average_speed_kmh: record.average_speed_kmh ?? calculateAverageSpeedKmh(record.distance_km || 0, record.duration_min),
        average_heart_rate: typeof record.average_heart_rate === 'number'
          ? record.average_heart_rate
          : estimateAverageHeartRate(record.person_id, normalizeSportType(record.sport_type), record.duration_min, null),
        fitness_age: typeof record.fitness_age === 'number'
          ? record.fitness_age
          : estimateFitnessAge(
              record.person_id,
              estimateAverageHeartRate(record.person_id, normalizeSportType(record.sport_type), record.duration_min, record.average_heart_rate),
              record.duration_min,
              normalizeSportType(record.sport_type),
              null
            ),
        heart_rate_zones: normalizeHeartRateZones(
          record.heart_rate_zones,
          record.duration_min,
          normalizeSportType(record.sport_type),
          typeof record.average_heart_rate === 'number' ? record.average_heart_rate : null
        ),
        pace_segments: normalizePaceSegments(
          record.pace_segments,
          record.pace_min_per_km ?? calculatePaceMinPerKm(record.distance_km || 0, record.duration_min),
          record.duration_min,
          normalizeSportType(record.sport_type)
        ),
        pause_count: Number(record.pause_count || 0),
        started_at: record.started_at || record.recorded_at,
        ended_at: record.ended_at || null,
      }))
      .sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at));
  },
  
  async getTodaySummary(personId) {
    const today = new Date().toISOString().split('T')[0];
    const records = dbData.exercise_records.filter(r => {
      if (r.person_id !== personId) return false;
      return r.recorded_at && r.recorded_at.startsWith(today);
    });
    
    const summary = {
      total_duration_min: 0,
      total_calories: 0,
      total_distance_km: 0,
      avg_speed_kmh: 0,
      avg_heart_rate: 0,
      latest_fitness_age: null,
      heart_rate_zone_breakdown: HEART_RATE_ZONE_KEYS.reduce((acc, key) => {
        acc[key] = {
          key,
          name: HEART_RATE_ZONE_DEFS[key].name,
          color: HEART_RATE_ZONE_DEFS[key].color,
          duration_min: 0,
        };
        return acc;
      }, {}),
      sport_breakdown: {},
      record_count: records.length
    };
    let weightedHeartRateTotal = 0;
    let weightedHeartRateDuration = 0;
    
    records.forEach(record => {
      const sportType = normalizeSportType(record.sport_type);
      const durationMin = Number(record.duration_min || 0);
      const averageHeartRate = estimateAverageHeartRate(record.person_id, sportType, durationMin, Number(record.average_heart_rate));
      const heartRateZones = normalizeHeartRateZones(record.heart_rate_zones, durationMin, sportType, averageHeartRate);
      summary.total_duration_min += Number(record.duration_min || 0);
      summary.total_calories += Number(record.calories || 0);
      summary.total_distance_km += Number(record.distance_km || 0);
      weightedHeartRateTotal += averageHeartRate * durationMin;
      weightedHeartRateDuration += durationMin;
      summary.latest_fitness_age = record.fitness_age ?? summary.latest_fitness_age;

      if (!summary.sport_breakdown[sportType]) {
        const typeInfo = SPORT_TYPES[sportType];
        summary.sport_breakdown[sportType] = {
          name: typeInfo?.name || '其他',
          icon: typeInfo?.icon || '🏅',
          duration_min: 0,
          calories: 0,
          distance_km: 0,
          count: 0
        };
      }

      summary.sport_breakdown[sportType].duration_min += Number(record.duration_min || 0);
      summary.sport_breakdown[sportType].calories += Number(record.calories || 0);
      summary.sport_breakdown[sportType].distance_km += Number(record.distance_km || 0);
      summary.sport_breakdown[sportType].count += 1;

      HEART_RATE_ZONE_KEYS.forEach((key) => {
        summary.heart_rate_zone_breakdown[key].duration_min += Number(heartRateZones[key] || 0);
      });
    });
    
    summary.total_distance_km = Number(summary.total_distance_km.toFixed(2));
    summary.avg_speed_kmh = calculateAverageSpeedKmh(summary.total_distance_km, summary.total_duration_min) || 0;
    summary.avg_heart_rate = weightedHeartRateDuration > 0
      ? Math.round(weightedHeartRateTotal / weightedHeartRateDuration)
      : 0;
    return summary;
  },
  
  async getById(id) {
    return dbData.exercise_records.find(r => r.id === id) || null;
  },
  
  async delete(id) {
    const idx = dbData.exercise_records.findIndex(r => r.id === id);
    if (idx !== -1) {
      dbData.exercise_records.splice(idx, 1);
      saveDB();
    }
  },

  async deleteByIds(ids = []) {
    if (!Array.isArray(ids) || ids.length === 0) {
      return 0;
    }

    const idSet = new Set(ids);
    const beforeLen = dbData.exercise_records.length;
    dbData.exercise_records = dbData.exercise_records.filter(record => !idSet.has(record.id));
    saveDB();
    return beforeLen - dbData.exercise_records.length;
  },
  
  async deleteByPersonId(personId) {
    const beforeLen = dbData.exercise_records.length;
    dbData.exercise_records = dbData.exercise_records.filter(r => r.person_id !== personId);
    saveDB();
    return beforeLen - dbData.exercise_records.length;
  },
  
  getSportTypes() {
    return SPORT_TYPES;
  }
};

/*健康阈值配置的读取和更新入口*/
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

    // 如果thresholds不存在，初始化为空对象
    if (!dbData.thresholds) {
      dbData.thresholds = {};
      saveDB();
    }

    // 如果指定了personId，返回个人阈值
    if (personId) {
      const personThreshold = dbData.thresholds[personId];
      if (!personThreshold) {
        // 如果个人阈值不存在，创建默认值
        dbData.thresholds[personId] = { ...defaultThresholds };
        saveDB();
        return dbData.thresholds[personId];
      }
      return personThreshold;
    }

    // 如果没有指定personId，返回全局阈值（兼容旧代码）
    if (!dbData.thresholds.global) {
      dbData.thresholds.global = { ...defaultThresholds };
      saveDB();
    }
    return dbData.thresholds.global;
  },
  
  async update(personId, updates) {
    console.log('💾 thresholds.update 被调用，personId:', personId, ', updates:', updates);
    if (!dbData.thresholds) {
      dbData.thresholds = {};
    }

    if (!personId) {
      // 更新全局阈值
      if (!dbData.thresholds.global) {
        dbData.thresholds.global = {};
      }
      dbData.thresholds.global = { ...dbData.thresholds.global, ...updates };
    } else {
      // 更新个人阈值
      if (!dbData.thresholds[personId]) {
        dbData.thresholds[personId] = {};
      }
      dbData.thresholds[personId] = { ...dbData.thresholds[personId], ...updates };
    }
    
    saveDB();
    console.log('💾 保存完成，当前 thresholds:', dbData.thresholds);
    return personId ? dbData.thresholds[personId] : dbData.thresholds.global;
  }
};

/*报警记录对象的兼容别名导出*/
export const alarmRecords = alarms;
export const thresholdConfigs = {
  async getByPersonId(personId) {
    return await thresholds.get(personId);
  },
  
  async update(personId, updates) {
    return await thresholds.update(personId, updates);
  }
};

/*清空业务数据表并保留阈值配置*/
export async function truncateAllTables() {
  dbData = {
    ...initialStructure,
    thresholds: dbData?.thresholds || null
  };
  saveDB();
}

/*检查数据库里是否已有核心业务数据*/
export async function hasData() {
  return dbData.monitored_persons.length > 0 || dbData.health_records.length > 0;
}

/*导出当前内存中的完整数据库快照*/
export function exportDB() {
  return { ...dbData };
}

// 导出别名，保持向后兼容
export const persons = monitoredPersons;

// 初始化数据库
initDB();
