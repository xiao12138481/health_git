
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

  console.log('Current database report counts:');
  console.log('- Sleep reports:', db.sleep_reports?.length || 0);
  console.log('- Stress mood reports:', db.stress_mood_reports?.length || 0);
  console.log('- Vascular assessment reports:', db.vascular_assessment_reports?.length || 0);
  console.log('- Exercise reports:', db.exercise_reports?.length || 0);

  // Clear all reports
  if (db.sleep_reports) db.sleep_reports = [];
  if (db.stress_mood_reports) db.stress_mood_reports = [];
  if (db.vascular_assessment_reports) db.vascular_assessment_reports = [];
  if (db.exercise_reports) db.exercise_reports = [];

  // Reset nextIds
  if (db.nextIds) {
    db.nextIds.sleep_reports = 1;
    db.nextIds.stress_mood_reports = 1;
    db.nextIds.vascular_assessment_reports = 1;
    db.nextIds.exercise_reports = 1;
  }

  // Save the updated database
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');

  console.log('\nSuccessfully cleared all history reports.');
  console.log('Updated database report counts:');
  console.log('- Sleep reports:', db.sleep_reports?.length || 0);
  console.log('- Stress mood reports:', db.stress_mood_reports?.length || 0);
  console.log('- Vascular assessment reports:', db.vascular_assessment_reports?.length || 0);
  console.log('- Exercise reports:', db.exercise_reports?.length || 0);

} catch (error) {
  console.error('Error clearing reports:', error);
  process.exit(1);
}
