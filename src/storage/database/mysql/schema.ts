import { sql } from "drizzle-orm";
import {
  mysqlTable,
  serial,
  varchar,
  int,
  timestamp,
  boolean,
  decimal,
  index,
  text,
} from "drizzle-orm/mysql-core";

// 系统表 - 禁止删除
export const healthCheck = mysqlTable("health_check", {
  id: serial().notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// 用户表 - 系统用户（包括管理员和普通用户）
export const users = mysqlTable(
  "users",
  {
    id: serial().primaryKey(),
    username: varchar("username", { length: 64 }).notNull().unique(),
    password: varchar("password", { length: 256 }).notNull(),
    email: varchar("email", { length: 128 }).notNull().unique(),
    role: varchar("role", { length: 20 }).notNull().default("user"), // 'admin' 或 'user'
    person_id: int("person_id"), // 关联到被监测人员（仅普通用户）
    status: varchar("status", { length: 20 }).notNull().default("active"),
    created_at: timestamp("created_at").defaultNow().notNull(),
    updated_at: timestamp("updated_at").onUpdateNow(),
  },
  (table) => [
    index("users_username_idx").on(table.username),
    index("users_role_idx").on(table.role),
    index("users_person_id_idx").on(table.person_id),
  ]
);

// 会话表 - 用于用户登录状态管理
export const sessions = mysqlTable(
  "sessions",
  {
    id: serial().primaryKey(),
    user_id: int("user_id").notNull(),
    token: varchar("token", { length: 256 }).notNull().unique(),
    expires_at: timestamp("expires_at").notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("sessions_user_id_idx").on(table.user_id),
    index("sessions_token_idx").on(table.token),
  ]
);

// 被监测人员
export const monitored_persons = mysqlTable(
  "monitored_persons",
  {
    id: serial().primaryKey(),
    name: varchar("name", { length: 64 }).notNull(),
    age: int("age").notNull(),
    gender: varchar("gender", { length: 10 }).notNull(),
    avatar_url: varchar("avatar_url", { length: 512 }),
    phone: varchar("phone", { length: 20 }),
    emergency_contact: varchar("emergency_contact", { length: 64 }),
    emergency_phone: varchar("emergency_phone", { length: 20 }),
    status: varchar("status", { length: 20 }).notNull().default("active"),
    created_at: timestamp("created_at").defaultNow().notNull(),
    updated_at: timestamp("updated_at").onUpdateNow(),
  },
  (table) => [
    index("monitored_persons_status_idx").on(table.status),
    index("monitored_persons_created_at_idx").on(table.created_at),
  ]
);

// 设备（智能手环）
export const devices = mysqlTable(
  "devices",
  {
    id: serial().primaryKey(),
    name: varchar("name", { length: 64 }).notNull(),
    model: varchar("model", { length: 64 }).notNull(),
    firmware_version: varchar("firmware_version", { length: 32 }),
    battery_level: int("battery_level").default(100),
    status: varchar("status", { length: 20 }).notNull().default("offline"),
    last_sync_at: timestamp("last_sync_at"),
    person_id: int("person_id"),
    created_at: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("devices_person_id_idx").on(table.person_id),
    index("devices_status_idx").on(table.status),
  ]
);

// 健康数据记录（心率/血氧/体温/步数）
export const health_records = mysqlTable(
  "health_records",
  {
    id: serial().primaryKey(),
    person_id: int("person_id").notNull(),
    heart_rate: int("heart_rate"),
    blood_oxygen: int("blood_oxygen"),
    systolic_bp: int("systolic_bp"),
    diastolic_bp: int("diastolic_bp"),
    body_temp: decimal("body_temp", { precision: 4, scale: 1 }),
    steps: int("steps"),
    recorded_at: timestamp("recorded_at").defaultNow().notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("health_records_person_id_idx").on(table.person_id),
    index("health_records_recorded_at_idx").on(table.recorded_at),
    index("health_records_person_recorded_idx").on(table.person_id, table.recorded_at),
  ]
);

// 睡眠记录
export const sleep_records = mysqlTable(
  "sleep_records",
  {
    id: serial().primaryKey(),
    person_id: int("person_id").notNull(),
    start_time: timestamp("start_time").notNull(),
    end_time: timestamp("end_time").notNull(),
    deep_sleep_min: int("deep_sleep_min").default(0),
    light_sleep_min: int("light_sleep_min").default(0),
    rem_sleep_min: int("rem_sleep_min").default(0),
    awake_min: int("awake_min").default(0),
    score: int("score").default(0),
    source_sleep_session_id: int("source_sleep_session_id"),
    source_scenario: varchar("source_scenario", { length: 50 }),
    recorded_at: timestamp("recorded_at").defaultNow().notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("sleep_records_person_id_idx").on(table.person_id),
    index("sleep_records_recorded_at_idx").on(table.recorded_at),
  ]
);

// 睡眠报告
export const sleep_reports = mysqlTable(
  "sleep_reports",
  {
    id: serial().primaryKey(),
    person_id: int("person_id").notNull(),
    source_sleep_record_id: int("source_sleep_record_id"),
    report_no: varchar("report_no", { length: 64 }),
    report_title: varchar("report_title", { length: 256 }),
    report_summary: text("report_summary"),
    score: int("score").default(0),
    sleep_level: varchar("sleep_level", { length: 20 }),
    analysis: text("analysis"),
    recommendations: text("recommendations"),
    risk_flags: text("risk_flags"),
    generated_by: varchar("generated_by", { length: 20 }).default("rules"),
    recorded_at: timestamp("recorded_at").defaultNow().notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    expires_at: timestamp("expires_at"),
  },
  (table) => [
    index("sleep_reports_person_id_idx").on(table.person_id),
    index("sleep_reports_recorded_at_idx").on(table.recorded_at),
  ]
);

// 睡眠会话
export const sleep_sessions = mysqlTable(
  "sleep_sessions",
  {
    id: serial().primaryKey(),
    person_id: int("person_id").notNull(),
    scenario: varchar("scenario", { length: 50 }),
    status: varchar("status", { length: 20 }).default("pending"),
    demo_mode: boolean("demo_mode").default(false),
    planned_epochs: int("planned_epochs").default(0),
    completed_epochs: int("completed_epochs").default(0),
    epoch_minutes: int("epoch_minutes").default(20),
    session_start_time: timestamp("session_start_time"),
    session_end_time: timestamp("session_end_time"),
    current_stage: varchar("current_stage", { length: 20 }),
    stage_plan: text("stage_plan"),
    report_generated: boolean("report_generated").default(false),
    source_scenario: varchar("source_scenario", { length: 50 }),
    recorded_at: timestamp("recorded_at").defaultNow().notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    updated_at: timestamp("updated_at").onUpdateNow(),
  },
  (table) => [
    index("sleep_sessions_person_id_idx").on(table.person_id),
    index("sleep_sessions_status_idx").on(table.status),
  ]
);

// 睡眠阶段事件
export const sleep_stage_events = mysqlTable(
  "sleep_stage_events",
  {
    id: serial().primaryKey(),
    session_id: int("session_id").notNull(),
    person_id: int("person_id").notNull(),
    epoch_index: int("epoch_index").default(0),
    stage: varchar("stage", { length: 20 }).notNull(),
    simulated_at: timestamp("simulated_at"),
    heart_rate: int("heart_rate"),
    blood_oxygen: int("blood_oxygen"),
    body_temp: decimal("body_temp", { precision: 4, scale: 1 }),
    movement_level: int("movement_level"),
    respiratory_rate: int("respiratory_rate"),
    recorded_at: timestamp("recorded_at").defaultNow().notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("sleep_stage_events_session_id_idx").on(table.session_id),
    index("sleep_stage_events_person_id_idx").on(table.person_id),
  ]
);

// 运动记录
export const exercise_records = mysqlTable(
  "exercise_records",
  {
    id: serial().primaryKey(),
    person_id: int("person_id").notNull(),
    sport_type: varchar("sport_type", { length: 20 }).notNull(),
    duration_min: int("duration_min").default(0),
    distance_km: decimal("distance_km", { precision: 5, scale: 2 }).default("0"),
    calories: int("calories").default(0),
    average_speed_kmh: decimal("average_speed_kmh", { precision: 5, scale: 2 }),
    average_heart_rate: int("average_heart_rate"),
    fitness_age: int("fitness_age"),
    heart_rate_zones: text("heart_rate_zones"),
    pace_segments: text("pace_segments"),
    pace_min_per_km: decimal("pace_min_per_km", { precision: 4, scale: 2 }),
    pause_count: int("pause_count").default(0),
    notes: text("notes"),
    started_at: timestamp("started_at"),
    ended_at: timestamp("ended_at"),
    recorded_at: timestamp("recorded_at").defaultNow().notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("exercise_records_person_id_idx").on(table.person_id),
    index("exercise_records_recorded_at_idx").on(table.recorded_at),
  ]
);

// 运动报告
export const exercise_reports = mysqlTable(
  "exercise_reports",
  {
    id: serial().primaryKey(),
    person_id: int("person_id").notNull(),
    report_no: varchar("report_no", { length: 64 }),
    report_title: varchar("report_title", { length: 256 }),
    report_summary: text("report_summary"),
    activity_level: varchar("activity_level", { length: 20 }),
    total_steps: int("total_steps"),
    goal_reached_days: int("goal_reached_days"),
    active_days: int("active_days"),
    low_activity_days: int("low_activity_days"),
    peak_day_steps: int("peak_day_steps"),
    peak_day_date: timestamp("peak_day_date"),
    total_calories: int("total_calories"),
    total_distance_km: decimal("total_distance_km", { precision: 6, scale: 2 }),
    total_active_min: int("total_active_min"),
    sample_count: int("sample_count"),
    analysis: text("analysis"),
    recommendations: text("recommendations"),
    risk_flags: text("risk_flags"),
    daily_breakdown: text("daily_breakdown"),
    report_start: timestamp("report_start"),
    report_end: timestamp("report_end"),
    generated_by: varchar("generated_by", { length: 20 }).default("rules"),
    recorded_at: timestamp("recorded_at").defaultNow().notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    expires_at: timestamp("expires_at"),
  },
  (table) => [
    index("exercise_reports_person_id_idx").on(table.person_id),
    index("exercise_reports_recorded_at_idx").on(table.recorded_at),
  ]
);

// 压力情绪记录
export const stress_mood_records = mysqlTable(
  "stress_mood_records",
  {
    id: serial().primaryKey(),
    person_id: int("person_id").notNull(),
    hrv_mean: int("hrv_mean"),
    hrv_sdnn: int("hrv_sdnn"),
    hrv_rmssd: int("hrv_rmssd"),
    hrv_pnn50: int("hrv_pnn50"),
    stress_score: int("stress_score"),
    stress_level: varchar("stress_level", { length: 20 }),
    mood_state: varchar("mood_state", { length: 20 }),
    autonomic_balance: varchar("autonomic_balance", { length: 20 }),
    analysis: text("analysis"),
    recommendations: text("recommendations"),
    heart_rate: int("heart_rate"),
    blood_oxygen: int("blood_oxygen"),
    recorded_at: timestamp("recorded_at").defaultNow().notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("stress_mood_records_person_id_idx").on(table.person_id),
    index("stress_mood_records_recorded_at_idx").on(table.recorded_at),
  ]
);

// 压力情绪报告
export const stress_mood_reports = mysqlTable(
  "stress_mood_reports",
  {
    id: serial().primaryKey(),
    person_id: int("person_id").notNull(),
    report_no: varchar("report_no", { length: 64 }),
    report_title: varchar("report_title", { length: 256 }),
    report_summary: text("report_summary"),
    analysis: text("analysis"),
    recommendations: text("recommendations"),
    risk_flags: text("risk_flags"),
    generated_by: varchar("generated_by", { length: 20 }).default("rules"),
    recorded_at: timestamp("recorded_at").defaultNow().notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    expires_at: timestamp("expires_at"),
  },
  (table) => [
    index("stress_mood_reports_person_id_idx").on(table.person_id),
    index("stress_mood_reports_recorded_at_idx").on(table.recorded_at),
  ]
);

// 血管评估
export const vascular_assessments = mysqlTable(
  "vascular_assessments",
  {
    id: serial().primaryKey(),
    person_id: int("person_id").notNull(),
    systolic_min: int("systolic_min").default(0),
    systolic_max: int("systolic_max").default(0),
    diastolic_min: int("diastolic_min").default(0),
    diastolic_max: int("diastolic_max").default(0),
    systolic_range: int("systolic_range").default(0),
    diastolic_range: int("diastolic_range").default(0),
    health_score: int("health_score").default(0),
    elasticity_level: varchar("elasticity_level", { length: 20 }),
    assessment_result: text("assessment_result"),
    findings: text("findings"),
    recommendations: text("recommendations"),
    bp_measurement_count: int("bp_measurement_count").default(0),
    recorded_at: timestamp("recorded_at").defaultNow().notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("vascular_assessments_person_id_idx").on(table.person_id),
    index("vascular_assessments_recorded_at_idx").on(table.recorded_at),
  ]
);

// 血管评估报告
export const vascular_assessment_reports = mysqlTable(
  "vascular_assessment_reports",
  {
    id: serial().primaryKey(),
    person_id: int("person_id").notNull(),
    source_vascular_assessment_id: int("source_vascular_assessment_id"),
    report_no: varchar("report_no", { length: 64 }),
    report_title: varchar("report_title", { length: 256 }),
    report_summary: text("report_summary"),
    findings: text("findings"),
    assessment_result: varchar("assessment_result", { length: 256 }),
    recommendations: text("recommendations"),
    risk_flags: text("risk_flags"),
    generated_by: varchar("generated_by", { length: 20 }).default("rules"),
    blood_pressure_summary: text("blood_pressure_summary"),
    recorded_at: timestamp("recorded_at").defaultNow().notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    expires_at: timestamp("expires_at"),
  },
  (table) => [
    index("vascular_assessment_reports_person_id_idx").on(table.person_id),
    index("vascular_assessment_reports_recorded_at_idx").on(table.recorded_at),
  ]
);

// 报警记录
export const alarm_records = mysqlTable(
  "alarm_records",
  {
    id: serial().primaryKey(),
    person_id: int("person_id").notNull(),
    device_id: int("device_id"),
    alarm_type: varchar("alarm_type", { length: 32 }).notNull(),
    alarm_level: varchar("alarm_level", { length: 20 }).notNull().default("warning"),
    message: varchar("message", { length: 512 }).notNull(),
    value: decimal("value", { precision: 10, scale: 2 }),
    threshold: decimal("threshold", { precision: 10, scale: 2 }),
    is_acknowledged: boolean("is_acknowledged").default(false).notNull(),
    acknowledged_at: timestamp("acknowledged_at"),
    acknowledged_by: varchar("acknowledged_by", { length: 64 }),
    created_at: timestamp("created_at").defaultNow().notNull(),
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
export const threshold_configs = mysqlTable(
  "threshold_configs",
  {
    id: serial().primaryKey(),
    person_id: int("person_id").notNull().unique(),
    heart_rate_min: int("heart_rate_min").default(60),
    heart_rate_max: int("heart_rate_max").default(100),
    blood_oxygen_min: int("blood_oxygen_min").default(95),
    blood_oxygen_max: int("blood_oxygen_max").default(100),
    body_temp_max: decimal("body_temp_max", { precision: 4, scale: 1 }).default("37.3"),
    body_temp_min: decimal("body_temp_min", { precision: 4, scale: 1 }).default("36.0"),
    steps_goal: int("steps_goal").default(8000),
    sleep_goal_min: int("sleep_goal_min").default(480),
    systolic_bp_max: int("systolic_bp_max").default(140),
    systolic_bp_min: int("systolic_bp_min").default(90),
    diastolic_bp_max: int("diastolic_bp_max").default(90),
    diastolic_bp_min: int("diastolic_bp_min").default(60),
    created_at: timestamp("created_at").defaultNow().notNull(),
    updated_at: timestamp("updated_at").onUpdateNow(),
  },
  (table) => [
    index("threshold_configs_person_id_idx").on(table.person_id),
  ]
);

// 系统配置表
export const system_configs = mysqlTable(
  "system_configs",
  {
    id: serial().primaryKey(),
    config_key: varchar("config_key", { length: 128 }).notNull().unique(),
    config_value: text("config_value"),
    config_type: varchar("config_type", { length: 20 }).default("string"),
    description: varchar("description", { length: 512 }),
    created_at: timestamp("created_at").defaultNow().notNull(),
    updated_at: timestamp("updated_at").onUpdateNow(),
  },
  (table) => [
    index("system_configs_config_key_idx").on(table.config_key),
  ]
);
