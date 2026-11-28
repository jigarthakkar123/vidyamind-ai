import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "vidyamind.db");

let dbInstance: DatabaseSync | null = null;

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function createPasswordHash(password: string): string {
  return hashPassword(password);
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      first_name TEXT NOT NULL DEFAULT '',
      last_name TEXT NOT NULL DEFAULT '',
      avatar_url TEXT NOT NULL DEFAULT '',
      profile_completed INTEGER NOT NULL DEFAULT 0,
      email TEXT NOT NULL UNIQUE,
      phone TEXT UNIQUE,
      auth_provider TEXT NOT NULL DEFAULT 'password',
      password_hash TEXT NOT NULL,
      school_name TEXT NOT NULL DEFAULT 'CBSE Senior Secondary School',
      roll_number TEXT NOT NULL DEFAULT 'X-101',
      target_percentage INTEGER NOT NULL DEFAULT 95,
      grade_level INTEGER NOT NULL DEFAULT 10,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS chapter_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      subject_id TEXT NOT NULL,
      chapter_id TEXT NOT NULL,
      diagnostic_score REAL,
      interactive_done INTEGER NOT NULL DEFAULT 0,
      case_study_score REAL,
      step_grader_score REAL,
      remedial_done INTEGER NOT NULL DEFAULT 0,
      mastery_percent REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'not_started',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, subject_id, chapter_id),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS assessments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      subject_id TEXT NOT NULL,
      chapter_id TEXT NOT NULL,
      assessment_type TEXT NOT NULL,
      title TEXT NOT NULL,
      score REAL NOT NULL,
      max_score REAL NOT NULL,
      percentage REAL NOT NULL,
      competency_breakdown_json TEXT NOT NULL DEFAULT '{}',
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS study_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      subject_id TEXT NOT NULL,
      chapter_id TEXT NOT NULL,
      activity_type TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 5,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS otp_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT NOT NULL,
      code TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS spaced_repetition (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      subject_id TEXT NOT NULL,
      chapter_id TEXT NOT NULL,
      concept_title TEXT NOT NULL,
      prompt TEXT NOT NULL,
      answer TEXT NOT NULL,
      interval_days INTEGER NOT NULL DEFAULT 1,
      next_review_at TEXT NOT NULL DEFAULT (datetime('now', '+1 day')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );
  `);

  // Safe migration for existing databases
  try {
    db.exec("ALTER TABLE students ADD COLUMN grade_level INTEGER NOT NULL DEFAULT 10;");
  } catch {
    // Column already exists
  }
  try {
    db.exec("ALTER TABLE students ADD COLUMN phone TEXT;");
  } catch {
    // Column already exists
  }
  try {
    db.exec("ALTER TABLE students ADD COLUMN auth_provider TEXT NOT NULL DEFAULT 'password';");
  } catch {
    // Column already exists
  }
  try {
    db.exec("ALTER TABLE students ADD COLUMN first_name TEXT NOT NULL DEFAULT '';");
  } catch {
    // Column already exists
  }
  try {
    db.exec("ALTER TABLE students ADD COLUMN last_name TEXT NOT NULL DEFAULT '';");
  } catch {
    // Column already exists
  }
  try {
    db.exec("ALTER TABLE students ADD COLUMN avatar_url TEXT NOT NULL DEFAULT '';");
  } catch {
    // Column already exists
  }
  try {
    db.exec("ALTER TABLE students ADD COLUMN profile_completed INTEGER NOT NULL DEFAULT 0;");
  } catch {
    // Column already exists
  }

  // Seed one demo student account if empty so evaluators can sign in immediately
  const existing = db.prepare("SELECT id FROM students WHERE email = ?").get("demo@cbse10.in");
  if (!existing) {
    const demoHash = hashPassword("Demo@2026");
    db.prepare(
      "INSERT INTO students (name, email, password_hash, school_name, roll_number, target_percentage) VALUES (?, ?, ?, ?, ?, ?)"
    ).run("Demo Student (Class 10)", "demo@cbse10.in", demoHash, "Kendriya Vidyalaya CBSE", "X-001", 95);
  }

  // Seed a rich dummy test student with sample progress across assessments & spaced repetition
  const testUser = db.prepare("SELECT id FROM students WHERE email = ?").get("test.student@cbse10.in") as
    | { id: number }
    | undefined;
  if (!testUser) {
    const testHash = hashPassword("Test@2026");
    const res = db
      .prepare(
        "INSERT INTO students (name, email, password_hash, school_name, roll_number, target_percentage, grade_level) VALUES (?, ?, ?, ?, ?, ?, 10)"
      )
      .run(
        "Test Student (Sample Data)",
        "test.student@cbse10.in",
        testHash,
        "Delhi Public School CBSE",
        "X-104",
        96
      );
    const tid = Number(res.lastInsertRowid);

    db.prepare(
      `INSERT INTO chapter_progress (student_id, subject_id, chapter_id, diagnostic_score, interactive_done, case_study_score, step_grader_score, remedial_done, mastery_percent, status)
       VALUES (?, 'mathematics', 'quadratic-equations', 80, 1, 75, 85, 0, 83, 'mastered')`
    ).run(tid);
    db.prepare(
      `INSERT INTO chapter_progress (student_id, subject_id, chapter_id, diagnostic_score, interactive_done, case_study_score, step_grader_score, remedial_done, mastery_percent, status)
       VALUES (?, 'science', 'light-reflection-refraction', 60, 1, 50, NULL, 0, 45, 'needs_remedial')`
    ).run(tid);
    db.prepare(
      `INSERT INTO chapter_progress (student_id, subject_id, chapter_id, diagnostic_score, interactive_done, case_study_score, step_grader_score, remedial_done, mastery_percent, status)
       VALUES (?, 'social-science', 'nationalism-india', 80, 1, 100, 90, 0, 93, 'mastered')`
    ).run(tid);

    db.prepare(
      `INSERT INTO assessments (student_id, subject_id, chapter_id, assessment_type, title, score, max_score, percentage)
       VALUES (?, 'mathematics', 'quadratic-equations', 'case_study', 'Case Study: Projectile Water Fountain', 3, 4, 75)`
    ).run(tid);
    db.prepare(
      `INSERT INTO assessments (student_id, subject_id, chapter_id, assessment_type, title, score, max_score, percentage)
       VALUES (?, 'science', 'light-reflection-refraction', 'diagnostic', 'Diagnostic: Light – Reflection and Refraction', 3, 5, 60)`
    ).run(tid);
    db.prepare(
      `INSERT INTO assessments (student_id, subject_id, chapter_id, assessment_type, title, score, max_score, percentage)
       VALUES (?, 'social-science', 'nationalism-india', 'step_grader', 'CBSE 5M Answer: Nationalism in India', 4.5, 5, 90)`
    ).run(tid);

    db.prepare(
      `INSERT INTO study_logs (student_id, subject_id, chapter_id, activity_type, duration_minutes, notes)
       VALUES (?, 'mathematics', 'quadratic-equations', 'case_study', 14, 'Completed Quadratic Trajectory Case Study (75%)')`
    ).run(tid);
    db.prepare(
      `INSERT INTO study_logs (student_id, subject_id, chapter_id, activity_type, duration_minutes, notes)
       VALUES (?, 'science', 'light-reflection-refraction', 'diagnostic', 9, 'Flagged sign convention gap in lens formula')`
    ).run(tid);

    db.prepare(
      `INSERT INTO spaced_repetition (student_id, subject_id, chapter_id, concept_title, prompt, answer, interval_days)
       VALUES (?, 'science', 'light-reflection-refraction', 'New Cartesian Sign Convention', 'For a convex lens, what is the sign of object distance (u) and focal length (f)?', 'Object distance u is always negative (−); focal length f of a convex lens is positive (+).', 1)`
    ).run(tid);
    db.prepare(
      `INSERT INTO spaced_repetition (student_id, subject_id, chapter_id, concept_title, prompt, answer, interval_days)
       VALUES (?, 'mathematics', 'quadratic-equations', 'Discriminant Nature of Roots', 'When does ax² + bx + c = 0 have two equal real roots?', 'When the discriminant D = b² − 4ac equals 0.', 1)`
    ).run(tid);
  }

  dbInstance = db;
  return db;
}

export function recalculateChapterMastery(
  db: DatabaseSync,
  studentId: number,
  subjectId: string,
  chapterId: string
) {
  const row = db
    .prepare(
      "SELECT * FROM chapter_progress WHERE student_id = ? AND subject_id = ? AND chapter_id = ?"
    )
    .get(studentId, subjectId, chapterId) as
    | {
        diagnostic_score: number | null;
        interactive_done: number;
        case_study_score: number | null;
        step_grader_score: number | null;
        remedial_done: number;
      }
    | undefined;

  if (!row) return;

  const scores: number[] = [];
  if (typeof row.diagnostic_score === "number") scores.push(row.diagnostic_score * 0.2);
  if (row.interactive_done) scores.push(15);
  if (typeof row.case_study_score === "number") scores.push(row.case_study_score * 0.35);
  if (typeof row.step_grader_score === "number") scores.push(row.step_grader_score * 0.3);

  let mastery = Math.round(scores.reduce((a, b) => a + b, 0));
  if (row.remedial_done && mastery < 80) {
    mastery = Math.min(85, mastery + 15);
  }
  mastery = Math.max(0, Math.min(100, mastery));

  let status = "in_progress";
  if (mastery >= 80 && (row.case_study_score !== null || row.step_grader_score !== null)) {
    status = "mastered";
  } else if (
    (row.case_study_score !== null && row.case_study_score < 70) ||
    (row.step_grader_score !== null && row.step_grader_score < 70)
  ) {
    status = "needs_remedial";
  }

  db.prepare(
    `UPDATE chapter_progress
     SET mastery_percent = ?, status = ?, updated_at = datetime('now')
     WHERE student_id = ? AND subject_id = ? AND chapter_id = ?`
  ).run(mastery, status, studentId, subjectId, chapterId);
}
