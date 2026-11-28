import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { Pool } from "pg";

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "vidyamind.db");
const USE_POSTGRES = Boolean(process.env.DATABASE_URL);

let sqliteInstance: DatabaseSync | null = null;
let pgPool: Pool | null = null;
let initializedPromise: Promise<void> | null = null;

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

function getSqlite(): DatabaseSync {
  if (sqliteInstance) return sqliteInstance;
  if (!fs.existsSync(/*turbopackIgnore: true*/ DATA_DIR)) {
    fs.mkdirSync(/*turbopackIgnore: true*/ DATA_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_PATH);
  db.exec(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;`);
  sqliteInstance = db;
  return db;
}

function getPgPool(): Pool {
  if (pgPool) return pgPool;
  pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  return pgPool;
}

function toPgSql(sql: string): string {
  let idx = 0;
  return sql
    .replace(/datetime\('now'\)/gi, "NOW()")
    .replace(/\?/g, () => `$${++idx}`);
}

export async function ensureDbReady(): Promise<void> {
  if (initializedPromise) return initializedPromise;
  initializedPromise = (async () => {
    if (USE_POSTGRES) {
      const pool = getPgPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS students (
          id SERIAL PRIMARY KEY,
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
          parent_name TEXT NOT NULL DEFAULT '',
          parent_email TEXT NOT NULL DEFAULT '',
          parent_whatsapp TEXT NOT NULL DEFAULT '',
          weekly_report_enabled INTEGER NOT NULL DEFAULT 1,
          created_at TIMESTAMP NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS chapter_progress (
          id SERIAL PRIMARY KEY,
          student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
          subject_id TEXT NOT NULL,
          chapter_id TEXT NOT NULL,
          diagnostic_score REAL,
          interactive_done INTEGER NOT NULL DEFAULT 0,
          case_study_score REAL,
          step_grader_score REAL,
          remedial_done INTEGER NOT NULL DEFAULT 0,
          mastery_percent REAL NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'not_started',
          updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
          UNIQUE(student_id, subject_id, chapter_id)
        );

        CREATE TABLE IF NOT EXISTS assessments (
          id SERIAL PRIMARY KEY,
          student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
          subject_id TEXT NOT NULL,
          chapter_id TEXT NOT NULL,
          assessment_type TEXT NOT NULL,
          title TEXT NOT NULL,
          score REAL NOT NULL,
          max_score REAL NOT NULL,
          percentage REAL NOT NULL,
          competency_breakdown_json TEXT NOT NULL DEFAULT '{}',
          details_json TEXT NOT NULL DEFAULT '{}',
          created_at TIMESTAMP NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS study_logs (
          id SERIAL PRIMARY KEY,
          student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
          subject_id TEXT NOT NULL,
          chapter_id TEXT NOT NULL,
          activity_type TEXT NOT NULL,
          duration_minutes INTEGER NOT NULL DEFAULT 5,
          notes TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMP NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS spaced_repetition (
          id SERIAL PRIMARY KEY,
          student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
          subject_id TEXT NOT NULL,
          chapter_id TEXT NOT NULL,
          concept_title TEXT NOT NULL,
          prompt TEXT NOT NULL,
          answer TEXT NOT NULL,
          interval_days INTEGER NOT NULL DEFAULT 1,
          next_review_at TIMESTAMP NOT NULL DEFAULT (NOW() + INTERVAL '1 day'),
          created_at TIMESTAMP NOT NULL DEFAULT NOW()
        );
      `);
    } else {
      const db = getSqlite();
      db.exec(`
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
          parent_name TEXT NOT NULL DEFAULT '',
          parent_email TEXT NOT NULL DEFAULT '',
          parent_whatsapp TEXT NOT NULL DEFAULT '',
          weekly_report_enabled INTEGER NOT NULL DEFAULT 1,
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
    }

    if (USE_POSTGRES) {
      const pool = getPgPool();
      await pool.query(`ALTER TABLE students ADD COLUMN IF NOT EXISTS parent_name TEXT NOT NULL DEFAULT '';`);
      await pool.query(`ALTER TABLE students ADD COLUMN IF NOT EXISTS parent_email TEXT NOT NULL DEFAULT '';`);
      await pool.query(`ALTER TABLE students ADD COLUMN IF NOT EXISTS parent_whatsapp TEXT NOT NULL DEFAULT '';`);
      await pool.query(`ALTER TABLE students ADD COLUMN IF NOT EXISTS weekly_report_enabled INTEGER NOT NULL DEFAULT 1;`);
    } else {
      const db = getSqlite();
      for (const col of [
        "ALTER TABLE students ADD COLUMN parent_name TEXT NOT NULL DEFAULT '';",
        "ALTER TABLE students ADD COLUMN parent_email TEXT NOT NULL DEFAULT '';",
        "ALTER TABLE students ADD COLUMN parent_whatsapp TEXT NOT NULL DEFAULT '';",
        "ALTER TABLE students ADD COLUMN weekly_report_enabled INTEGER NOT NULL DEFAULT 1;",
      ]) {
        try {
          db.exec(col);
        } catch {
          // Column already exists
        }
      }
    }

    // Seed demo & test students idempotently
    const existingDemo = await dbGetRaw<{ id: number }>(
      "SELECT id FROM students WHERE email = ?",
      ["demo@cbse10.in"]
    );
    if (!existingDemo) {
      await dbRunRaw(
        "INSERT INTO students (name, first_name, last_name, profile_completed, email, password_hash, school_name, roll_number, target_percentage, grade_level) VALUES (?, 'Demo', 'Student', 1, ?, ?, ?, ?, ?, 10)",
        ["Demo Student (Class 10)", "demo@cbse10.in", hashPassword("Demo@2026"), "Kendriya Vidyalaya CBSE", "X-001", 95]
      );
    }

    const existingTest = await dbGetRaw<{ id: number }>(
      "SELECT id FROM students WHERE email = ?",
      ["test.student@cbse10.in"]
    );
    if (!existingTest) {
      const inserted = await dbInsertReturningIdRaw(
        "INSERT INTO students (name, first_name, last_name, profile_completed, email, password_hash, school_name, roll_number, target_percentage, grade_level) VALUES (?, 'Test', 'Student', 1, ?, ?, ?, ?, ?, 10)",
        ["Test Student (Sample Data)", "test.student@cbse10.in", hashPassword("Test@2026"), "Delhi Public School CBSE", "X-104", 96]
      );
      const tid = inserted;
      await dbRunRaw(
        `INSERT INTO chapter_progress (student_id, subject_id, chapter_id, diagnostic_score, interactive_done, case_study_score, step_grader_score, remedial_done, mastery_percent, status)
         VALUES (?, 'mathematics', 'quadratic-equations', 80, 1, 75, 85, 0, 83, 'mastered')`,
        [tid]
      );
      await dbRunRaw(
        `INSERT INTO chapter_progress (student_id, subject_id, chapter_id, diagnostic_score, interactive_done, case_study_score, step_grader_score, remedial_done, mastery_percent, status)
         VALUES (?, 'science', 'light-reflection-refraction', 60, 1, 50, NULL, 0, 45, 'needs_remedial')`,
        [tid]
      );
      await dbRunRaw(
        `INSERT INTO chapter_progress (student_id, subject_id, chapter_id, diagnostic_score, interactive_done, case_study_score, step_grader_score, remedial_done, mastery_percent, status)
         VALUES (?, 'social-science', 'nationalism-india', 80, 1, 100, 90, 0, 93, 'mastered')`,
        [tid]
      );
      await dbRunRaw(
        `INSERT INTO assessments (student_id, subject_id, chapter_id, assessment_type, title, score, max_score, percentage)
         VALUES (?, 'mathematics', 'quadratic-equations', 'case_study', 'Case Study: Projectile Water Fountain', 3, 4, 75)`,
        [tid]
      );
      await dbRunRaw(
        `INSERT INTO assessments (student_id, subject_id, chapter_id, assessment_type, title, score, max_score, percentage)
         VALUES (?, 'science', 'light-reflection-refraction', 'diagnostic', 'Diagnostic: Light – Reflection and Refraction', 3, 5, 60)`,
        [tid]
      );
      await dbRunRaw(
        `INSERT INTO assessments (student_id, subject_id, chapter_id, assessment_type, title, score, max_score, percentage)
         VALUES (?, 'social-science', 'nationalism-india', 'step_grader', 'CBSE 5M Answer: Nationalism in India', 4.5, 5, 90)`,
        [tid]
      );
      await dbRunRaw(
        `INSERT INTO study_logs (student_id, subject_id, chapter_id, activity_type, duration_minutes, notes)
         VALUES (?, 'mathematics', 'quadratic-equations', 'case_study', 14, 'Completed Quadratic Trajectory Case Study (75%)')`,
        [tid]
      );
      await dbRunRaw(
        `INSERT INTO study_logs (student_id, subject_id, chapter_id, activity_type, duration_minutes, notes)
         VALUES (?, 'science', 'light-reflection-refraction', 'diagnostic', 9, 'Flagged sign convention gap in lens formula')`,
        [tid]
      );
      await dbRunRaw(
        `INSERT INTO spaced_repetition (student_id, subject_id, chapter_id, concept_title, prompt, answer, interval_days)
         VALUES (?, 'science', 'light-reflection-refraction', 'New Cartesian Sign Convention', 'For a convex lens, what is the sign of object distance (u) and focal length (f)?', 'Object distance u is always negative (−); focal length f of a convex lens is positive (+).', 1)`,
        [tid]
      );
      await dbRunRaw(
        `INSERT INTO spaced_repetition (student_id, subject_id, chapter_id, concept_title, prompt, answer, interval_days)
         VALUES (?, 'mathematics', 'quadratic-equations', 'Discriminant Nature of Roots', 'When does ax² + bx + c = 0 have two equal real roots?', 'When the discriminant D = b² − 4ac equals 0.', 1)`,
        [tid]
      );
    }
  })();
  return initializedPromise;
}

async function dbGetRaw<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
  if (USE_POSTGRES) {
    const res = await getPgPool().query(toPgSql(sql), params);
    return res.rows[0] as T | undefined;
  }
  return getSqlite().prepare(sql).get(...params) as T | undefined;
}

async function dbRunRaw(sql: string, params: unknown[] = []): Promise<void> {
  if (USE_POSTGRES) {
    await getPgPool().query(toPgSql(sql), params);
    return;
  }
  getSqlite().prepare(sql).run(...params);
}

async function dbInsertReturningIdRaw(sql: string, params: unknown[] = []): Promise<number> {
  if (USE_POSTGRES) {
    const res = await getPgPool().query(`${toPgSql(sql)} RETURNING id`, params);
    return Number(res.rows[0]?.id);
  }
  const res = getSqlite().prepare(sql).run(...params);
  return Number(res.lastInsertRowid);
}

export async function dbGet<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
  await ensureDbReady();
  return dbGetRaw<T>(sql, params);
}

export async function dbAll<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  await ensureDbReady();
  if (USE_POSTGRES) {
    const res = await getPgPool().query(toPgSql(sql), params);
    return res.rows as T[];
  }
  return getSqlite().prepare(sql).all(...params) as T[];
}

export async function dbRun(sql: string, params: unknown[] = []): Promise<void> {
  await ensureDbReady();
  return dbRunRaw(sql, params);
}

export async function dbInsert(sql: string, params: unknown[] = []): Promise<number> {
  await ensureDbReady();
  return dbInsertReturningIdRaw(sql, params);
}

export function isPostgresMode(): boolean {
  return USE_POSTGRES;
}

export async function recalculateChapterMastery(
  studentId: number,
  subjectId: string,
  chapterId: string
) {
  const row = await dbGet<{
    diagnostic_score: number | null;
    interactive_done: number;
    case_study_score: number | null;
    step_grader_score: number | null;
    remedial_done: number;
  }>(
    "SELECT * FROM chapter_progress WHERE student_id = ? AND subject_id = ? AND chapter_id = ?",
    [studentId, subjectId, chapterId]
  );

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

  await dbRun(
    `UPDATE chapter_progress
     SET mastery_percent = ?, status = ?, updated_at = datetime('now')
     WHERE student_id = ? AND subject_id = ? AND chapter_id = ?`,
    [mastery, status, studentId, subjectId, chapterId]
  );
}
