interface MonitoredPerson {
  id: number;
  name: string;
  age: number;
  gender: string;
  avatar_url?: string;
  phone?: string;
  emergency_contact?: string;
  emergency_phone?: string;
  status: string;
  created_at: string;
  updated_at?: string;
}

interface Device {
  id: number;
  name: string;
  model: string;
  firmware_version?: string;
  battery_level: number;
  status: string;
  last_sync_at?: string;
  person_id?: number;
  created_at: string;
}

interface HealthRecord {
  id: number;
  person_id: number;
  heart_rate?: number;
  blood_oxygen?: number;
  body_temp?: string;
  steps?: number;
  recorded_at: string;
}

interface SleepRecord {
  id: number;
  person_id: number;
  start_time: string;
  end_time: string;
  deep_sleep_min: number;
  light_sleep_min: number;
  rem_sleep_min: number;
  awake_min: number;
  score: number;
  recorded_at: string;
}

interface AlarmRecord {
  id: number;
  person_id: number;
  alarm_type: string;
  alarm_level: string;
  message: string;
  value?: string;
  threshold?: string;
  is_acknowledged: boolean;
  acknowledged_at?: string;
  created_at: string;
}

interface ThresholdConfig {
  id: number;
  person_id: number;
  heart_rate_min: number;
  heart_rate_max: number;
  blood_oxygen_min: number;
  body_temp_max: string;
  body_temp_min: string;
  steps_goal: number;
  sleep_goal_min: number;
  created_at: string;
  updated_at?: string;
}

interface User {
  id: number;
  username: string;
  password: string; // 注意：生产环境中应该是哈希后的密码
  email: string;
  role: 'admin' | 'user';
  person_id?: number;
  status: string;
  created_at: string;
  updated_at?: string;
}

interface Session {
  id: number;
  user_id: number;
  token: string;
  expires_at: string;
  created_at: string;
}

// 使用全局变量来在开发环境下保持数据库状态
const globalForDb = globalThis as unknown as {
  db: InMemoryDatabase | undefined;
};

class InMemoryDatabase {
  private persons: MonitoredPerson[] = [];
  private devices: Device[] = [];
  private healthRecords: HealthRecord[] = [];
  private sleepRecords: SleepRecord[] = [];
  private alarmRecords: AlarmRecord[] = [];
  private thresholdConfigs: ThresholdConfig[] = [];
  private users: User[] = [];
  private sessions: Session[] = [];
  private initialized = false;
  private nextId = {
    persons: 1,
    devices: 1,
    healthRecords: 1,
    sleepRecords: 1,
    alarmRecords: 1,
    thresholdConfigs: 1,
    users: 1,
    sessions: 1
  };

  isInitialized(): boolean {
    return this.initialized;
  }

  setInitialized(value: boolean): void {
    this.initialized = value;
  }

  // Persons
  insertPersons(data: Omit<MonitoredPerson, 'id' | 'created_at' | 'updated_at' | 'status'>[]): MonitoredPerson[] {
    const now = new Date().toISOString();
    const inserted: MonitoredPerson[] = data.map(p => ({
      ...p,
      id: this.nextId.persons++,
      status: 'active',
      created_at: now,
      updated_at: now
    }));
    this.persons.push(...inserted);
    return inserted;
  }

  getAllPersons(): MonitoredPerson[] {
    return [...this.persons];
  }

  getPersonById(id: number): MonitoredPerson | undefined {
    return this.persons.find(p => p.id === id);
  }

  // Devices
  insertDevices(data: Omit<Device, 'id' | 'created_at'>[]): Device[] {
    const now = new Date().toISOString();
    const inserted: Device[] = data.map(d => ({
      ...d,
      id: this.nextId.devices++,
      created_at: now
    }));
    this.devices.push(...inserted);
    return inserted;
  }

  getAllDevices(): Device[] {
    return [...this.devices];
  }

  getDevicesByPersonId(personId: number): Device[] {
    return this.devices.filter(d => d.person_id === personId);
  }

  // Health Records
  insertHealthRecords(data: Omit<HealthRecord, 'id'>[]): HealthRecord[] {
    const inserted: HealthRecord[] = data.map(r => ({
      ...r,
      id: this.nextId.healthRecords++
    }));
    this.healthRecords.push(...inserted);
    return inserted;
  }

