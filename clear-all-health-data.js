const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'database.json');

try {
  if (!fs.existsSync(DB_FILE)) {
    console.log('Database file does not exist.');
    process.exit(0);
  }

  const rawData = fs.readFileSync(DB_FILE, 'utf8');
  const db = JSON.parse(rawData);

  console.log('Current database counts:');
  console.log('- Health records:', db.health_records?.length || 0);
  console.log('- Sleep records:', db.sleep_records?.length || 0);
  console.log('- Sleep sessions:', db.sleep_sessions?.length || 0);
  console.log('- Sleep stage events:', db.sleep_stage_events?.length || 0);
  console.log('- Sleep reports:', db.sleep_reports?.length || 0);
  console.log('- Exercise records:', db.exercise_records?.length || 0);
  console.log('- Exercise reports:', db.exercise_reports?.length || 0);
  console.log('- Stress mood records:', db.stress_mood_records?.length || 0);
  console.log('- Stress mood reports:', db.stress_mood_reports?.length || 0);
  console.log('- Vascular assessments:', db.vascular_assessments?.length || 0);
  console.log('- Vascular assessment reports:', db.vascular_assessment_reports?.length || 0);
  console.log('- Alarms:', db.alarms?.length || 0);

  // Clear all health-related data
  if (db.health_records) db.health_records = [];
  if (db.sleep_records) db.sleep_records = [];
  if (db.sleep_sessions) db.sleep_sessions = [];
  if (db.sleep_stage_events) db.sleep_stage_events = [];
  if (db.sleep_reports) db.sleep_reports = [];
  if (db.exercise_records) db.exercise_records = [];
  if (db.exercise_reports) db.exercise_reports = [];
  if (db.stress_mood_records) db.stress_mood_records = [];
  if (db.stress_mood_reports) db.stress_mood_reports = [];
  if (db.vascular_assessments) db.vascular_assessments = [];
  if (db.vascular_assessment_reports) db.vascular_assessment_reports = [];
  if (db.alarms) db.alarms = [];

  // Reset nextIds for all cleared tables
  if (db.nextIds) {
    db.nextIds.health_records = 1;
    db.nextIds.sleep_records = 1;
    db.nextIds.sleep_sessions = 1;
    db.nextIds.sleep_stage_events = 1;
    db.nextIds.sleep_reports = 1;
    db.nextIds.exercise_records = 1;
    db.nextIds.exercise_reports = 1;
    db.nextIds.stress_mood_records = 1;
    db.nextIds.stress_mood_reports = 1;
    db.nextIds.vascular_assessments = 1;
    db.nextIds.vascular_assessment_reports = 1;
    db.nextIds.alarms = 1;
  }

  // Save the updated database
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');

  console.log('\nSuccessfully cleared all health data.');
  console.log('Updated database counts:');
  console.log('- Health records:', db.health_records?.length || 0);
  console.log('- Sleep records:', db.sleep_records?.length || 0);
  console.log('- Sleep sessions:', db.sleep_sessions?.length || 0);
  console.log('- Sleep stage events:', db.sleep_stage_events?.length || 0);
  console.log('- Sleep reports:', db.sleep_reports?.length || 0);
  console.log('- Exercise records:', db.exercise_records?.length || 0);
  console.log('- Exercise reports:', db.exercise_reports?.length || 0);
  console.log('- Stress mood records:', db.stress_mood_records?.length || 0);
  console.log('- Stress mood reports:', db.stress_mood_reports?.length || 0);
  console.log('- Vascular assessments:', db.vascular_assessments?.length || 0);
  console.log('- Vascular assessment reports:', db.vascular_assessment_reports?.length || 0);
  console.log('- Alarms:', db.alarms?.length || 0);
  console.log('\nNote: User accounts, monitored persons, and devices have been preserved.');

} catch (error) {
  console.error('Error clearing health data:', error);
  process.exit(1);
}
