import * as db from '@/lib/db';
import { createHealthAlarms } from '@/lib/health-alerts';

const SCENARIOS = ['normal', 'exercise', 'stress', 'night', 'sleep', 'sleep_anomaly', 'critical', 'mixed'];
const ANOMALY_TYPES = ['none', 'tachycardia', 'bradycardia', 'hypoxia', 'fever', 'hypertension', 'hypotension', 'combined'];
const ANOMALY_SEVERITIES = ['mild', 'moderate', 'severe'];
const EXERCISE_SPORT_TYPES = ['running', 'swimming', 'cycling', 'other'];
const SIMULATOR_SPORT_TYPES = ['auto', ...EXERCISE_SPORT_TYPES];

export const DEFAULT_SIMULATOR_CONFIG = {
  personIds: 'all',
  cycles: 0,
  intervalMs: 2000,
  stepMinutes: 15,
  scenario: 'mixed',
  sportPriorityMode: false,
  selectedSportType: 'auto',
  anomalyMode: false,
  anomalyType: 'none',
  anomalySeverity: 'moderate',
};

function clamp(value, min, max) {
  /*限制模拟值在指定区间内*/
  return Math.min(max, Math.max(min, value));
}

function randInt(min, max) {
  /*生成闭区间随机整数*/
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randFloat(min, max) {
  /*生成指定区间随机小数*/
  return Math.random() * (max - min) + min;
}

function wait(ms) {
  /*按毫秒延迟执行下一次模拟*/
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function shiftMinutes(baseTime, minutes) {
  /*基于时间对象平移指定分钟数*/
  return new Date(baseTime.getTime() + minutes * 60 * 1000);
}

function getRuntime() {
  /*读取或初始化全局模拟器运行时状态*/
  if (!globalThis.__healthSimulatorRuntime) {
    globalThis.__healthSimulatorRuntime = {
      running: false,
      config: { ...DEFAULT_SIMULATOR_CONFIG },
      cyclesCompleted: 0,
      timer: null,
      startedAt: null,
      lastRunAt: null,
      currentTime: null,
      lastSummary: null,
      lastError: null,
    };
  }

  return globalThis.__healthSimulatorRuntime;
}

function normalizePersonIds(personIds) {
  /*把模拟配置里的人员编号统一成数组或 all*/
  if (personIds === 'all') return 'all';
  if (!Array.isArray(personIds)) return 'all';

  const ids = personIds
    .map((value) => parseInt(String(value), 10))
    .filter((value) => !Number.isNaN(value));

  return ids.length > 0 ? ids : 'all';
}

export function normalizeSimulatorConfig(rawConfig = {}) {
  /*校验并补全模拟器配置项*/
  const scenario = SCENARIOS.includes(rawConfig.scenario) ? rawConfig.scenario : DEFAULT_SIMULATOR_CONFIG.scenario;
  const anomalyType = ANOMALY_TYPES.includes(rawConfig.anomalyType) ? rawConfig.anomalyType : DEFAULT_SIMULATOR_CONFIG.anomalyType;
  const anomalySeverity = ANOMALY_SEVERITIES.includes(rawConfig.anomalySeverity)
    ? rawConfig.anomalySeverity
    : DEFAULT_SIMULATOR_CONFIG.anomalySeverity;
  const selectedSportType = SIMULATOR_SPORT_TYPES.includes(rawConfig.selectedSportType)
    ? rawConfig.selectedSportType
    : DEFAULT_SIMULATOR_CONFIG.selectedSportType;

  return {
    personIds: normalizePersonIds(rawConfig.personIds ?? DEFAULT_SIMULATOR_CONFIG.personIds),
    cycles: Math.max(0, parseInt(String(rawConfig.cycles ?? DEFAULT_SIMULATOR_CONFIG.cycles), 10) || 0),
    intervalMs: Math.max(0, parseInt(String(rawConfig.intervalMs ?? DEFAULT_SIMULATOR_CONFIG.intervalMs), 10) || 0),
    stepMinutes: Math.max(1, parseInt(String(rawConfig.stepMinutes ?? DEFAULT_SIMULATOR_CONFIG.stepMinutes), 10) || 1),
    scenario,
    sportPriorityMode: Boolean(rawConfig.sportPriorityMode),
    selectedSportType,
    anomalyMode: Boolean(rawConfig.anomalyMode),
    anomalyType,
    anomalySeverity,
  };
}

function resolveScenario(baseScenario, time, sportPriorityMode = false) {
  /*根据时间和模式决定本轮模拟场景*/
  if (
    sportPriorityMode
    && ['mixed', 'normal', 'stress', 'exercise'].includes(baseScenario)
    && time.getHours() >= 6
    && time.getHours() < 22
  ) {
    return 'exercise';
  }

  if (baseScenario !== 'mixed') return baseScenario;

  const hour = time.getHours();
  if (hour >= 22 || hour < 6) return 'night';
  if ((hour >= 7 && hour < 9) || (hour >= 17 && hour < 19)) return 'exercise';
  if (hour >= 13 && hour < 16) return 'stress';
  return 'normal';
}

function getSeverityFactor(severity) {
  /*把异常严重程度转换成强度系数*/
  switch (severity) {
    case 'mild':
      return 0.6;
    case 'severe':
      return 1.5;
    default:
      return 1;
  }
}

/*按场景生成一组基础健康指标*/
function generateBaseMetrics(personAge, scenario) {
  const ageFactor = Math.max(-4, Math.min(8, Math.round((personAge - 40) / 8)));

  if (scenario === 'exercise') {
    return {
      heartRate: clamp(randInt(95, 135) + ageFactor, 75, 160),
      bloodOxygen: clamp(randInt(94, 98), 88, 100),
      bodyTemp: Number(randFloat(36.6, 37.4).toFixed(1)),
      systolicBP: clamp(randInt(125, 155) + Math.max(ageFactor, 0), 110, 185),
      diastolicBP: clamp(randInt(78, 95) + Math.max(Math.floor(ageFactor / 2), 0), 65, 110),
      steps: randInt(160, 600),
    };
  }

  if (scenario === 'stress') {
    return {
      heartRate: clamp(randInt(88, 118) + ageFactor, 70, 150),
      bloodOxygen: clamp(randInt(93, 97), 88, 100),
      bodyTemp: Number(randFloat(36.5, 37.2).toFixed(1)),
      systolicBP: clamp(randInt(130, 165) + Math.max(ageFactor, 0), 110, 190),
      diastolicBP: clamp(randInt(82, 102) + Math.max(Math.floor(ageFactor / 2), 0), 65, 115),
      steps: randInt(10, 80),
    };
  }

  if (scenario === 'night') {
    return {
      heartRate: clamp(randInt(52, 68) + Math.floor(ageFactor / 2), 45, 90),
      bloodOxygen: clamp(randInt(94, 99), 88, 100),
      bodyTemp: Number(randFloat(36.1, 36.6).toFixed(1)),
      systolicBP: clamp(randInt(96, 118) + Math.floor(ageFactor / 2), 85, 150),
      diastolicBP: clamp(randInt(60, 74) + Math.floor(ageFactor / 3), 50, 95),
      steps: randInt(0, 15),
    };
  }

  if (scenario === 'sleep') {
    return {
      heartRate: clamp(randInt(50, 64) + Math.floor(ageFactor / 3), 42, 88),
      bloodOxygen: clamp(randInt(95, 99), 88, 100),
      bodyTemp: Number(randFloat(36.0, 36.5).toFixed(1)),
      systolicBP: clamp(randInt(94, 116) + Math.floor(ageFactor / 3), 82, 145),
      diastolicBP: clamp(randInt(58, 72) + Math.floor(ageFactor / 4), 48, 90),
      steps: randInt(0, 5),
    };
  }

  if (scenario === 'sleep_anomaly') {
    return {
      heartRate: clamp(randInt(72, 92) + Math.floor(ageFactor / 3), 58, 115),
      bloodOxygen: clamp(randInt(91, 96), 85, 100),
      bodyTemp: Number(randFloat(36.4, 37.0).toFixed(1)),
      systolicBP: clamp(randInt(118, 142) + Math.floor(ageFactor / 3), 95, 170),
      diastolicBP: clamp(randInt(76, 92) + Math.floor(ageFactor / 4), 60, 105),
      steps: randInt(0, 8),
    };
  }

  if (scenario === 'critical') {
    return {
      heartRate: clamp(randInt(120, 155) + ageFactor, 100, 180),
      bloodOxygen: clamp(randInt(86, 93), 80, 100),
      bodyTemp: Number(randFloat(37.8, 39.2).toFixed(1)),
      systolicBP: clamp(randInt(160, 190) + Math.max(ageFactor, 0), 140, 220),
      diastolicBP: clamp(randInt(98, 118) + Math.max(Math.floor(ageFactor / 2), 0), 85, 130),
      steps: randInt(0, 30),
    };
  }

  return {
    heartRate: clamp(randInt(65, 88) + ageFactor, 50, 120),
    bloodOxygen: clamp(randInt(95, 99), 88, 100),
    bodyTemp: Number(randFloat(36.3, 36.8).toFixed(1)),
    systolicBP: clamp(randInt(110, 128) + Math.max(ageFactor, 0), 90, 165),
    diastolicBP: clamp(randInt(70, 82) + Math.max(Math.floor(ageFactor / 2), 0), 55, 100),
    steps: randInt(20, 140),
  };
}

/*把指定异常叠加到基础指标上*/
function applyAnomaly(metrics, anomalyType, anomalySeverity) {
  if (anomalyType === 'none') return metrics;

  const factor = getSeverityFactor(anomalySeverity);
  const nextMetrics = { ...metrics };

  if (anomalyType === 'tachycardia' || anomalyType === 'combined') {
    nextMetrics.heartRate = clamp(nextMetrics.heartRate + Math.round(22 * factor), 45, 190);
  }
  if (anomalyType === 'bradycardia') {
    nextMetrics.heartRate = clamp(nextMetrics.heartRate - Math.round(18 * factor), 35, 120);
  }
  if (anomalyType === 'hypoxia' || anomalyType === 'combined') {
    nextMetrics.bloodOxygen = clamp(nextMetrics.bloodOxygen - Math.round(5 * factor), 78, 100);
  }
  if (anomalyType === 'fever' || anomalyType === 'combined') {
    nextMetrics.bodyTemp = Number(clamp(nextMetrics.bodyTemp + 0.8 * factor, 35.5, 40.5).toFixed(1));
  }
  if (anomalyType === 'hypertension' || anomalyType === 'combined') {
    nextMetrics.systolicBP = clamp(nextMetrics.systolicBP + Math.round(24 * factor), 90, 220);
    nextMetrics.diastolicBP = clamp(nextMetrics.diastolicBP + Math.round(16 * factor), 50, 140);
  }
  if (anomalyType === 'hypotension') {
    nextMetrics.systolicBP = clamp(nextMetrics.systolicBP - Math.round(20 * factor), 70, 220);
    nextMetrics.diastolicBP = clamp(nextMetrics.diastolicBP - Math.round(12 * factor), 40, 140);
  }

  return nextMetrics;
}

/*汇总生成本轮最终健康指标*/
function generateMetrics(personAge, scenario, anomalyMode, anomalyType, anomalySeverity) {
  const baseMetrics = generateBaseMetrics(personAge, scenario);
  if (!anomalyMode) return baseMetrics;
  return applyAnomaly(baseMetrics, anomalyType, anomalySeverity);
}

/*决定本轮运动记录应采用的运动类型*/
function resolveExerciseSportType(personId, simulatedTime, selectedSportType = 'auto') {
  if (selectedSportType !== 'auto' && EXERCISE_SPORT_TYPES.includes(selectedSportType)) {
    return selectedSportType;
  }

  const hour = simulatedTime.getHours();
  if (hour >= 6 && hour < 10) return 'running';
  if (hour >= 10 && hour < 15) return 'swimming';
  if (hour >= 15 && hour < 21) return 'cycling';
  return EXERCISE_SPORT_TYPES[(personId + simulatedTime.getDate()) % EXERCISE_SPORT_TYPES.length];
}

/*生成运动记录的心率区间分布*/
function buildHeartRateZones(sportType, durationMin, averageHeartRate) {
  const profiles = {
    running: { extreme: 0.14, anaerobic: 0.24, aerobic: 0.34, fat_burn: 0.18, warm_up: 0.1 },
    swimming: { extreme: 0.11, anaerobic: 0.25, aerobic: 0.36, fat_burn: 0.18, warm_up: 0.1 },
    cycling: { extreme: 0.08, anaerobic: 0.2, aerobic: 0.35, fat_burn: 0.25, warm_up: 0.12 },
    other: { extreme: 0.05, anaerobic: 0.14, aerobic: 0.29, fat_burn: 0.31, warm_up: 0.21 },
  };
  const roundedDuration = Math.max(1, Math.round(durationMin));
  const ratios = { ...(profiles[sportType] || profiles.other) };

  if (averageHeartRate >= 155) {
    ratios.extreme += 0.06;
    ratios.anaerobic += 0.04;
    ratios.aerobic -= 0.04;
    ratios.fat_burn -= 0.04;
    ratios.warm_up -= 0.02;
  } else if (averageHeartRate <= 118) {
    ratios.extreme -= 0.03;
    ratios.anaerobic -= 0.04;
    ratios.aerobic -= 0.02;
    ratios.fat_burn += 0.04;
    ratios.warm_up += 0.05;
  }

  const keys = ['extreme', 'anaerobic', 'aerobic', 'fat_burn', 'warm_up'];
  const zones = {};
  let assigned = 0;
  keys.forEach((key, index) => {
    if (index === keys.length - 1) {
      zones[key] = Math.max(0, roundedDuration - assigned);
      return;
    }
    const minutes = Math.max(0, Math.round(roundedDuration * (ratios[key] || 0)));
    zones[key] = minutes;
    assigned += minutes;
  });
  return zones;
}

/*生成运动过程的分段配速数据*/
function buildPaceSegments(basePace, durationMin, sportType) {
  const segmentCount = Math.max(4, Math.min(8, Math.round(durationMin / 6)));
  const varianceBySport = {
    running: 0.22,
    swimming: 1.5,
    cycling: 0.18,
    other: 0.32,
  };
  const variance = varianceBySport[sportType] || 0.2;

  return Array.from({ length: segmentCount }, (_, index) => {
    const direction = index % 2 === 0 ? -1 : 1;
    const wave = (index % 3) * 0.25 + 0.4;
    return {
      minute: Math.max(1, Math.round(((index + 1) / segmentCount) * durationMin)),
      pace_min_per_km: Number(Math.max(0.5, basePace + direction * variance * wave).toFixed(2)),
    };
  });
}

/*根据运动表现估算体能年龄*/
function estimateFitnessAge(personAge, averageHeartRate, durationMin, sportType) {
  const sportBonus = {
    running: 4,
    swimming: 3,
    cycling: 2,
    other: 1,
  }[sportType] || 1;
  const durationBonus = Math.min(6, Math.round(durationMin / 15));
  const heartPenalty = Math.max(0, Math.round((averageHeartRate - 130) / 10));
  return clamp(personAge - sportBonus - durationBonus + heartPenalty, 18, 80);
}

/*组装一条完整的模拟运动记录载荷*/
function generateExerciseRecordPayload(person, simulatedTime, config, metrics, recordedAtIso) {
  const sportType = resolveExerciseSportType(person.id, simulatedTime, config.selectedSportType);
  const durationMin = clamp(config.stepMinutes + randInt(-3, 8), 8, 90);
  const pauseCount = randInt(0, sportType === 'swimming' ? 1 : 2);

  const paceBySport = {
    running: randFloat(5.2, 7.4),
    swimming: randFloat(25, 40),
    cycling: randFloat(2.4, 3.8),
    other: randFloat(8, 12),
  };

  let distanceKm = durationMin / paceBySport[sportType];
  if (sportType === 'swimming') {
    distanceKm = clamp(distanceKm, 0.3, 2.2);
  } else if (sportType === 'cycling') {
    distanceKm = clamp(distanceKm, 2, 22);
  } else if (sportType === 'running') {
    distanceKm = clamp(distanceKm, 1, 12);
  } else {
    distanceKm = clamp(distanceKm, 0.8, 6);
  }

  const endedAt = new Date(recordedAtIso);
  const startedAt = shiftMinutes(endedAt, -durationMin);
  const estimatedCalories = Math.max(
    30,
    Math.round(
      durationMin
      * {
        running: 11.5,
        swimming: 10.5,
        cycling: 8.2,
        other: 7.3,
      }[sportType]
    )
  );
  const averageHeartRate = clamp(
    Math.round(metrics.heartRate + randInt(-6, 10) + (sportType === 'running' ? 4 : sportType === 'other' ? -6 : 0)),
    88,
    182
  );
  const paceMinPerKm = Number((durationMin / distanceKm).toFixed(2));
  const averageSpeedKmh = Number(((distanceKm / durationMin) * 60).toFixed(2));
  const fitnessAge = estimateFitnessAge(person.age, averageHeartRate, durationMin, sportType);
  const heartRateZones = buildHeartRateZones(sportType, durationMin, averageHeartRate);
  const paceSegments = buildPaceSegments(paceMinPerKm, durationMin, sportType);

  return {
    personId: person.id,
    sportType,
    durationMin,
    distanceKm: Number(distanceKm.toFixed(2)),
    calories: estimatedCalories,
    averageSpeedKmh,
    averageHeartRate,
    fitnessAge,
    heartRateZones,
    paceSegments,
    notes: `手环自动识别 · ${config.scenario === 'mixed' ? '混合场景运动片段' : '模拟运动模式'}`,
    startedAt: startedAt.toISOString(),
    endedAt: endedAt.toISOString(),
    pauseCount,
    paceMinPerKm,
    sourceMetrics: {
      heartRate: metrics.heartRate,
      steps: metrics.steps,
    },
  };
}

/*在运动场景下创建模拟运动记录*/
async function createExerciseSimulationRecord(person, simulatedTime, config, metrics, recordedAtIso) {
  if (resolveScenario(config.scenario, simulatedTime, config.sportPriorityMode) !== 'exercise') {
    return null;
  }

  const payload = generateExerciseRecordPayload(person, simulatedTime, config, metrics, recordedAtIso);
  const record = await db.exerciseRecords.create(payload);

  return {
    id: record.id,
    sportType: payload.sportType,
    durationMin: payload.durationMin,
    distanceKm: payload.distanceKm,
    calories: payload.calories,
    paceMinPerKm: payload.paceMinPerKm,
    averageSpeedKmh: payload.averageSpeedKmh,
    averageHeartRate: payload.averageHeartRate,
    fitnessAge: payload.fitnessAge,
    heartRateZones: payload.heartRateZones,
    paceSegments: payload.paceSegments,
    pauseCount: payload.pauseCount,
  };
}

const SLEEP_STAGE_LABELS = {
  awake: '清醒',
  light: '浅睡',
  deep: '深睡',
  rem: 'REM',
};

const SLEEP_STAGE_TEMPLATES = {
  normal: [
    { stage: 'awake', weight: 1 },
    { stage: 'light', weight: 3 },
    { stage: 'deep', weight: 5 },
    { stage: 'light', weight: 2 },
    { stage: 'rem', weight: 2 },
    { stage: 'light', weight: 2 },
    { stage: 'deep', weight: 4 },
    { stage: 'light', weight: 2 },
    { stage: 'rem', weight: 3 },
    { stage: 'light', weight: 2 },
    { stage: 'deep', weight: 2 },
    { stage: 'rem', weight: 3 },
    { stage: 'light', weight: 1 },
  ],
  anomaly: [
    { stage: 'awake', weight: 2 },
    { stage: 'light', weight: 4 },
    { stage: 'awake', weight: 1 },
    { stage: 'light', weight: 3 },
    { stage: 'deep', weight: 2 },
    { stage: 'awake', weight: 1 },
    { stage: 'light', weight: 3 },
    { stage: 'rem', weight: 2 },
    { stage: 'awake', weight: 1 },
    { stage: 'light', weight: 3 },
    { stage: 'deep', weight: 1 },
    { stage: 'awake', weight: 1 },
    { stage: 'rem', weight: 2 },
    { stage: 'light', weight: 3 },
    { stage: 'awake', weight: 1 },
  ],
};

/*按总轮次数量扩展睡眠阶段模板*/
function scaleSleepStagePlan(template, totalEpochs) {
  const totalWeight = template.reduce((sum, item) => sum + item.weight, 0);
  const allocations = template.map((item) => ({
    ...item,
    count: Math.max(1, Math.round((item.weight / totalWeight) * totalEpochs)),
  }));

  let diff = totalEpochs - allocations.reduce((sum, item) => sum + item.count, 0);
  let index = allocations.length - 1;
  while (diff !== 0 && allocations.length > 0) {
    const current = allocations[index];
    if (diff > 0) {
      current.count += 1;
      diff -= 1;
    } else if (current.count > 1) {
      current.count -= 1;
      diff += 1;
    }
    index = index === 0 ? allocations.length - 1 : index - 1;
  }

  return allocations.flatMap((item) => Array.from({ length: item.count }, () => item.stage));
}

/*按场景生成本次睡眠模拟的阶段计划*/
function buildSleepStagePlan(totalEpochs, scenario, anomalyMode) {
  const template = scenario === 'sleep_anomaly' || anomalyMode ? SLEEP_STAGE_TEMPLATES.anomaly : SLEEP_STAGE_TEMPLATES.normal;
  return scaleSleepStagePlan(template, totalEpochs);
}

/*为指定睡眠阶段生成一组睡眠指标*/
function buildSleepStageMetrics(personAge, stage, scenario, anomalyMode, anomalyType, anomalySeverity) {
  const ageFactor = Math.max(-4, Math.min(8, Math.round((personAge - 40) / 8)));
  const stageProfiles = {
    awake: {
      heartRate: [66, 84],
      bloodOxygen: [93, 98],
      bodyTemp: [36.3, 36.7],
      systolicBP: [108, 128],
      diastolicBP: [68, 82],
      steps: [0, 6],
      movement: [3, 5],
      respiratoryRate: [15, 18],
    },
    light: {
      heartRate: [56, 66],
      bloodOxygen: [95, 99],
      bodyTemp: [36.1, 36.5],
      systolicBP: [96, 114],
      diastolicBP: [60, 72],
      steps: [0, 2],
      movement: [1, 3],
      respiratoryRate: [12, 15],
    },
    deep: {
      heartRate: [48, 58],
      bloodOxygen: [96, 99],
      bodyTemp: [36.0, 36.4],
      systolicBP: [92, 108],
      diastolicBP: [56, 68],
      steps: [0, 1],
      movement: [0, 1],
      respiratoryRate: [10, 13],
    },
    rem: {
      heartRate: [58, 74],
      bloodOxygen: [94, 98],
      bodyTemp: [36.1, 36.5],
      systolicBP: [98, 116],
      diastolicBP: [60, 74],
      steps: [0, 2],
      movement: [1, 3],
      respiratoryRate: [12, 16],
    },
  };

  const profile = stageProfiles[stage] || stageProfiles.light;
  const metrics = {
    heartRate: clamp(randInt(profile.heartRate[0], profile.heartRate[1]) + Math.floor(ageFactor / 3), 42, 160),
    bloodOxygen: clamp(randInt(profile.bloodOxygen[0], profile.bloodOxygen[1]), 84, 100),
    bodyTemp: Number(randFloat(profile.bodyTemp[0], profile.bodyTemp[1]).toFixed(1)),
    systolicBP: clamp(randInt(profile.systolicBP[0], profile.systolicBP[1]) + Math.max(ageFactor, 0), 82, 180),
    diastolicBP: clamp(randInt(profile.diastolicBP[0], profile.diastolicBP[1]) + Math.max(Math.floor(ageFactor / 2), 0), 48, 110),
    steps: randInt(profile.steps[0], profile.steps[1]),
    movementLevel: randInt(profile.movement[0], profile.movement[1]),
    respiratoryRate: randInt(profile.respiratoryRate[0], profile.respiratoryRate[1]),
  };

  if (scenario === 'sleep_anomaly' || anomalyMode) {
    if (stage === 'awake') {
      metrics.heartRate = clamp(metrics.heartRate + randInt(6, 12), 42, 170);
      metrics.movementLevel = clamp(metrics.movementLevel + 1, 0, 5);
    }
    if (stage === 'deep') {
      metrics.bloodOxygen = clamp(metrics.bloodOxygen - randInt(1, 3), 84, 100);
    }
    if (stage === 'rem') {
      metrics.heartRate = clamp(metrics.heartRate + randInt(3, 8), 42, 170);
    }
    if (anomalyType === 'hypoxia' || anomalyType === 'combined') {
      metrics.bloodOxygen = clamp(metrics.bloodOxygen - randInt(2, 5), 82, 100);
    }
  }

  const adjusted = applyAnomaly(
    {
      heartRate: metrics.heartRate,
      bloodOxygen: metrics.bloodOxygen,
      bodyTemp: metrics.bodyTemp,
      systolicBP: metrics.systolicBP,
      diastolicBP: metrics.diastolicBP,
      steps: metrics.steps,
    },
    anomalyMode ? anomalyType : 'none',
    anomalySeverity
  );

  return {
    ...adjusted,
    movementLevel: metrics.movementLevel,
    respiratoryRate: metrics.respiratoryRate,
  };
}

/*根据睡眠事件汇总生成睡眠记录*/
function summarizeSleepSession(personId, session, events, config, completedAtIso) {
  const epochMinutes = session.epoch_minutes;
  const deepSleepMin = events.filter((event) => event.stage === 'deep').length * epochMinutes;
  const lightSleepMin = events.filter((event) => event.stage === 'light').length * epochMinutes;
  const remSleepMin = events.filter((event) => event.stage === 'rem').length * epochMinutes;
  const awakeMin = events.filter((event) => event.stage === 'awake').length * epochMinutes;
  const totalMinutes = deepSleepMin + lightSleepMin + remSleepMin + awakeMin;

  let score =
    84
    - Math.abs(totalMinutes - 450) * 0.08
    - awakeMin * 0.35
    + deepSleepMin * 0.05
    + remSleepMin * 0.03;

  if (session.scenario === 'sleep_anomaly') {
    score -= 18;
  } else if (config.anomalyMode) {
    const factor = getSeverityFactor(config.anomalySeverity);
    score -= 8 * factor;
    if (config.anomalyType === 'combined' || config.anomalyType === 'hypoxia') score -= 6;
    if (config.anomalyType === 'tachycardia' || config.anomalyType === 'hypertension') score -= 4;
  }

  return {
    person_id: personId,
    source_sleep_session_id: session.id,
    source_scenario: session.scenario,
    start_time: session.session_start_time,
    end_time: session.session_end_time,
    deep_sleep_min: deepSleepMin,
    light_sleep_min: lightSleepMin,
    rem_sleep_min: remSleepMin,
    awake_min: awakeMin,
    score: Math.round(clamp(score, 35, 96)),
    recorded_at: completedAtIso,
  };
}

/*确保当前人员存在一个活动中的睡眠会话*/
async function ensureSleepSession(person, recordedAtIso, config) {
  let session = await db.sleepSessions.getActiveByPersonId(person.id);
  if (session) {
    return session;
  }

  const plannedEpochs = config.cycles > 0 ? config.cycles : 24;
  const epochMinutes = Math.max(5, config.stepMinutes);
  const totalMinutes = plannedEpochs * epochMinutes;
  const sessionEndTime = new Date(recordedAtIso);
  const sessionStartTime = new Date(sessionEndTime.getTime() - totalMinutes * 60 * 1000);

  session = await db.sleepSessions.create({
    person_id: person.id,
    scenario: config.scenario,
    source_scenario: config.scenario,
    status: 'active',
    demo_mode: true,
    planned_epochs: plannedEpochs,
    completed_epochs: 0,
    epoch_minutes: epochMinutes,
    session_start_time: sessionStartTime.toISOString(),
    session_end_time: sessionEndTime.toISOString(),
    current_stage: null,
    stage_plan: buildSleepStagePlan(plannedEpochs, config.scenario, config.anomalyMode),
    report_generated: false,
    recorded_at: recordedAtIso,
  });

  return session;
}

/*推进睡眠会话并写入当前阶段事件*/
async function advanceSleepSession(person, recordedAtIso, config) {
  if (config.scenario !== 'sleep' && config.scenario !== 'sleep_anomaly') {
    return null;
  }

  let session = await ensureSleepSession(person, recordedAtIso, config);
  const currentEpoch = session.completed_epochs || 0;
  const stage = session.stage_plan[currentEpoch] || session.stage_plan[session.stage_plan.length - 1] || 'light';
  const simulatedAt = new Date(new Date(session.session_start_time).getTime() + currentEpoch * session.epoch_minutes * 60 * 1000).toISOString();
  const metrics = buildSleepStageMetrics(person.age, stage, config.scenario, config.anomalyMode, config.anomalyType, config.anomalySeverity);

  await db.sleepStageEvents.insert([
    {
      session_id: session.id,
      person_id: person.id,
      epoch_index: currentEpoch,
      stage,
      simulated_at: simulatedAt,
      heart_rate: metrics.heartRate,
      blood_oxygen: metrics.bloodOxygen,
      body_temp: metrics.bodyTemp,
      movement_level: metrics.movementLevel,
      respiratory_rate: metrics.respiratoryRate,
      recorded_at: recordedAtIso,
    },
  ]);

  session = await db.sleepSessions.update(session.id, {
    completed_epochs: currentEpoch + 1,
    current_stage: stage,
    recorded_at: recordedAtIso,
  });

  const progressPercent = Math.round(((currentEpoch + 1) / session.planned_epochs) * 100);

  if (currentEpoch + 1 < session.planned_epochs) {
    return {
      session,
      metrics,
      currentStage: stage,
      currentStageLabel: SLEEP_STAGE_LABELS[stage] || stage,
      progressPercent,
      totalMinutes: session.planned_epochs * session.epoch_minutes,
      completed: false,
      reportGenerated: false,
      record: null,
      report: null,
    };
  }

  const events = await db.sleepStageEvents.getBySessionId(session.id);
  const sleepRecordPayload = summarizeSleepSession(person.id, session, events, config, recordedAtIso);
  const [sleepRecord] = await db.sleepRecords.insert([sleepRecordPayload]);
  const report = await db.sleepReports.createFromSleepRecord(person.id, sleepRecord, { generatedAt: recordedAtIso });
  session = await db.sleepSessions.update(session.id, {
    status: 'completed',
    current_stage: null,
    report_generated: true,
    sleep_record_id: sleepRecord.id,
    sleep_report_id: report.id,
    completed_at: recordedAtIso,
    recorded_at: recordedAtIso,
  });

  return {
    session,
    metrics,
    currentStage: stage,
    currentStageLabel: SLEEP_STAGE_LABELS[stage] || stage,
    progressPercent: 100,
    totalMinutes: session.planned_epochs * session.epoch_minutes,
    completed: true,
    reportGenerated: true,
    record: sleepRecord,
    report,
  };
}

/*根据模拟指标生成并写入报警记录*/
async function createAlarms(personId, deviceId, recordedAtIso, metrics, thresholds) {
  const alarms = await createHealthAlarms({
    personId,
    deviceId,
    recordedAt: recordedAtIso,
    thresholds,
    measurements: {
      heart_rate: metrics.heartRate,
      blood_oxygen: metrics.bloodOxygen,
      systolic_bp: metrics.systolicBP,
      diastolic_bp: metrics.diastolicBP,
      body_temp: metrics.bodyTemp,
    },
  });

  return alarms.length;
}

/*按当天血压记录刷新血管弹性评估结果*/
async function refreshTodayVascularAssessment(personId, datePrefix) {
  const startDate = `${datePrefix}T00:00:00.000Z`;
  const endDate = `${datePrefix}T23:59:59.999Z`;
  const existingAssessments = await db.vascularAssessments.getByDateRange(personId, startDate, endDate);

  for (const assessment of existingAssessments) {
    await db.vascularAssessments.delete(assessment.id);
  }

  return db.vascularAssessments.assessFromHealthRecords(personId, datePrefix);
}

/*解析本轮参与模拟的人员列表*/
async function resolvePersons(personIds) {
  /*解析本轮模拟需要处理的人员列表*/
  const persons = await db.monitoredPersons.getAllActive();
  if (personIds === 'all') return persons;
  return persons.filter((person) => personIds.includes(person.id));
}

/*推导批量模拟开始执行的初始时间*/
async function resolveInitialSimulationTime(config) {
  /*根据历史记录推导批量模拟的起始时间*/
  const persons = await resolvePersons(config.personIds);
  const now = new Date();
  
  // 获取所有人员的最新非未来记录
  const latestRecords = await Promise.all(
    persons.map((person) => db.healthRecords.getLatestByPersonId(person.id))
  );
  
  // 找到最新的非未来记录时间
  let latestTimestamp = now.getTime();
  for (const record of latestRecords) {
    if (record?.recorded_at) {
      const recordTime = new Date(record.recorded_at).getTime();
      // 只考虑过去或现在的记录，不考虑未来记录
      if (recordTime <= now.getTime() && recordTime > latestTimestamp) {
        latestTimestamp = recordTime;
      }
    }
  }
  
  // 从最新记录时间开始模拟，确保生成的数据是新的
  return new Date(latestTimestamp + config.stepMinutes * 60 * 1000);
}

export async function runSimulationCycle(inputConfig, simulatedTime = new Date()) {
  /*执行一次完整模拟周期并写入健康、报警、睡眠和运动数据*/
  const config = normalizeSimulatorConfig(inputConfig);
  const persons = await resolvePersons(config.personIds);
  const summaries = [];
  let totalAlarms = 0;

  for (const person of persons) {
    const thresholds = await db.thresholds.get(person.id);
    const personDevices = await db.devices.getByPersonId(person.id);
    const device = personDevices[0] || null;
    const scenario = resolveScenario(config.scenario, simulatedTime, config.sportPriorityMode);
    const recordedAtIso = new Date().toISOString();
    const sleepState = await advanceSleepSession(person, recordedAtIso, { ...config, scenario });
    const metrics = sleepState?.metrics || generateMetrics(person.age, scenario, config.anomalyMode, config.anomalyType, config.anomalySeverity);
    const exerciseState = await createExerciseSimulationRecord(person, simulatedTime, { ...config, scenario }, metrics, recordedAtIso);

    console.log(`模拟数据: person_id=${person.id}, 时间=${recordedAtIso}, 心率=${metrics.heartRate}`);
    
    // 发送调试日志
    try {
      await fetch('http://localhost:9321/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'simulator_data_generated',
          level: 'info',
          message: `生成模拟数据: person_id=${person.id}, time=${recordedAtIso}`,
          data: {
            personId: person.id,
            simulatedTime: recordedAtIso,
            heartRate: metrics.heartRate,
            systolicBP: metrics.systolicBP,
            diastolicBP: metrics.diastolicBP
          }
        })
      });
    } catch (err) {
      console.warn('调试日志发送失败:', err.message);
    }
    
    const inserted = await db.healthRecords.insert([{
      person_id: person.id,
      device_id: device?.id ?? null,
      heart_rate: metrics.heartRate,
      blood_oxygen: metrics.bloodOxygen,
      systolic_bp: metrics.systolicBP,
      diastolic_bp: metrics.diastolicBP,
      body_temp: metrics.bodyTemp,
      steps: metrics.steps,
      recorded_at: recordedAtIso,
    }]);
    
    console.log(`插入结果: ${inserted ? inserted.length : 0} 条记录`);
    
    // 发送插入结果调试日志
    try {
      await fetch('http://localhost:9321/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'database_insert_result',
          level: inserted && inserted.length > 0 ? 'info' : 'warn',
          message: `数据库插入结果: ${inserted ? inserted.length : 0} 条记录`,
          data: {
            personId: person.id,
            insertedCount: inserted ? inserted.length : 0,
            recordId: inserted && inserted.length > 0 ? inserted[0].id : null
          }
        })
      });
    } catch (err) {
      console.warn('调试日志发送失败:', err.message);
    }

    const alarmCount = await createAlarms(person.id, device?.id ?? null, recordedAtIso, metrics, thresholds);
    totalAlarms += alarmCount;

    await db.stressMoodRecords.createFromHeartRate(person.id, metrics.heartRate, recordedAtIso);
    const vascular = await refreshTodayVascularAssessment(person.id, recordedAtIso.split('T')[0]);

    if (device) {
      await db.devices.update(device.id, {
        battery_level: Math.max(5, (device.battery_level ?? 100) - randInt(0, 2)),
        last_sync_at: recordedAtIso,
        status: 'online',
      });
    }

    summaries.push({
      personId: person.id,
      personName: person.name,
      scenario,
      alarmCount,
      metrics: {
        heartRate: metrics.heartRate,
        bloodOxygen: metrics.bloodOxygen,
        bodyTemp: metrics.bodyTemp,
        bloodPressure: `${metrics.systolicBP}/${metrics.diastolicBP}`,
        steps: metrics.steps,
      },
      exercise: exerciseState,
      vascularScore: vascular?.health_score ?? null,
      sleep: sleepState
        ? {
            score: sleepState.record?.score ?? null,
            durationMinutes: sleepState.totalMinutes,
            currentStage: sleepState.currentStageLabel,
            progressPercent: sleepState.progressPercent,
            status: sleepState.completed ? 'completed' : 'running',
            reportGenerated: sleepState.reportGenerated,
          }
        : null,
    });
  }

  return {
    simulatedAt: simulatedTime.toISOString(),
    personCount: summaries.length,
    totalAlarms,
    summaries,
  };
}

