from flask import Flask, request, session, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
import sqlite3
import os
import json
import csv
import io
import uuid
import random
from datetime import datetime
from file_importer import parse_questions_from_file
from seed_biology import seed_sslc_biology

app = Flask(__name__)
CORS(app, supports_credentials=True)
app.secret_key = "tuition_exam_secret"
DB_NAME = "database.db"
UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "gif", "webp"}

os.makedirs(UPLOAD_FOLDER, exist_ok=True)


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def get_db():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn


def add_column_if_missing(cur, table, column, col_def):
    cur.execute(f"PRAGMA table_info({table})")
    cols = [r[1] for r in cur.fetchall()]
    if column not in cols:
        cur.execute(f"ALTER TABLE {table} ADD COLUMN {column} {col_def}")


def init_db():
    conn = sqlite3.connect(DB_NAME)
    cur = conn.cursor()

    # Batches table (Classes 7, 8, 9, 10 SSLC)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS batches (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            description TEXT DEFAULT ''
        )
    """)
    # Migrate default "General Batch" -> "Class 7" and seed 7, 8, 9, 10 (SSLC)
    cur.execute("SELECT id, name FROM batches WHERE name = 'General Batch'")
    gb = cur.fetchone()
    if gb:
        cur.execute("SELECT id FROM batches WHERE name = 'Class 7'")
        if not cur.fetchone():
            cur.execute("UPDATE batches SET name = 'Class 7', description = '7th Standard (Kerala SCERT)' WHERE id = ?", (gb[0],))

    default_batches = [
        ("Class 7", "7th Standard (Kerala SCERT)"),
        ("Class 8", "8th Standard (Kerala SCERT)"),
        ("Class 9", "9th Standard (Kerala SCERT)"),
        ("Class 10 (SSLC)", "10th Standard SSLC (Kerala SCERT)"),
    ]
    for bname, bdesc in default_batches:
        cur.execute("INSERT OR IGNORE INTO batches (name, description) VALUES (?, ?)", (bname, bdesc))

    # Users table
    cur.execute("""
        CREATE TABLE IF NOT EXISTS users (
            username TEXT PRIMARY KEY,
            password TEXT,
            role TEXT DEFAULT 'student',
            full_name TEXT DEFAULT '',
            batch_id INTEGER DEFAULT 1
        )
    """)
    add_column_if_missing(cur, "users", "role", "TEXT DEFAULT 'student'")
    add_column_if_missing(cur, "users", "full_name", "TEXT DEFAULT ''")
    add_column_if_missing(cur, "users", "batch_id", "INTEGER DEFAULT 1")

    cur.execute("SELECT username FROM users WHERE username = 'admin'")
    if cur.fetchone():
        cur.execute("UPDATE users SET role = 'admin' WHERE username = 'admin'")
    else:
        cur.execute(
            "INSERT INTO users (username, password, role, full_name, batch_id) VALUES (?, ?, ?, ?, ?)",
            ("admin", "admin123", "admin", "Tuition Admin", None),
        )
    cur.execute("UPDATE users SET role = 'student' WHERE (role IS NULL OR role = '') AND username != 'admin'")
    cur.execute("UPDATE users SET batch_id = 1 WHERE batch_id IS NULL AND role = 'student'")

    # Exams table
    cur.execute("""
        CREATE TABLE IF NOT EXISTS exams (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            subject TEXT DEFAULT 'Maths',
            batch_id INTEGER DEFAULT 1,
            duration_minutes INTEGER DEFAULT 30,
            max_tab_switches INTEGER DEFAULT 3,
            is_active INTEGER DEFAULT 1,
            start_time TEXT DEFAULT '',
            end_time TEXT DEFAULT '',
            shuffle_questions INTEGER DEFAULT 1,
            created_at TEXT
        )
    """)
    add_column_if_missing(cur, "exams", "start_time", "TEXT DEFAULT ''")
    add_column_if_missing(cur, "exams", "end_time", "TEXT DEFAULT ''")
    add_column_if_missing(cur, "exams", "shuffle_questions", "INTEGER DEFAULT 1")

    # Exam Sections table (Part A MCQ, Part B Short, Part C Long, with optional answer_any)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS exam_sections (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            exam_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            instructions TEXT DEFAULT '',
            answer_any INTEGER
        )
    """)

    # Questions (Question Bank) - supports mcq, short, long (and legacy essay)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            question TEXT,
            op1 TEXT,
            op2 TEXT,
            op3 TEXT,
            op4 TEXT,
            answer TEXT,
            qtype TEXT DEFAULT 'mcq',
            marks INTEGER DEFAULT 1,
            subject TEXT DEFAULT 'Maths',
            topic TEXT DEFAULT '',
            image_url TEXT DEFAULT '',
            explanation TEXT DEFAULT ''
        )
    """)
    add_column_if_missing(cur, "questions", "qtype", "TEXT DEFAULT 'mcq'")
    add_column_if_missing(cur, "questions", "marks", "INTEGER DEFAULT 1")
    add_column_if_missing(cur, "questions", "subject", "TEXT DEFAULT 'Maths'")
    add_column_if_missing(cur, "questions", "topic", "TEXT DEFAULT ''")
    add_column_if_missing(cur, "questions", "image_url", "TEXT DEFAULT ''")
    add_column_if_missing(cur, "questions", "explanation", "TEXT DEFAULT ''")

    # Exam <-> Questions join table (with optional section_id and choice_group)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS exam_questions (
            exam_id INTEGER NOT NULL,
            question_id INTEGER NOT NULL,
            section_id INTEGER,
            choice_group TEXT,
            PRIMARY KEY (exam_id, question_id)
        )
    """)
    add_column_if_missing(cur, "exam_questions", "section_id", "INTEGER")
    add_column_if_missing(cur, "exam_questions", "choice_group", "TEXT")

    # Results table (with anti-malpractice logs)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS results (
            username TEXT,
            score INTEGER DEFAULT 0,
            exam_id INTEGER,
            total_marks INTEGER DEFAULT 0,
            tab_switches INTEGER DEFAULT 0,
            fullscreen_exits INTEGER DEFAULT 0,
            copy_attempts INTEGER DEFAULT 0,
            submitted_at TEXT,
            answers_json TEXT DEFAULT '{}'
        )
    """)
    add_column_if_missing(cur, "results", "exam_id", "INTEGER")
    add_column_if_missing(cur, "results", "total_marks", "INTEGER DEFAULT 0")
    add_column_if_missing(cur, "results", "tab_switches", "INTEGER DEFAULT 0")
    add_column_if_missing(cur, "results", "fullscreen_exits", "INTEGER DEFAULT 0")
    add_column_if_missing(cur, "results", "copy_attempts", "INTEGER DEFAULT 0")
    add_column_if_missing(cur, "results", "submitted_at", "TEXT")
    add_column_if_missing(cur, "results", "answers_json", "TEXT DEFAULT '{}'")

    # Submissions table (short & long answers for teacher grading)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS submissions (
            username TEXT,
            q_id INTEGER,
            answer_text TEXT,
            awarded_marks INTEGER,
            result_rowid INTEGER,
            exam_id INTEGER
        )
    """)
    add_column_if_missing(cur, "submissions", "exam_id", "INTEGER")

    # Seed 1 Sample Kerala SCERT SSLC Maths Exam if no SSLC sample exam exists yet
    cur.execute("SELECT id FROM batches WHERE name = 'Class 10 (SSLC)'")
    sslc_batch = cur.fetchone()
    sslc_batch_id = sslc_batch[0] if sslc_batch else 1

    cur.execute("SELECT id FROM exams WHERE title = 'SSLC Maths – Model Test 1 (SCERT)'")
    if not cur.fetchone():
        cur.execute(
            "INSERT INTO exams (title, subject, batch_id, duration_minutes, max_tab_switches, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)",
            ("SSLC Maths – Model Test 1 (SCERT)", "Maths", sslc_batch_id, 30, 3, datetime.now().isoformat(timespec="seconds")),
        )
        ex_id = cur.lastrowid

        # Sections
        cur.execute("INSERT INTO exam_sections (exam_id, name, instructions, answer_any) VALUES (?, ?, ?, ?)",
                    (ex_id, "Part A – Objective (MCQ)", "Answer all questions. Each carries 1 mark.", None))
        sec_a = cur.lastrowid
        cur.execute("INSERT INTO exam_sections (exam_id, name, instructions, answer_any) VALUES (?, ?, ?, ?)",
                    (ex_id, "Part B – Short Answer", "Answer any 2 questions out of 3. Each carries 2 marks.", 2))
        sec_b = cur.lastrowid
        cur.execute("INSERT INTO exam_sections (exam_id, name, instructions, answer_any) VALUES (?, ?, ?, ?)",
                    (ex_id, "Part C – Long Answer", "Answer any 1 question out of 2. Each carries 4 marks.", 1))
        sec_c = cur.lastrowid

        sample_qs = [
            (sec_a, "mcq", 1, "Arithmetic Sequences",
             "What is the common difference of the arithmetic sequence 5, 9, 13, 17, ...?",
             "2", "3", "4", "5", "4",
             "Common difference d = 9 - 5 = 4."),
            (sec_a, "mcq", 1, "Quadratic Equations",
             "If the discriminant b² - 4ac = 0 for a quadratic equation, the roots are:",
             "Real and distinct", "Real and equal", "Imaginary", "Zero", "Real and equal",
             "When b² - 4ac = 0, both roots equal -b/(2a), so they are real and equal."),
            (sec_b, "short", 2, "Arithmetic Sequences",
             "Find the 10th term of the arithmetic sequence 3, 7, 11, ...",
             None, None, None, None, None,
             "x_n = a + (n-1)d = 3 + 9(4) = 39."),
            (sec_b, "short", 2, "Circles",
             "In a circle, the angle in a semicircle is how many degrees? Briefly state why.",
             None, None, None, None, None,
             "90 degrees, because the central angle of a semicircle is 180° and the inscribed angle is half of it."),
            (sec_b, "short", 2, "Trigonometry",
             "If sin A = 1/2, find the value of angle A (0° < A < 90°) and cos A.",
             None, None, None, None, None,
             "A = 30° and cos 30° = √3/2."),
            (sec_c, "long", 4, "Arithmetic Sequences",
             "The 5th term of an arithmetic sequence is 22 and the 9th term is 38. Find the first term, common difference, and the sum of the first 10 terms.",
             None, None, None, None, None,
             "4d = 16 => d = 4; a = 22 - 16 = 6; S_10 = 5(12 + 36) = 240."),
            (sec_c, "long", 4, "Coordinate Geometry",
             "Find the distance between the points A(2, 3) and B(6, 6), and find the midpoint of segment AB.",
             None, None, None, None, None,
             "Distance = √((6-2)² + (6-3)²) = √(16+9) = 5; Midpoint = (4, 4.5)."),
        ]
        for sec_id, qtype, marks, topic, qtext, o1, o2, o3, o4, ans, exp in sample_qs:
            cur.execute(
                """INSERT INTO questions (question, op1, op2, op3, op4, answer, qtype, marks, subject, topic, image_url, explanation)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Maths', ?, '', ?)""",
                (qtext, o1, o2, o3, o4, ans, qtype, marks, topic, exp),
            )
            qid = cur.lastrowid
            cur.execute("INSERT INTO exam_questions (exam_id, question_id, section_id) VALUES (?, ?, ?)",
                        (ex_id, qid, sec_id))

    seed_sslc_biology(cur, sslc_batch_id)

    conn.commit()
    conn.close()