  getHealthRecordsByPersonId(personId: number, options?: { limit?: number; orderBy?: 'recorded_at' }): HealthRecord[] {
    let records = this.healthRecords.filter(r => r.person_id === personId);
    if (options?.orderBy === 'recorded_at') {
      records = records.sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime());
    }
    if (options?.limit) {
      records = records.slice(0, options.limit);
    }
    return records;
  }

  // Sleep Records
  insertSleepRecords(data: Omit<SleepRecord, 'id'>[]): SleepRecord[] {
    const inserted: SleepRecord[] = data.map(r => ({
      ...r,
      id: this.nextId.sleepRecords++
    }));
    this.sleepRecords.push(...inserted);
    return inserted;
  }

  getSleepRecordsByPersonId(personId: number, options?: { limit?: number }): SleepRecord[] {
    let records = this.sleepRecords.filter(r => r.person_id === personId);
    records = records.sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime());
    if (options?.limit) {
      records = records.slice(0, options.limit);
    }
    return records;
  }

  // Alarm Records
  insertAlarmRecords(data: Omit<AlarmRecord, 'id'>[]): AlarmRecord[] {
    const inserted: AlarmRecord[] = data.map(r => ({
      ...r,
      id: this.nextId.alarmRecords++
    }));
    this.alarmRecords.push(...inserted);
    return inserted;
  }

  getAlarmRecordsByPersonId(personId: number, options?: { acknowledged?: boolean; limit?: number }): AlarmRecord[] {
    let records = this.alarmRecords.filter(r => r.person_id === personId);
    if (options?.acknowledged !== undefined) {
      records = records.filter(r => r.is_acknowledged === options.acknowledged);
    }
    records = records.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    if (options?.limit) {
      records = records.slice(0, options.limit);
    }
    return records;
  }

  updateAlarmRecord(id: number, data: Partial<AlarmRecord>): AlarmRecord | null {
    const index = this.alarmRecords.findIndex(r => r.id === id);
    if (index !== -1) {
      this.alarmRecords[index] = { ...this.alarmRecords[index], ...data };
      return this.alarmRecords[index];
    }
    return null;
  }

  // Threshold Configs
  insertThresholdConfigs(data: Omit<ThresholdConfig, 'id' | 'created_at' | 'updated_at'>[]): ThresholdConfig[] {
    const now = new Date().toISOString();
    const inserted: ThresholdConfig[] = data.map(t => ({
      ...t,
      id: this.nextId.thresholdConfigs++,
      created_at: now,
      updated_at: now
    }));
    this.thresholdConfigs.push(...inserted);
    return inserted;
  }

  getThresholdByPersonId(personId: number): ThresholdConfig | undefined {
    return this.thresholdConfigs.find(t => t.person_id === personId);
  }

  updateThresholdConfig(personId: number, data: Partial<ThresholdConfig>): ThresholdConfig | null {
    const index = this.thresholdConfigs.findIndex(t => t.person_id === personId);
    if (index !== -1) {
      this.thresholdConfigs[index] = { 
        ...this.thresholdConfigs[index], 
        ...data,
        updated_at: new Date().toISOString()
      };
      return this.thresholdConfigs[index];
    }
    return null;
  }

  // Users
  insertUsers(data: Omit<User, 'id' | 'created_at' | 'updated_at' | 'status'>[]): User[] {
    const now = new Date().toISOString();
    const inserted: User[] = data.map(u => ({
      ...u,
      id: this.nextId.users++,
      status: 'active',
      created_at: now,
      updated_at: now
    }));
    this.users.push(...inserted);
    return inserted;
  }

  getAllUsers(): User[] {
    return [...this.users];
  }

  getUserById(id: number): User | undefined {
    return this.users.find(u => u.id === id);
  }

  getUserByUsername(username: string): User | undefined {
    return this.users.find(u => u.username === username);
  }

  updateUser(id: number, data: Partial<User>): User | null {
    const index = this.users.findIndex(u => u.id === id);
    if (index !== -1) {
      this.users[index] = { 
        ...this.users[index], 
        ...data,
        updated_at: new Date().toISOString()
      };
      return this.users[index];
    }
    return null;
  }

  // Sessions
  insertSession(data: Omit<Session, 'id'>): Session {
    const inserted: Session = {
      ...data,
      id: this.nextId.sessions++
    };
    this.sessions.push(inserted);
    return inserted;
  }

  getSessionByToken(token: string): Session | undefined {
    return this.sessions.find(s => s.token === token);
  }

  deleteSessionByToken(token: string): boolean {
    const index = this.sessions.findIndex(s => s.token === token);
    if (index !== -1) {
      this.sessions.splice(index, 1);
      return true;
    }
    return false;
  }

  deleteExpiredSessions(): void {
    const now = new Date();
    this.sessions = this.sessions.filter(s => new Date(s.expires_at) > now);
  }

  // Clear all data
  clear(): void {
    this.persons = [];
    this.devices = [];
    this.healthRecords = [];
    this.sleepRecords = [];
    this.alarmRecords = [];
    this.thresholdConfigs = [];
    this.users = [];
    this.sessions = [];
    this.initialized = false;
    this.nextId = {
      persons: 1,
      devices: 1,
      healthRecords: 1,
      sleepRecords: 1,
      alarmRecords: 1,
      thresholdConfigs: 1,
      users: 1,
      sessions: 1
    };
  }
}

// 使用全局单例模式，在开发环境下保持数据库状态
const db = globalForDb.db || new InMemoryDatabase();

if (process.env.NODE_ENV !== 'production') {
  globalForDb.db = db;
}

export default db;