/*提取可返回给前端的模拟器运行快照*/
function getSerializableRuntimeState() {
  /*提取可安全返回给前端的模拟器状态快照*/
  const runtime = getRuntime();
  return {
    running: runtime.running,
    config: runtime.config,
    cyclesCompleted: runtime.cyclesCompleted,
    startedAt: runtime.startedAt,
    lastRunAt: runtime.lastRunAt,
    currentTime: runtime.currentTime?.toISOString?.() ?? null,
    lastSummary: runtime.lastSummary,
    lastError: runtime.lastError,
  };
}

/*执行后台定时模拟的一次轮询任务*/
async function executeBackgroundTick() {
  /*驱动后台循环模式下的单次模拟执行*/
  const runtime = getRuntime();
  if (!runtime.running) return;

  try {
    // 使用当前时间而不是模拟时间
    const currentTime = new Date();
    const summary = await runSimulationCycle(runtime.config, currentTime);
    runtime.lastSummary = summary;
    runtime.lastRunAt = summary.simulatedAt;
    runtime.cyclesCompleted += 1;
    // 不再维护模拟时间线，使用当前时间
    runtime.currentTime = currentTime;
    runtime.lastError = null;

    if (runtime.config.cycles > 0 && runtime.cyclesCompleted >= runtime.config.cycles) {
      runtime.running = false;
      runtime.timer = null;
      return;
    }
  } catch (error) {
    runtime.lastError = error instanceof Error ? error.message : '模拟执行失败';
    runtime.running = false;
    runtime.timer = null;
    return;
  }

  if (!runtime.running) return;

  runtime.timer = setTimeout(() => {
    runtime.timer = null;
    void executeBackgroundTick();
  }, runtime.config.intervalMs);
}

