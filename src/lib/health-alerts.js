import * as db from '@/lib/db';

function isFiniteNumber(value) {
  /*判断输入是否为有效数字*/
  return typeof value === 'number' && Number.isFinite(value);
}

function normalizeThresholdNumber(value) {
  /*把阈值配置安全转换成数字*/
  const normalized = Number(value);
  return Number.isFinite(normalized) ? normalized : null;
}

export function buildHealthAlarmRecords({ personId, deviceId = null, recordedAt, measurements, thresholds }) {
  /*根据健康指标和阈值生成待插入的报警记录数组*/
  const createdAt = recordedAt || new Date().toISOString();
  const alarmRecords = [];

  const heartRate = measurements.heart_rate;
  const bloodOxygen = measurements.blood_oxygen;
  const systolicBP = measurements.systolic_bp;
  const diastolicBP = measurements.diastolic_bp;
  const bodyTemp = measurements.body_temp;

  const heartRateMax = normalizeThresholdNumber(thresholds?.heart_rate_max);
  const heartRateMin = normalizeThresholdNumber(thresholds?.heart_rate_min);
  const bloodOxygenMin = normalizeThresholdNumber(thresholds?.blood_oxygen_min);
  const bodyTempMax = normalizeThresholdNumber(thresholds?.body_temp_max);
  const bodyTempMin = normalizeThresholdNumber(thresholds?.body_temp_min);
  const systolicBPMax = normalizeThresholdNumber(thresholds?.systolic_bp_max);
  const systolicBPMin = normalizeThresholdNumber(thresholds?.systolic_bp_min);
  const diastolicBPMax = normalizeThresholdNumber(thresholds?.diastolic_bp_max);
  const diastolicBPMin = normalizeThresholdNumber(thresholds?.diastolic_bp_min);

  if (isFiniteNumber(heartRate) && heartRateMax !== null && heartRate > heartRateMax) {
    alarmRecords.push({
      person_id: personId,
      device_id: deviceId,
      alarm_type: 'heart_rate_high',
      alarm_level: heartRate > 120 ? 'critical' : 'warning',
      message: `心率过高: ${heartRate} bpm`,
      value: heartRate,
      threshold: heartRateMax,
      created_at: createdAt,
    });
  }

  if (isFiniteNumber(heartRate) && heartRateMin !== null && heartRate < heartRateMin) {
    alarmRecords.push({
      person_id: personId,
      device_id: deviceId,
      alarm_type: 'heart_rate_low',
      alarm_level: heartRate < 45 ? 'critical' : 'warning',
      message: `心率过低: ${heartRate} bpm`,
      value: heartRate,
      threshold: heartRateMin,
      created_at: createdAt,
    });
  }

  if (isFiniteNumber(bloodOxygen) && bloodOxygenMin !== null && bloodOxygen < bloodOxygenMin) {
    alarmRecords.push({
      person_id: personId,
      device_id: deviceId,
      alarm_type: 'blood_oxygen_low',
      alarm_level: bloodOxygen < 90 ? 'critical' : 'warning',
      message: `血氧过低: ${bloodOxygen}%`,
      value: bloodOxygen,
      threshold: bloodOxygenMin,
      created_at: createdAt,
    });
  }

  if (isFiniteNumber(bodyTemp) && bodyTempMax !== null && bodyTemp > bodyTempMax) {
    alarmRecords.push({
      person_id: personId,
      device_id: deviceId,
      alarm_type: 'fever',
      alarm_level: bodyTemp >= 38.5 ? 'critical' : 'warning',
      message: `体温偏高: ${bodyTemp}°C`,
      value: bodyTemp,
      threshold: bodyTempMax,
      created_at: createdAt,
    });
  }

  if (isFiniteNumber(bodyTemp) && bodyTempMin !== null && bodyTemp < bodyTempMin) {
    alarmRecords.push({
      person_id: personId,
      device_id: deviceId,
      alarm_type: 'body_temp_low',
      alarm_level: bodyTemp <= 35.5 ? 'critical' : 'warning',
      message: `体温偏低: ${bodyTemp}°C`,
      value: bodyTemp,
      threshold: bodyTempMin,
      created_at: createdAt,
    });
  }

  if (isFiniteNumber(systolicBP) && systolicBPMax !== null && systolicBP > systolicBPMax) {
    alarmRecords.push({
      person_id: personId,
      device_id: deviceId,
      alarm_type: 'systolic_bp_high',
      alarm_level: systolicBP >= 160 ? 'critical' : 'warning',
      message: `收缩压过高: ${systolicBP} mmHg`,
      value: systolicBP,
      threshold: systolicBPMax,
      created_at: createdAt,
    });
  }

  if (isFiniteNumber(systolicBP) && systolicBPMin !== null && systolicBP < systolicBPMin) {
    alarmRecords.push({
      person_id: personId,
      device_id: deviceId,
      alarm_type: 'systolic_bp_low',
      alarm_level: systolicBP <= 85 ? 'critical' : 'warning',
      message: `收缩压过低: ${systolicBP} mmHg`,
      value: systolicBP,
      threshold: systolicBPMin,
      created_at: createdAt,
    });
  }

  if (isFiniteNumber(diastolicBP) && diastolicBPMax !== null && diastolicBP > diastolicBPMax) {
    alarmRecords.push({
      person_id: personId,
      device_id: deviceId,
      alarm_type: 'diastolic_bp_high',
      alarm_level: diastolicBP >= 100 ? 'critical' : 'warning',
      message: `舒张压过高: ${diastolicBP} mmHg`,
      value: diastolicBP,
      threshold: diastolicBPMax,
      created_at: createdAt,
    });
  }

  if (isFiniteNumber(diastolicBP) && diastolicBPMin !== null && diastolicBP < diastolicBPMin) {
    alarmRecords.push({
      person_id: personId,
      device_id: deviceId,
      alarm_type: 'diastolic_bp_low',
      alarm_level: diastolicBP <= 55 ? 'critical' : 'warning',
      message: `舒张压过低: ${diastolicBP} mmHg`,
      value: diastolicBP,
      threshold: diastolicBPMin,
      created_at: createdAt,
    });
  }

  return alarmRecords;
}

export async function createHealthAlarms({ personId, deviceId = null, recordedAt, measurements, thresholds }) {
  /*生成报警记录并写入报警表*/
  const alarmRecords = buildHealthAlarmRecords({
    personId,
    deviceId,
    recordedAt,
    measurements,
    thresholds,
  });

  if (alarmRecords.length === 0) {
    return [];
  }

  return db.alarms.insert(alarmRecords);
}