init_db()


def require_admin():
    return session.get("role") == "admin"


def require_student():
    return session.get("role") == "student"


# ----------------- Public & Auth Routes -----------------

@app.route("/uploads/<path:filename>")
def serve_upload(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)


@app.route("/batches", methods=["GET"])
def list_batches():
    db = get_db()
    rows = db.execute("SELECT id, name, description FROM batches ORDER BY id ASC").fetchall()
    db.close()
    return jsonify({"batches": [dict(r) for r in rows]})


@app.route("/auth/status", methods=["GET"])
def auth_status():
    if "username" in session:
        return jsonify({
            "username": session["username"],
            "role": session.get("role", "student"),
            "full_name": session.get("full_name", session["username"]),
            "batch_id": session.get("batch_id"),
        })
    return jsonify({"error": "Not authenticated"}), 401


@app.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""
    role = data.get("role")

    db = get_db()
    if role:
        user = db.execute(
            "SELECT username, password, role, full_name, batch_id FROM users WHERE username=? AND password=? AND role=?",
            (username, password, role),
        ).fetchone()
    else:
        user = db.execute(
            "SELECT username, password, role, full_name, batch_id FROM users WHERE username=? AND password=?",
            (username, password),
        ).fetchone()
    db.close()

    if not user:
        return jsonify({"error": "Invalid credentials"}), 401

    session["username"] = user["username"]
    session["role"] = user["role"] or "student"
    session["full_name"] = user["full_name"] or user["username"]
    session["batch_id"] = user["batch_id"]

    return jsonify({
        "username": session["username"],
        "role": session["role"],
        "full_name": session["full_name"],
        "batch_id": session["batch_id"],
        "message": "Login successful",
    })