export function getSimulatorStatus() {
  /*获取当前模拟器运行状态*/
  return getSerializableRuntimeState();
}

export function stopSimulator() {
  /*停止后台模拟，并关闭所有活跃睡眠会话*/
  const runtime = getRuntime();
  if (runtime.timer) {
    clearTimeout(runtime.timer);
    runtime.timer = null;
  }
  const snapshot = db.exportDB();
  for (const session of snapshot.sleep_sessions || []) {
    if (session.status === 'active') {
      void db.sleepSessions.update(session.id, {
        status: 'stopped',
        current_stage: null,
      });
    }
  }
  runtime.running = false;
  return getSerializableRuntimeState();
}

export async function startSimulator(rawConfig = {}) {
  /*启动后台定时模拟任务*/
  const runtime = getRuntime();
  if (runtime.running) {
    return getSerializableRuntimeState();
  }

  // 初始化数据库
  db.initDB();
  
  runtime.config = normalizeSimulatorConfig(rawConfig);
  runtime.running = true;
  runtime.cyclesCompleted = 0;
  runtime.startedAt = new Date().toISOString();
  runtime.lastRunAt = null;
  // 使用当前时间而不是模拟时间
  runtime.currentTime = new Date();
  runtime.lastSummary = null;
  runtime.lastError = null;

  // 启动后台执行循环
  setTimeout(() => {
    void executeBackgroundTick();
  }, 0);
  
  return getSerializableRuntimeState();
}

export async function runSimulationCycles(rawConfig = {}) {
  /*按指定轮数顺序执行模拟，常用于手动批量生成数据*/
  const config = normalizeSimulatorConfig(rawConfig);
  let simulatedTime = await resolveInitialSimulationTime(config);
  const results = [];

  const cycles = config.cycles > 0 ? config.cycles : 1;
  for (let index = 0; index < cycles; index += 1) {
    const result = await runSimulationCycle(config, simulatedTime);
    results.push(result);
    simulatedTime = new Date(simulatedTime.getTime() + config.stepMinutes * 60 * 1000);

    if (index < cycles - 1 && config.intervalMs > 0) {
      await wait(config.intervalMs);
    }
  }

  return results;
}

export const simulatorMeta = {
  scenarios: SCENARIOS,
  anomalyTypes: ANOMALY_TYPES,
  anomalySeverities: ANOMALY_SEVERITIES,
};
