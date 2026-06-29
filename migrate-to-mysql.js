const fs = require('fs');
const mysql = require('mysql2/promise');
require('dotenv').config();

console.log('========================================');
console.log('   JSON → MySQL 数据迁移工具');
console.log('========================================\n');

// 日期格式转换函数 - ISO 格式转 MySQL 格式
function formatDate(dateStr) {
  if (!dateStr) return null;
  try {
    const date = new Date(dateStr);
    return date.toISOString().slice(0, 19).replace('T', ' ');
  } catch (e) {
    return null;
  }
}

async function main() {
  let connection;
  
  try {
    // 1. 读取 JSON 数据库
    console.log('📖 读取 JSON 数据库...');
    const jsonData = JSON.parse(fs.readFileSync('database.json', 'utf8'));
    console.log('✅ JSON 数据库读取成功\n');

    // 2. 连接到 MySQL
    console.log('🔌 连接到 MySQL 数据库...');
    connection = await mysql.createConnection({
      host: process.env.MYSQL_HOST || 'localhost',
      port: parseInt(process.env.MYSQL_PORT || '3306', 10),
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'iot_health',
      charset: 'utf8mb4'
    });
    console.log('✅ MySQL 连接成功\n');

    // 3. 清空 MySQL 现有数据（保留 threshold_configs）
    console.log('🧹 清空 MySQL 现有数据...');
    await connection.execute('SET FOREIGN_KEY_CHECKS = 0');
    
    const tablesToTruncate = [
      'vascular_assessment_reports',
      'vascular_assessments',
      'stress_mood_reports',
      'stress_mood_records',
      'exercise_reports',
      'exercise_records',
      'sleep_reports',
      'sleep_stage_events',
      'sleep_sessions',
      'sleep_records',
      'alarm_records',
      'health_records',
      'devices',
      'monitored_persons',
      'sessions',
      'users'
    ];

    for (const table of tablesToTruncate) {
      try {
        await connection.execute(`TRUNCATE TABLE ${table}`);
        console.log(`   ✅ ${table} 已清空`);
      } catch (error) {
        console.log(`   ⚠️ ${table} 清空失败: ${error.message}`);
      }
    }
    
    await connection.execute('SET FOREIGN_KEY_CHECKS = 1');
    console.log('✅ MySQL 数据清空完成\n');

    // 4. 开始迁移数据
    console.log('🚀 开始数据迁移...\n');
    
    let totalMigrated = 0;

    // --- 4.1 迁移 monitored_persons ---
    if (jsonData.monitored_persons && jsonData.monitored_persons.length > 0) {
      console.log('📋 迁移 monitored_persons...');
      const count = await migrateMonitoredPersons(connection, jsonData.monitored_persons);
      console.log(`   ✅ 迁移 ${count} 条记录`);
      totalMigrated += count;
    }

    // --- 4.2 迁移 users ---
    if (jsonData.users && jsonData.users.length > 0) {
      console.log('👥 迁移 users...');
      const count = await migrateUsers(connection, jsonData.users);
      console.log(`   ✅ 迁移 ${count} 条记录`);
      totalMigrated += count;
    }

    // --- 4.3 迁移 devices ---
    if (jsonData.devices && jsonData.devices.length > 0) {
      console.log('📱 迁移 devices...');
      const count = await migrateDevices(connection, jsonData.devices);
      console.log(`   ✅ 迁移 ${count} 条记录`);
      totalMigrated += count;
    }

    // --- 4.4 迁移 health_records ---
    if (jsonData.health_records && jsonData.health_records.length > 0) {
      console.log('❤️ 迁移 health_records...');
      const count = await migrateHealthRecords(connection, jsonData.health_records);
      console.log(`   ✅ 迁移 ${count} 条记录`);
      totalMigrated += count;
    }

    // --- 4.5 迁移 alarms (alarm_records) ---
    if (jsonData.alarms && jsonData.alarms.length > 0) {
      console.log('🚨 迁移 alarm_records...');
      const count = await migrateAlarms(connection, jsonData.alarms);
      console.log(`   ✅ 迁移 ${count} 条记录`);
      totalMigrated += count;
    }

    // --- 4.6 迁移 sleep_records ---
    if (jsonData.sleep_records && jsonData.sleep_records.length > 0) {
      console.log('😴 迁移 sleep_records...');
      const count = await migrateSleepRecords(connection, jsonData.sleep_records);
      console.log(`   ✅ 迁移 ${count} 条记录`);
      totalMigrated += count;
    }

    // --- 4.7 迁移 sleep_sessions ---
    if (jsonData.sleep_sessions && jsonData.sleep_sessions.length > 0) {
      console.log('🌙 迁移 sleep_sessions...');
      const count = await migrateSleepSessions(connection, jsonData.sleep_sessions);
      console.log(`   ✅ 迁移 ${count} 条记录`);
      totalMigrated += count;
    }

    // --- 4.8 迁移 sleep_stage_events ---
    if (jsonData.sleep_stage_events && jsonData.sleep_stage_events.length > 0) {
      console.log('🌊 迁移 sleep_stage_events...');
      const count = await migrateSleepStageEvents(connection, jsonData.sleep_stage_events);
      console.log(`   ✅ 迁移 ${count} 条记录`);
      totalMigrated += count;
    }

    // --- 4.9 迁移 sleep_reports ---
    if (jsonData.sleep_reports && jsonData.sleep_reports.length > 0) {
      console.log('📊 迁移 sleep_reports...');
      const count = await migrateSleepReports(connection, jsonData.sleep_reports);
      console.log(`   ✅ 迁移 ${count} 条记录`);
      totalMigrated += count;
    }

    // --- 4.10 迁移 exercise_records ---
    if (jsonData.exercise_records && jsonData.exercise_records.length > 0) {
      console.log('🏃 迁移 exercise_records...');
      const count = await migrateExerciseRecords(connection, jsonData.exercise_records);
      console.log(`   ✅ 迁移 ${count} 条记录`);
      totalMigrated += count;
    }

    // --- 4.11 迁移 exercise_reports ---
    if (jsonData.exercise_reports && jsonData.exercise_reports.length > 0) {
      console.log('📈 迁移 exercise_reports...');
      const count = await migrateExerciseReports(connection, jsonData.exercise_reports);
      console.log(`   ✅ 迁移 ${count} 条记录`);
      totalMigrated += count;
    }

    // --- 4.12 迁移 stress_mood_records ---
    if (jsonData.stress_mood_records && jsonData.stress_mood_records.length > 0) {
      console.log('😌 迁移 stress_mood_records...');
      const count = await migrateStressMoodRecords(connection, jsonData.stress_mood_records);
      console.log(`   ✅ 迁移 ${count} 条记录`);
      totalMigrated += count;
    }

    // --- 4.13 迁移 stress_mood_reports ---
    if (jsonData.stress_mood_reports && jsonData.stress_mood_reports.length > 0) {
      console.log('📝 迁移 stress_mood_reports...');
      const count = await migrateStressMoodReports(connection, jsonData.stress_mood_reports);
      console.log(`   ✅ 迁移 ${count} 条记录`);
      totalMigrated += count;
    }

    // --- 4.14 迁移 vascular_assessments ---
    if (jsonData.vascular_assessments && jsonData.vascular_assessments.length > 0) {
      console.log('💓 迁移 vascular_assessments...');
      const count = await migrateVascularAssessments(connection, jsonData.vascular_assessments);
      console.log(`   ✅ 迁移 ${count} 条记录`);
      totalMigrated += count;
    }

    // --- 4.15 迁移 vascular_assessment_reports ---
    if (jsonData.vascular_assessment_reports && jsonData.vascular_assessment_reports.length > 0) {
      console.log('📋 迁移 vascular_assessment_reports...');
      const count = await migrateVascularAssessmentReports(connection, jsonData.vascular_assessment_reports);
      console.log(`   ✅ 迁移 ${count} 条记录`);
      totalMigrated += count;
    }

    // --- 4.16 迁移 thresholds ---
    if (jsonData.thresholds && jsonData.thresholds.length > 0) {
      console.log('⚙️ 迁移 thresholds...');
      const count = await migrateThresholds(connection, jsonData.thresholds);
      console.log(`   ✅ 迁移 ${count} 条记录`);
      totalMigrated += count;
    }

    // 5. 验证迁移结果
    console.log('\n🔍 验证迁移结果...');
    await verifyMigration(connection);

    console.log('\n========================================');
    console.log(`   ✅ 迁移完成！共迁移 ${totalMigrated} 条记录`);
    console.log('========================================');

  } catch (error) {
    console.error('\n❌ 迁移失败:', error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// === 迁移函数 ===

async function migrateMonitoredPersons(connection, data) {
  const sql = `
    INSERT INTO monitored_persons 
    (id, name, age, gender, avatar_url, phone, emergency_contact, emergency_phone, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
  `;
  
  for (const item of data) {
    await connection.execute(sql, [
      item.id,
      item.name,
      item.age,
      item.gender,
      item.avatar_url,
      item.phone,
      item.emergency_contact,
      item.emergency_phone,
      item.status,
    ]);
  }
  
  return data.length;
}

async function migrateUsers(connection, data) {
  const sql = `
    INSERT INTO users 
    (id, username, password, email, role, person_id, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
  `;
  
  for (const item of data) {
    const email = item.email || `${item.username}@health.io`;
    
    await connection.execute(sql, [
      item.id,
      item.username,
      item.password,
      email,
      item.role,
      item.person_id,
      item.status || 'active',
    ]);
  }
  
  return data.length;
}

async function migrateDevices(connection, data) {
  const sql = `
    INSERT INTO devices 
    (id, name, model, firmware_version, battery_level, status, last_sync_at, person_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
  `;
  
  for (const item of data) {
    await connection.execute(sql, [
      item.id,
      item.name,
      item.model || '',
      item.firmware_version || '',
      item.battery_level || 100,
      item.status,
      formatDate(item.last_sync_at),
      item.person_id,
    ]);
  }
  
  return data.length;
}

async function migrateHealthRecords(connection, data) {
  const sql = `
    INSERT INTO health_records 
    (id, person_id, heart_rate, blood_oxygen, systolic_bp, diastolic_bp, body_temp, steps, recorded_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
  `;
  
  for (const item of data) {
    await connection.execute(sql, [
      item.id,
      item.person_id,
      item.heart_rate,
      item.blood_oxygen,
      item.systolic_bp,
      item.diastolic_bp,
      item.body_temp,
      item.steps,
      formatDate(item.recorded_at),
    ]);
  }
  
  return data.length;
}

async function migrateAlarms(connection, data) {
  const sql = `
    INSERT INTO alarm_records 
    (id, person_id, alarm_type, alarm_level, message, value, threshold, is_acknowledged, acknowledged_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
  `;
  
  for (const item of data) {
    await connection.execute(sql, [
      item.id,
      item.person_id,
      item.alarm_type,
      item.alarm_level,
      item.message,
      item.value,
      item.threshold,
      item.is_acknowledged || false,
      formatDate(item.acknowledged_at),
    ]);
  }
  
  return data.length;
}

async function migrateSleepRecords(connection, data) {
  const sql = `
    INSERT INTO sleep_records 
    (id, person_id, start_time, end_time, deep_sleep_min, light_sleep_min, rem_sleep_min, awake_min, score, recorded_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  
  for (const item of data) {
    await connection.execute(sql, [
      item.id,
      item.person_id,
      formatDate(item.start_time),
      formatDate(item.end_time),
      item.deep_sleep_min || 0,
      item.light_sleep_min || 0,
      item.rem_sleep_min || 0,
      item.awake_min || 0,
      item.score || 0,
      formatDate(item.recorded_at),
    ]);
  }
  
  return data.length;
}

async function migrateSleepSessions(connection, data) {
  const sql = `
    INSERT INTO sleep_sessions 
    (id, person_id, scenario, status, demo_mode, planned_epochs, completed_epochs, epoch_minutes, session_start_time, session_end_time, current_stage, stage_plan, report_generated, source_scenario, recorded_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
  `;
  
  for (const item of data) {
    await connection.execute(sql, [
      item.id,
      item.person_id,
      item.scenario,
      item.status,
      item.demo_mode || false,
      item.planned_epochs || 0,
      item.completed_epochs || 0,
      item.epoch_minutes || 20,
      formatDate(item.session_start_time),
      formatDate(item.session_end_time),
      item.current_stage,
      JSON.stringify(item.stage_plan),
      item.report_generated || false,
      item.source_scenario,
      formatDate(item.recorded_at),
    ]);
  }
  
  return data.length;
}

async function migrateSleepStageEvents(connection, data) {
  const sql = `
    INSERT INTO sleep_stage_events 
    (id, session_id, person_id, epoch_index, stage, simulated_at, heart_rate, blood_oxygen, body_temp, movement_level, respiratory_rate, recorded_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
  `;
  
  for (const item of data) {
    await connection.execute(sql, [
      item.id,
      item.session_id,
      item.person_id,
      item.epoch_index || 0,
      item.stage,
      formatDate(item.simulated_at),
      item.heart_rate,
      item.blood_oxygen,
      item.body_temp,
      item.movement_level,
      item.respiratory_rate,
      formatDate(item.recorded_at),
    ]);
  }
  
  return data.length;
}

async function migrateSleepReports(connection, data) {
  const sql = `
    INSERT INTO sleep_reports 
    (id, person_id, source_sleep_record_id, report_no, report_title, report_summary, score, sleep_level, analysis, recommendations, risk_flags, generated_by, recorded_at, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)
  `;
  
  for (const item of data) {
    await connection.execute(sql, [
      item.id,
      item.person_id,
      item.source_sleep_record_id,
      item.report_no,
      item.report_title,
      item.report_summary,
      item.score || 0,
      item.sleep_level,
      item.analysis,
      item.recommendations,
      item.risk_flags,
      item.generated_by || 'rules',
      formatDate(item.recorded_at),
      formatDate(item.expires_at),
    ]);
  }
  
  return data.length;
}

async function migrateExerciseRecords(connection, data) {
  const sql = `
    INSERT INTO exercise_records 
    (id, person_id, sport_type, duration_min, distance_km, calories, average_speed_kmh, average_heart_rate, fitness_age, heart_rate_zones, pace_segments, pace_min_per_km, pause_count, notes, started_at, ended_at, recorded_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
  `;
  
  for (const item of data) {
    await connection.execute(sql, [
      item.id,
      item.person_id,
      item.sport_type,
      item.duration_min || 0,
      item.distance_km || 0,
      item.calories || 0,
      item.average_speed_kmh,
      item.average_heart_rate,
      item.fitness_age,
      JSON.stringify(item.heart_rate_zones),
      JSON.stringify(item.pace_segments),
      item.pace_min_per_km,
      item.pause_count || 0,
      item.notes,
      formatDate(item.started_at),
      formatDate(item.ended_at),
      formatDate(item.recorded_at),
    ]);
  }
  
  return data.length;
}

async function migrateExerciseReports(connection, data) {
  const sql = `
    INSERT INTO exercise_reports 
    (id, person_id, report_no, report_title, report_summary, activity_level, total_steps, goal_reached_days, active_days, low_activity_days, peak_day_steps, peak_day_date, total_calories, total_distance_km, total_active_min, sample_count, analysis, recommendations, risk_flags, daily_breakdown, report_start, report_end, generated_by, recorded_at, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)
  `;
  
  for (const item of data) {
    await connection.execute(sql, [
      item.id,
      item.person_id,
      item.report_no,
      item.report_title,
      item.report_summary,
      item.activity_level,
      item.total_steps,
      item.goal_reached_days,
      item.active_days,
      item.low_activity_days,
      item.peak_day_steps,
      formatDate(item.peak_day_date),
      item.total_calories,
      item.total_distance_km,
      item.total_active_min,
      item.sample_count,
      item.analysis,
      item.recommendations,
      item.risk_flags,
      JSON.stringify(item.daily_breakdown),
      formatDate(item.report_start),
      formatDate(item.report_end),
      item.generated_by || 'rules',
      formatDate(item.recorded_at),
      formatDate(item.expires_at),
    ]);
  }
  
  return data.length;
}

async function migrateStressMoodRecords(connection, data) {
  const sql = `
    INSERT INTO stress_mood_records 
    (id, person_id, hrv_mean, hrv_sdnn, hrv_rmssd, hrv_pnn50, stress_score, stress_level, mood_state, autonomic_balance, analysis, recommendations, recorded_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
  `;
  
  for (const item of data) {
    await connection.execute(sql, [
      item.id,
      item.person_id,
      item.hrv_mean,
      item.hrv_sdnn,
      item.hrv_rmssd,
      item.hrv_pnn50,
      item.stress_score,
      item.stress_level,
      item.mood_state,
      item.autonomic_balance,
      item.analysis,
      item.recommendations,
      formatDate(item.recorded_at),
    ]);
  }
  
  return data.length;
}

async function migrateStressMoodReports(connection, data) {
  const sql = `
    INSERT INTO stress_mood_reports 
    (id, person_id, report_no, report_title, report_summary, analysis, recommendations, risk_flags, generated_by, recorded_at, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)
  `;
  
  for (const item of data) {
    await connection.execute(sql, [
      item.id,
      item.person_id,
      item.report_no,
      item.report_title,
      item.report_summary,
      item.analysis,
      item.recommendations,
      item.risk_flags,
      item.generated_by || 'rules',
      formatDate(item.recorded_at),
      formatDate(item.expires_at),
    ]);
  }
  
  return data.length;
}

async function migrateVascularAssessments(connection, data) {
  const sql = `
    INSERT INTO vascular_assessments 
    (id, person_id, assessment_date, systolic_min, systolic_max, diastolic_min, diastolic_max, systolic_range, diastolic_range, health_score, elasticity_level, assessment_result, recommendations, bp_measurement_count, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
  `;
  
  for (const item of data) {
    await connection.execute(sql, [
      item.id,
      item.person_id,
      formatDate(item.recorded_at)?.split(' ')[0] || null,
      item.systolic_min || 0,
      item.systolic_max || 0,
      item.diastolic_min || 0,
      item.diastolic_max || 0,
      item.systolic_range || 0,
      item.diastolic_range || 0,
      item.health_score || 0,
      item.elasticity_level,
      item.assessment_result,
      item.recommendations,
      item.bp_measurement_count || 0,
    ]);
  }
  
  return data.length;
}

async function migrateVascularAssessmentReports(connection, data) {
  const sql = `
    INSERT INTO vascular_assessment_reports 
    (id, person_id, source_vascular_assessment_id, report_no, report_title, report_summary, findings, assessment_result, recommendations, risk_flags, generated_by, blood_pressure_summary, recorded_at, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)
  `;
  
  for (const item of data) {
    await connection.execute(sql, [
      item.id,
      item.person_id,
      item.source_vascular_assessment_id,
      item.report_no,
      item.report_title,
      item.report_summary,
      item.findings,
      item.assessment_result,
      item.recommendations,
      item.risk_flags,
      item.generated_by || 'rules',
      item.blood_pressure_summary,
      formatDate(item.recorded_at),
      formatDate(item.expires_at),
    ]);
  }
  
  return data.length;
}

async function migrateThresholds(connection, data) {
  const sql = `
    INSERT INTO threshold_configs 
    (id, person_id, heart_rate_min, heart_rate_max, blood_oxygen_min, body_temp_max, body_temp_min, steps_goal, sleep_goal_min, systolic_bp_max, systolic_bp_min, diastolic_bp_max, diastolic_bp_min, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
  `;
  
  for (const item of data) {
    await connection.execute(sql, [
      item.id,
      item.person_id,
      item.heart_rate_min || 60,
      item.heart_rate_max || 100,
      item.blood_oxygen_min || 95,
      item.body_temp_max || 37.3,
      item.body_temp_min || 36.0,
      item.steps_goal || 8000,
      item.sleep_goal_min || 480,
      item.systolic_bp_max || 140,
      item.systolic_bp_min || 90,
      item.diastolic_bp_max || 90,
      item.diastolic_bp_min || 60,
    ]);
  }
  
  return data.length;
}

// === 验证函数 ===

async function verifyMigration(connection) {
  const tables = [
    'monitored_persons',
    'users',
    'devices',
    'health_records',
    'alarm_records',
    'sleep_records',
    'sleep_sessions',
    'sleep_stage_events',
    'sleep_reports',
    'exercise_records',
    'exercise_reports',
    'stress_mood_records',
    'stress_mood_reports',
    'vascular_assessments',
    'vascular_assessment_reports',
    'threshold_configs'
  ];
  
  for (const table of tables) {
    const [rows] = await connection.execute(`SELECT COUNT(*) as count FROM ${table}`);
    console.log(`   ${table}: ${rows[0].count} 条记录`);
  }
}

main();