@app.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""
    full_name = (data.get("full_name") or "").strip() or username
    batch_id = data.get("batch_id") or 1

    if not username or not password:
        return jsonify({"error": "Username and password are required"}), 400

    db = get_db()
    try:
        db.execute(
            "INSERT INTO users (username, password, role, full_name, batch_id) VALUES (?, ?, 'student', ?, ?)",
            (username, password, full_name, int(batch_id)),
        )
        db.commit()
        db.close()
        return jsonify({"message": "Registration successful"})
    except sqlite3.IntegrityError:
        db.close()
        return jsonify({"error": "Username already exists"}), 400


@app.route("/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify({"message": "Logged out successfully"})


# ----------------- Admin Routes -----------------

@app.route("/admin", methods=["GET"])
def admin_dashboard():
    if not require_admin():
        return jsonify({"error": "Unauthorized"}), 401

    db = get_db()
    batches = [dict(r) for r in db.execute("SELECT id, name, description FROM batches ORDER BY id ASC").fetchall()]

    exams_rows = db.execute("""
        SELECT e.*, b.name AS batch_name,
               (SELECT COUNT(*) FROM exam_questions eq WHERE eq.exam_id = e.id) AS question_count
        FROM exams e
        LEFT JOIN batches b ON e.batch_id = b.id
        ORDER BY e.id DESC
    """).fetchall()
    exams = []
    for er in exams_rows:
        ed = dict(er)
        secs = [dict(s) for s in db.execute("SELECT * FROM exam_sections WHERE exam_id = ? ORDER BY id ASC", (er["id"],)).fetchall()]
        ed["sections"] = secs
        qids = [r[0] for r in db.execute("SELECT question_id FROM exam_questions WHERE exam_id = ?", (er["id"],)).fetchall()]
        ed["question_ids"] = qids
        exams.append(ed)

    questions = [dict(r) for r in db.execute("SELECT * FROM questions ORDER BY id DESC").fetchall()]

    results = [dict(r) for r in db.execute("""
        SELECT r.rowid AS id, r.username, u.full_name, r.score, r.total_marks,
               r.tab_switches, r.fullscreen_exits, r.copy_attempts, r.submitted_at, r.exam_id,
               COALESCE(e.title, 'Legacy Exam') AS exam_title,
               COALESCE(b.name, 'General') AS batch_name
        FROM results r
        LEFT JOIN exams e ON r.exam_id = e.id
        LEFT JOIN users u ON r.username = u.username
        LEFT JOIN batches b ON u.batch_id = b.id
        ORDER BY r.rowid DESC
    """).fetchall()]

    submissions = [dict(r) for r in db.execute("""
        SELECT s.rowid AS id, s.username, s.q_id, s.answer_text, s.awarded_marks,
               s.exam_id, q.question, q.marks, q.qtype, COALESCE(e.title, 'Exam') AS exam_title
        FROM submissions s
        JOIN questions q ON s.q_id = q.id
        LEFT JOIN exams e ON s.exam_id = e.id
        ORDER BY s.rowid DESC
    """).fetchall()]

    students = [dict(r) for r in db.execute("""
        SELECT u.username, u.full_name, u.batch_id, b.name AS batch_name
        FROM users u
        LEFT JOIN batches b ON u.batch_id = b.id
        WHERE u.role = 'student'
        ORDER BY u.username ASC
    """).fetchall()]

    db.close()
    return jsonify({
        "batches": batches,
        "exams": exams,
        "questions": questions,
        "results": results,
        "submissions": submissions,
        "students": students,
    })


@app.route("/batches", methods=["POST"])
def create_batch():
    if not require_admin():
        return jsonify({"error": "Unauthorized"}), 401
    data = request.get_json() or {}
    name = (data.get("name") or "").strip()
    description = (data.get("description") or "").strip()
    if not name:
        return jsonify({"error": "Batch name is required"}), 400
    db = get_db()
    try:
        cur = db.execute("INSERT INTO batches (name, description) VALUES (?, ?)", (name, description))
        db.commit()
        new_id = cur.lastrowid
        db.close()
        return jsonify({"id": new_id, "name": name, "description": description, "message": "Batch created"})
    except sqlite3.IntegrityError:
        db.close()
        return jsonify({"error": "Batch already exists"}), 400


@app.route("/batches/<int:batch_id>/delete", methods=["POST"])
def delete_batch(batch_id):
    if not require_admin():
        return jsonify({"error": "Unauthorized"}), 401
    if batch_id == 1:
        return jsonify({"error": "Cannot delete default batch"}), 400
    db = get_db()
    db.execute("UPDATE users SET batch_id = 1 WHERE batch_id = ?", (batch_id,))
    db.execute("UPDATE exams SET batch_id = 1 WHERE batch_id = ?", (batch_id,))
    db.execute("DELETE FROM batches WHERE id = ?", (batch_id,))
    db.commit()
    db.close()
    return jsonify({"message": "Batch deleted"})


@app.route("/exams", methods=["POST"])
def create_exam():
    if not require_admin():
        return jsonify({"error": "Unauthorized"}), 401
    data = request.get_json() or {}
    title = (data.get("title") or "").strip()
    if not title:
        return jsonify({"error": "Exam title is required"}), 400
    subject = (data.get("subject") or "Maths").strip()
    batch_id = int(data.get("batch_id") or 1)
    duration_minutes = int(data.get("duration_minutes") or 30)
    max_tab_switches = int(data.get("max_tab_switches") or 3)
    start_time = (data.get("start_time") or "").strip()
    end_time = (data.get("end_time") or "").strip()
    shuffle_questions = 1 if data.get("shuffle_questions", True) else 0
    sections = data.get("sections") or []
    question_ids = data.get("question_ids") or []

    db = get_db()
    cur = db.execute(
        """INSERT INTO exams (title, subject, batch_id, duration_minutes, max_tab_switches, is_active, start_time, end_time, shuffle_questions, created_at)
           VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?)""",
        (title, subject, batch_id, duration_minutes, max_tab_switches, start_time, end_time, shuffle_questions, datetime.now().isoformat(timespec="seconds")),
    )
    exam_id = cur.lastrowid

    if sections:
        for sec in sections:
            sec_name = (sec.get("name") or "Section").strip()
            sec_inst = (sec.get("instructions") or "").strip()
            ans_any = sec.get("answer_any")
            ans_any = int(ans_any) if ans_any not in (None, "", 0, "0") else None
            scur = db.execute(
                "INSERT INTO exam_sections (exam_id, name, instructions, answer_any) VALUES (?, ?, ?, ?)",
                (exam_id, sec_name, sec_inst, ans_any),
            )
            sec_id = scur.lastrowid
            for qid in sec.get("question_ids") or []:
                db.execute(
                    "INSERT OR IGNORE INTO exam_questions (exam_id, question_id, section_id) VALUES (?, ?, ?)",
                    (exam_id, int(qid), sec_id),
                )
    else:
        for qid in question_ids:
            db.execute("INSERT OR IGNORE INTO exam_questions (exam_id, question_id, section_id) VALUES (?, ?, NULL)", (exam_id, int(qid)))

    db.commit()
    db.close()
    return jsonify({"id": exam_id, "message": "Exam created successfully"})


@app.route("/exams/<int:exam_id>/toggle", methods=["POST"])
def toggle_exam(exam_id):
    if not require_admin():
        return jsonify({"error": "Unauthorized"}), 401
    db = get_db()
    db.execute("UPDATE exams SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END WHERE id = ?", (exam_id,))
    db.commit()
    db.close()
    return jsonify({"message": "Exam status toggled"})


@app.route("/exams/<int:exam_id>/delete", methods=["POST"])
def delete_exam(exam_id):
    if not require_admin():
        return jsonify({"error": "Unauthorized"}), 401
    db = get_db()
    db.execute("DELETE FROM exam_questions WHERE exam_id = ?", (exam_id,))
    db.execute("DELETE FROM exam_sections WHERE exam_id = ?", (exam_id,))
    db.execute("DELETE FROM exams WHERE id = ?", (exam_id,))
    db.commit()
    db.close()
    return jsonify({"message": "Exam deleted"})


@app.route("/question/upload-image", methods=["POST"])
def upload_question_image():
    if not require_admin():
        return jsonify({"error": "Unauthorized"}), 401
    if "image" not in request.files:
        return jsonify({"error": "No image file provided"}), 400
    file = request.files["image"]
    if not file.filename or not allowed_file(file.filename):
        return jsonify({"error": "Invalid image file"}), 400
    ext = file.filename.rsplit(".", 1)[1].lower()
    filename = f"{uuid.uuid4().hex}_{secure_filename(file.filename)}"
    if not filename.lower().endswith(f".{ext}"):
        filename = f"{uuid.uuid4().hex}.{ext}"
    file.save(os.path.join(UPLOAD_FOLDER, filename))
    return jsonify({"image_url": f"/uploads/{filename}"})


@app.route("/question/add", methods=["POST"])
def add_question():
    if not require_admin():
        return jsonify({"error": "Unauthorized"}), 401
    data = request.get_json() or {}
    q = (data.get("question") or "").strip()
    if not q:
        return jsonify({"error": "Question text is required"}), 400
    qtype = (data.get("qtype") or "mcq").lower()
    if qtype not in ("mcq", "short", "long", "essay"):
        qtype = "mcq"
    marks = int(data.get("marks") or 1)
    subject = (data.get("subject") or "Maths").strip()
    topic = (data.get("topic") or "").strip()
    image_url = (data.get("image_url") or "").strip()
    explanation = (data.get("explanation") or "").strip()
    exam_id = data.get("exam_id")

    db = get_db()
    if qtype == "mcq":
        cur = db.execute(
            """INSERT INTO questions (question, op1, op2, op3, op4, answer, qtype, marks, subject, topic, image_url, explanation)
               VALUES (?, ?, ?, ?, ?, ?, 'mcq', ?, ?, ?, ?, ?)""",
            (q, data.get("op1"), data.get("op2"), data.get("op3"), data.get("op4"), data.get("answer"),
             marks, subject, topic, image_url, explanation),
        )
    else:
        cur = db.execute(
            """INSERT INTO questions (question, op1, op2, op3, op4, answer, qtype, marks, subject, topic, image_url, explanation)
               VALUES (?, NULL, NULL, NULL, NULL, NULL, ?, ?, ?, ?, ?, ?)""",
            (q, qtype, marks, subject, topic, image_url, explanation),
        )
    qid = cur.lastrowid
    if exam_id:
        db.execute("INSERT OR IGNORE INTO exam_questions (exam_id, question_id, section_id) VALUES (?, ?, NULL)", (int(exam_id), qid))
    db.commit()
    db.close()
    return jsonify({"id": qid, "message": "Question added successfully"})


@app.route("/questions/import-file", methods=["POST"])
@app.route("/questions/import-csv", methods=["POST"])
def import_questions_file():
    if not require_admin():
        return jsonify({"error": "Unauthorized"}), 401
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400
    file = request.files["file"]
    exam_id = request.form.get("exam_id")
    default_subject = request.form.get("subject") or "Biology"

    raw_bytes = file.read()
    try:
        parsed = parse_questions_from_file(file.filename or "questions.txt", raw_bytes, default_subject=default_subject)
    except Exception as exc:
        return jsonify({"error": f"Could not parse file: {exc}"}), 400

    inserted = 0
    db = get_db()
    for item in parsed:
        cur = db.execute(
            """INSERT INTO questions (question, op1, op2, op3, op4, answer, qtype, marks, subject, topic, image_url, explanation)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)""",
            (
                item["question"], item["op1"], item["op2"], item["op3"], item["op4"],
                item["answer"], item["qtype"], item["marks"], item["subject"],
                item["topic"], item["explanation"],
            ),
        )
        if exam_id:
            db.execute(
                "INSERT OR IGNORE INTO exam_questions (exam_id, question_id, section_id, choice_group) VALUES (?, ?, NULL, ?)",
                (int(exam_id), cur.lastrowid, item.get("choice_group")),
            )
        inserted += 1
    db.commit()
    db.close()
    return jsonify({"imported": inserted, "message": f"Converted & imported {inserted} questions from {file.filename}"})


@app.route("/question/<int:q_id>/delete", methods=["POST"])
def delete_question(q_id):
    if not require_admin():
        return jsonify({"error": "Unauthorized"}), 401
    db = get_db()
    db.execute("DELETE FROM exam_questions WHERE question_id = ?", (q_id,))
    db.execute("DELETE FROM questions WHERE id = ?", (q_id,))
    db.commit()
    db.close()
    return jsonify({"message": "Question deleted successfully"})


@app.route("/grade", methods=["POST"])
def grade_submission():
    if not require_admin():
        return jsonify({"error": "Unauthorized"}), 401
    data = request.get_json() or {}
    sub_id = data.get("submission_id")
    try:
        awarded = int(data.get("marks") or 0)
    except ValueError:
        awarded = 0

    db = get_db()
    row = db.execute("SELECT awarded_marks, result_rowid FROM submissions WHERE rowid = ?", (sub_id,)).fetchone()
    if not row:
        db.close()
        return jsonify({"error": "Submission not found"}), 404

    old_awarded = row["awarded_marks"] or 0
    delta = awarded - old_awarded
    db.execute("UPDATE submissions SET awarded_marks = ? WHERE rowid = ?", (awarded, sub_id))
    if row["result_rowid"]:
        db.execute("UPDATE results SET score = score + ? WHERE rowid = ?", (delta, row["result_rowid"]))
    db.commit()
    db.close()
    return jsonify({"message": "Submission graded successfully"})


# ----------------- Student Routes -----------------

def compute_exam_total_marks(db, exam_id):
    secs = db.execute("SELECT id, answer_any FROM exam_sections WHERE exam_id = ?", (exam_id,)).fetchall()
    if not secs:
        row = db.execute(
            "SELECT COALESCE(SUM(q.marks), 0) FROM exam_questions eq JOIN questions q ON eq.question_id = q.id WHERE eq.exam_id = ?",
            (exam_id,),
        ).fetchone()
        return int(row[0] or 0)
    total = 0
    for s in secs:
        rows = db.execute(
            "SELECT q.marks, eq.choice_group FROM exam_questions eq JOIN questions q ON eq.question_id = q.id WHERE eq.exam_id = ? AND eq.section_id = ? ORDER BY q.marks DESC",
            (exam_id, s["id"]),
        ).fetchall()
        seen_groups = set()
        q_marks = []
        for r in rows:
            cg = r[1]
            if cg:
                if cg in seen_groups:
                    continue
                seen_groups.add(cg)
            q_marks.append(int(r[0] or 1))
        if s["answer_any"] and s["answer_any"] < len(q_marks):
            total += sum(q_marks[: s["answer_any"]])
        else:
            total += sum(q_marks)
    return total


@app.route("/student", methods=["GET"])
def student_dashboard():
    if not require_student():
        return jsonify({"error": "Unauthorized"}), 401

    username = session["username"]
    batch_id = session.get("batch_id") or 1

    db = get_db()
    batch_row = db.execute("SELECT id, name, description FROM batches WHERE id = ?", (batch_id,)).fetchone()
    batch = dict(batch_row) if batch_row else {"id": 1, "name": "Class 7", "description": ""}

    exams_rows = db.execute("""
        SELECT e.id, e.title, e.subject, e.duration_minutes, e.max_tab_switches, e.start_time, e.end_time, e.shuffle_questions, e.created_at,
               (SELECT COUNT(*) FROM exam_questions eq WHERE eq.exam_id = e.id) AS question_count
        FROM exams e
        WHERE e.batch_id = ? AND e.is_active = 1
        ORDER BY e.id DESC
    """, (batch_id,)).fetchall()
    now_iso = datetime.now().isoformat(timespec="minutes")
    exams = []
    for r in exams_rows:
        ed = dict(r)
        ed["total_marks"] = compute_exam_total_marks(db, r["id"])
        st, et = ed.get("start_time") or "", ed.get("end_time") or ""
        if st and now_iso < st:
            ed["window_status"] = "upcoming"
        elif et and now_iso > et:
            ed["window_status"] = "closed"
        else:
            ed["window_status"] = "live"
        exams.append(ed)

    history_rows = db.execute("""
        SELECT r.rowid AS id, r.exam_id, r.score, r.total_marks, r.tab_switches, r.fullscreen_exits, r.copy_attempts, r.submitted_at,
               r.answers_json,
               COALESCE(e.title, 'Practice Exam') AS exam_title,
               COALESCE(e.subject, 'General') AS subject
        FROM results r
        LEFT JOIN exams e ON r.exam_id = e.id
        WHERE r.username = ?
        ORDER BY r.rowid ASC
    """, (username,)).fetchall()

    # Compute chapter/topic-wise weak-topic analytics
    topic_stats = {}
    for hr in history_rows:
        if not hr["exam_id"]:
            continue
        try:
            ans_map = json.loads(hr["answers_json"] or "{}")
        except Exception:
            ans_map = {}
        q_rows = db.execute("""
            SELECT q.id, q.topic, q.subject, q.qtype, q.marks, q.answer
            FROM questions q
            JOIN exam_questions eq ON eq.question_id = q.id
            WHERE eq.exam_id = ?
        """, (hr["exam_id"],)).fetchall()
        sub_rows = db.execute("SELECT q_id, awarded_marks FROM submissions WHERE result_rowid = ?", (hr["id"],)).fetchall()
        subj_map = {sr["q_id"]: sr["awarded_marks"] for sr in sub_rows}
        for qr in q_rows:
            tname = (qr["topic"] or qr["subject"] or "General").strip()
            qid_str = str(qr["id"])
            u_ans = ans_map.get(qid_str)
            if qr["qtype"] == "mcq":
                earned = int(qr["marks"] or 1) if (u_ans and u_ans == qr["answer"]) else 0
                possible = int(qr["marks"] or 1)
            elif qr["id"] in subj_map and subj_map[qr["id"]] is not None:
                earned = int(subj_map[qr["id"]])
                possible = int(qr["marks"] or 1)
            else:
                continue
            if tname not in topic_stats:
                topic_stats[tname] = {"topic": tname, "earned": 0, "possible": 0}
            topic_stats[tname]["earned"] += earned
            topic_stats[tname]["possible"] += possible

    topic_analytics = []
    for t in topic_stats.values():
        pct = round((t["earned"] / t["possible"]) * 100) if t["possible"] > 0 else 0
        topic_analytics.append({**t, "percent": pct})
    topic_analytics.sort(key=lambda x: x["percent"])

    history = [{k: r[k] for k in r.keys() if k != "answers_json"} for r in history_rows]
    db.close()

    return jsonify({
        "student": {
            "username": username,
            "full_name": session.get("full_name", username),
            "batch": batch,
        },
        "exams": exams,
        "history": history,
        "topic_analytics": topic_analytics,
    })


@app.route("/exam/<int:exam_id>", methods=["GET"])
def get_exam(exam_id):
    if not require_student():
        return jsonify({"error": "Unauthorized"}), 401

    db = get_db()
    exam_row = db.execute(
        "SELECT id, title, subject, batch_id, duration_minutes, max_tab_switches, is_active, start_time, end_time, shuffle_questions FROM exams WHERE id = ?",
        (exam_id,),
    ).fetchone()
    if not exam_row or not exam_row["is_active"]:
        db.close()
        return jsonify({"error": "Exam not found or inactive"}), 404

    now_iso = datetime.now().isoformat(timespec="minutes")
    st, et = exam_row["start_time"] or "", exam_row["end_time"] or ""
    if st and now_iso < st:
        db.close()
        return jsonify({"error": f"Exam has not started yet (starts at {st.replace('T', ' ')})"}), 403
    if et and now_iso > et:
        db.close()
        return jsonify({"error": f"Exam window closed at {et.replace('T', ' ')}"}), 403

    sections = [dict(s) for s in db.execute(
        "SELECT id, name, instructions, answer_any FROM exam_sections WHERE exam_id = ? ORDER BY id ASC",
        (exam_id,),
    ).fetchall()]

    # Never send 'answer' or 'explanation' to the student during the exam
    q_rows = db.execute("""
        SELECT q.id, q.question, q.op1, q.op2, q.op3, q.op4, q.qtype, q.marks, q.subject, q.topic, q.image_url, eq.section_id, eq.choice_group
        FROM questions q
        JOIN exam_questions eq ON eq.question_id = q.id
        WHERE eq.exam_id = ?
        ORDER BY COALESCE(eq.section_id, 0) ASC, q.id ASC
    """, (exam_id,)).fetchall()
    db.close()

    q_list = [dict(r) for r in q_rows]
    if exam_row["shuffle_questions"]:
        # Shuffle MCQ options for every MCQ question
        for qd in q_list:
            if qd["qtype"] == "mcq":
                opts = [qd["op1"], qd["op2"], qd["op3"], qd["op4"]]
                non_empty = [o for o in opts if o]
                random.shuffle(non_empty)
                for idx_o, key in enumerate(["op1", "op2", "op3", "op4"]):
                    qd[key] = non_empty[idx_o] if idx_o < len(non_empty) else None

        # Shuffle questions within each section (keeping choice_group pairs together)
        by_sec = {}
        for qd in q_list:
            by_sec.setdefault(qd["section_id"], []).append(qd)
        shuffled_all = []
        sec_order = [s["id"] for s in sections] if sections else list(by_sec.keys())
        for sid in sec_order:
            items = by_sec.get(sid, [])
            units = []
            cg_map = {}
            for item in items:
                cg = item.get("choice_group")
                if cg:
                    if cg not in cg_map:
                        cg_map[cg] = []
                        units.append(cg_map[cg])
                    cg_map[cg].append(item)
                else:
                    units.append([item])
            random.shuffle(units)
            for u in units:
                shuffled_all.extend(u)
        q_list = shuffled_all

    return jsonify({
        "exam": dict(exam_row),
        "sections": sections,
        "questions": q_list,
    })


@app.route("/exam/<int:exam_id>/submit", methods=["POST"])
def exam_submit(exam_id):
    if not require_student():
        return jsonify({"error": "Unauthorized"}), 401

    data = request.get_json() or {}
    answers = data.get("answers", {})
    tab_switches = int(data.get("tab_switches") or 0)
    fullscreen_exits = int(data.get("fullscreen_exits") or 0)
    copy_attempts = int(data.get("copy_attempts") or 0)

    db = get_db()
    q_rows = db.execute("""
        SELECT q.id, q.answer, q.qtype, q.marks
        FROM questions q
        JOIN exam_questions eq ON eq.question_id = q.id
        WHERE eq.exam_id = ?
    """, (exam_id,)).fetchall()

    mcq_score = 0
    total_marks = compute_exam_total_marks(db, exam_id)
    subjective_submissions = []

    for q in q_rows:
        qid = str(q["id"])
        qtype = q["qtype"] or "mcq"
        marks = int(q["marks"] or 1)
        user_answer = answers.get(qid)
        if not user_answer:
            continue
        if qtype == "mcq":
            if user_answer == q["answer"]:
                mcq_score += marks
        else:
            if str(user_answer).strip():
                subjective_submissions.append((session["username"], q["id"], user_answer))

    cur = db.execute(
        """INSERT INTO results (username, score, exam_id, total_marks, tab_switches, fullscreen_exits, copy_attempts, submitted_at, answers_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            session["username"],
            mcq_score,
            exam_id,
            total_marks,
            tab_switches,
            fullscreen_exits,
            copy_attempts,
            datetime.now().isoformat(timespec="seconds"),
            json.dumps(answers),
        ),
    )
    result_rowid = cur.lastrowid

    for s in subjective_submissions:
        db.execute(
            "INSERT INTO submissions (username, q_id, answer_text, awarded_marks, result_rowid, exam_id) VALUES (?, ?, ?, NULL, ?, ?)",
            (s[0], s[1], s[2], result_rowid, exam_id),
        )

    db.commit()
    db.close()

    return jsonify({
        "result_id": result_rowid,
        "score": mcq_score,
        "total_marks": total_marks,
        "message": "Exam submitted successfully",
    })


@app.route("/result/<int:result_id>/review", methods=["GET"])
def result_review(result_id):
    if "username" not in session:
        return jsonify({"error": "Unauthorized"}), 401

    db = get_db()
    res = db.execute("""
        SELECT r.rowid AS id, r.username, r.score, r.total_marks, r.tab_switches, r.fullscreen_exits, r.copy_attempts,
               r.submitted_at, r.exam_id, r.answers_json,
               COALESCE(e.title, 'Practice Exam') AS exam_title,
               COALESCE(e.subject, 'General') AS subject
        FROM results r
        LEFT JOIN exams e ON r.exam_id = e.id
        WHERE r.rowid = ?
    """, (result_id,)).fetchone()

    if not res:
        db.close()
        return jsonify({"error": "Result not found"}), 404

    if session.get("role") != "admin" and res["username"] != session["username"]:
        db.close()
        return jsonify({"error": "Unauthorized"}), 403

    answers = {}
    try:
        answers = json.loads(res["answers_json"] or "{}")
    except Exception:
        answers = {}

    q_rows = []
    if res["exam_id"]:
        q_rows = db.execute("""
            SELECT q.*, eq.section_id, es.name AS section_name
            FROM questions q
            JOIN exam_questions eq ON eq.question_id = q.id
            LEFT JOIN exam_sections es ON eq.section_id = es.id
            WHERE eq.exam_id = ?
            ORDER BY COALESCE(eq.section_id, 0) ASC, q.id ASC
        """, (res["exam_id"],)).fetchall()

    sub_rows = db.execute(
        "SELECT q_id, awarded_marks FROM submissions WHERE result_rowid = ?",
        (result_id,),
    ).fetchall()
    subj_marks = {r["q_id"]: r["awarded_marks"] for r in sub_rows}
    db.close()

    review_items = []
    for q in q_rows:
        qd = dict(q)
        qid_str = str(q["id"])
        student_ans = answers.get(qid_str, "")
        qd["student_answer"] = student_ans
        if qd["qtype"] == "mcq":
            qd["is_correct"] = bool(student_ans and student_ans == qd["answer"])
            qd["awarded_marks"] = qd["marks"] if qd["is_correct"] else 0
        else:
            qd["is_correct"] = None
            qd["awarded_marks"] = subj_marks.get(q["id"])
        review_items.append(qd)

    return jsonify({
        "result": {
            "id": res["id"],
            "username": res["username"],
            "score": res["score"],
            "total_marks": res["total_marks"],
            "tab_switches": res["tab_switches"] or 0,
            "fullscreen_exits": res["fullscreen_exits"] or 0,
            "copy_attempts": res["copy_attempts"] or 0,
            "submitted_at": res["submitted_at"],
            "exam_title": res["exam_title"],
            "subject": res["subject"],
        },
        "questions": review_items,
    })


if __name__ == "__main__":
    app.run(debug=True, use_reloader=False)
