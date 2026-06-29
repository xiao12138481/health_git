import { sql } from "drizzle-orm";
import {
  pgTable,
  serial,
  varchar,
  integer,
  timestamp,
  boolean,
  numeric,
  index,
  text,
} from "drizzle-orm/pg-core";

// 系统表 - 禁止删除
export const healthCheck = pgTable("health_check", {
  id: serial().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).defaultNow(),
});

// 用户表 - 系统用户（包括管理员和普通用户）
export const users = pgTable(
  "users",
  {
    id: serial().primaryKey(),
    username: varchar("username", { length: 64 }).notNull().unique(),
    password: varchar("password", { length: 256 }).notNull(),
    email: varchar("email", { length: 128 }).notNull().unique(),
    role: varchar("role", { length: 20 }).notNull().default("user"), // 'admin' 或 'user'
    person_id: integer("person_id"), // 关联到被监测人员（仅普通用户）
    status: varchar("status", { length: 20 }).notNull().default("active"),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("users_username_idx").on(table.username),
    index("users_role_idx").on(table.role),
    index("users_person_id_idx").on(table.person_id),
  ]
);

// 会话表 - 用于用户登录状态管理
export const sessions = pgTable(
  "sessions",
  {
    id: serial().primaryKey(),
    user_id: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    token: varchar("token", { length: 256 }).notNull().unique(),
    expires_at: timestamp("expires_at", { withTimezone: true }).notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("sessions_user_id_idx").on(table.user_id),
    index("sessions_token_idx").on(table.token),
  ]
);

// 被监测人员
export const monitoredPersons = pgTable(
  "monitored_persons",
  {
    id: serial().primaryKey(),
    name: varchar("name", { length: 64 }).notNull(),
    age: integer("age").notNull(),
    gender: varchar("gender", { length: 10 }).notNull(),
    avatar_url: varchar("avatar_url", { length: 512 }),
    phone: varchar("phone", { length: 20 }),
    emergency_contact: varchar("emergency_contact", { length: 64 }),
    emergency_phone: varchar("emergency_phone", { length: 20 }),
    status: varchar("status", { length: 20 }).notNull().default("active"),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("monitored_persons_status_idx").on(table.status),
    index("monitored_persons_created_at_idx").on(table.created_at),
  ]
);

// 设备（智能手环）
export const devices = pgTable(
  "devices",
  {
    id: serial().primaryKey(),
    name: varchar("name", { length: 64 }).notNull(),
    model: varchar("model", { length: 64 }).notNull(),
    firmware_version: varchar("firmware_version", { length: 32 }),
    battery_level: integer("battery_level").default(100),
    status: varchar("status", { length: 20 }).notNull().default("offline"),
    last_sync_at: timestamp("last_sync_at", { withTimezone: true }),
    person_id: integer("person_id").references(() => monitoredPersons.id, { onDelete: "set null" }),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("devices_person_id_idx").on(table.person_id),
    index("devices_status_idx").on(table.status),
  ]
);

// 健康数据记录（心率/血氧/体温/步数）
export const healthRecords = pgTable(
  "health_records",
  {
    id: serial().primaryKey(),
    person_id: integer("person_id").notNull().references(() => monitoredPersons.id, { onDelete: "cascade" }),
    heart_rate: integer("heart_rate"),
    blood_oxygen: integer("blood_oxygen"),
    body_temp: numeric("body_temp", { precision: 4, scale: 1 }),
    steps: integer("steps"),
    recorded_at: timestamp("recorded_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("health_records_person_id_idx").on(table.person_id),
    index("health_records_recorded_at_idx").on(table.recorded_at),
    index("health_records_person_recorded_idx").on(table.person_id, table.recorded_at),
  ]
);

// 睡眠记录
export const sleepRecords = pgTable(
  "sleep_records",
  {
    id: serial().primaryKey(),
    person_id: integer("person_id").notNull().references(() => monitoredPersons.id, { onDelete: "cascade" }),
    start_time: timestamp("start_time", { withTimezone: true }).notNull(),
    end_time: timestamp("end_time", { withTimezone: true }).notNull(),
    deep_sleep_min: integer("deep_sleep_min").default(0),
    light_sleep_min: integer("light_sleep_min").default(0),
    rem_sleep_min: integer("rem_sleep_min").default(0),
    awake_min: integer("awake_min").default(0),
    score: integer("score").default(0),
    recorded_at: timestamp("recorded_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("sleep_records_person_id_idx").on(table.person_id),
    index("sleep_records_recorded_at_idx").on(table.recorded_at),
  ]
);

// 报警记录
export const alarmRecords = pgTable(
  "alarm_records",
  {
    id: serial().primaryKey(),
    person_id: integer("person_id").notNull().references(() => monitoredPersons.id, { onDelete: "cascade" }),
    alarm_type: varchar("alarm_type", { length: 32 }).notNull(),
    alarm_level: varchar("alarm_level", { length: 20 }).notNull().default("warning"),
    message: varchar("message", { length: 512 }).notNull(),
    value: numeric("value", { precision: 10, scale: 2 }),
    threshold: numeric("threshold", { precision: 10, scale: 2 }),
    is_acknowledged: boolean("is_acknowledged").default(false).notNull(),
    acknowledged_at: timestamp("acknowledged_at", { withTimezone: true }),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("alarm_records_person_id_idx").on(table.person_id),
    index("alarm_records_alarm_type_idx").on(table.alarm_type),
    index("alarm_records_alarm_level_idx").on(table.alarm_level),
    index("alarm_records_is_acknowledged_idx").on(table.is_acknowledged),
    index("alarm_records_created_at_idx").on(table.created_at),
    index("alarm_records_person_created_idx").on(table.person_id, table.created_at),
  ]
);

// 阈值配置
export const thresholdConfigs = pgTable(
  "threshold_configs",
  {
    id: serial().primaryKey(),
    person_id: integer("person_id").notNull().references(() => monitoredPersons.id, { onDelete: "cascade" }),
    heart_rate_min: integer("heart_rate_min").default(60),
    heart_rate_max: integer("heart_rate_max").default(100),
    blood_oxygen_min: integer("blood_oxygen_min").default(95),
    body_temp_max: numeric("body_temp_max", { precision: 4, scale: 1 }).default("37.3"),
    body_temp_min: numeric("body_temp_min", { precision: 4, scale: 1 }).default("36.0"),
    steps_goal: integer("steps_goal").default(8000),
    sleep_goal_min: integer("sleep_goal_min").default(480),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("threshold_configs_person_id_idx").on(table.person_id),
  ]
);
