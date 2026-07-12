# ============================================================
# app.py  –  Portfolio Flask Application
# File   : python/app.py
# Run    : python python/app.py   (starts on http://localhost:8000)
#
# Routes
# ──────
#  Public
#    POST /              → Contact form AJAX handler
#
#  Admin (session-protected)
#    GET  /admin/login   → Login form
#    POST /admin/login   → Authenticate
#    GET  /admin/logout  → Destroy session
#    GET  /admin/dashboard              → Stats overview
#    GET  /admin/messages               → Paginated message list
#    GET  /admin/messages/<id>          → Message detail (marks as read)
#    POST /admin/messages/<id>/mark-read
#    POST /admin/messages/<id>/mark-unread
#    POST /admin/messages/<id>/delete
#
# Security
# ────────
#  • Server-side Flask sessions with strong secret key
#  • Passwords verified with werkzeug.security (pbkdf2:sha256)
#  • All DB queries use parameterized prepared statements
#  • User-generated output escaped via Jinja2 auto-escaping (|e)
#  • login_required decorator blocks unauthenticated requests
# ============================================================

import os
import re
import json
import sys
from datetime import date, datetime
from functools import wraps

from flask import (
    Flask, request, session, redirect, url_for,
    render_template, jsonify, flash, abort
)
from werkzeug.security import check_password_hash

# Add python/ directory to path so db module can be found
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)

from db import get_connection, close_connection
from mysql.connector import Error

# ── App Configuration ────────────────────────────────────────
app = Flask(
    __name__,
    template_folder=os.path.join(os.path.dirname(SCRIPT_DIR), "admin"),
    static_folder=os.path.join(os.path.dirname(SCRIPT_DIR), "css"),
    static_url_path="/css"
)

# IMPORTANT: Change this to a strong random string in production!
app.secret_key = os.environ.get("FLASK_SECRET", "portfolio-admin-secret-key-change-in-prod")
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"]  = "Lax"

# ── Constants ────────────────────────────────────────────────
PORT         = 8000
PER_PAGE     = 10
EMAIL_REGEX  = re.compile(r'^[a-zA-Z0-9_.+\-]+@[a-zA-Z0-9\-]+\.[a-zA-Z0-9.\-]+$')

# ── Decorators ───────────────────────────────────────────────

def login_required(f):
    """Redirect to login page if the admin session is not active."""
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get("admin_logged_in"):
            return redirect(url_for("admin_login"))
        return f(*args, **kwargs)
    return decorated

# ── Database Helpers ─────────────────────────────────────────

def db_query(sql: str, params: tuple = (), fetch: str = "none"):
    """
    Execute a parameterized SQL statement.

    Args:
        sql    : SQL string with %s placeholders.
        params : Tuple of values to bind.
        fetch  : "one" | "all" | "none"

    Returns:
        Row(s) for SELECT; lastrowid for INSERT; rowcount for UPDATE/DELETE.
    """
    connection = None
    cursor     = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(sql, params)
        if fetch == "one":
            result = cursor.fetchone()
        elif fetch == "all":
            result = cursor.fetchall()
        else:
            connection.commit()
            result = cursor.lastrowid if sql.strip().upper().startswith("INSERT") else cursor.rowcount
        return result
    except Error as e:
        raise e
    finally:
        close_connection(connection, cursor)

# ── Input Validation ─────────────────────────────────────────

def validate_contact(data: dict) -> list:
    errors = []
    name    = data.get("full_name", "").strip()
    email   = data.get("email",     "").strip()
    subject = data.get("subject",   "").strip()
    message = data.get("message",   "").strip()

    if not name or len(name) > 150:
        errors.append("Full name is required (max 150 chars).")
    if not email or not EMAIL_REGEX.match(email) or len(email) > 255:
        errors.append("A valid email address is required.")
    if not subject or len(subject) > 255:
        errors.append("Subject is required (max 255 chars).")
    if not message or len(message) > 5000:
        errors.append("Message is required (max 5000 chars).")
    return errors

# ── Public Route – Contact Form ───────────────────────────────

@app.route("/", methods=["POST", "OPTIONS"])
def contact_form():
    """
    Public AJAX endpoint consumed by the portfolio contact form.
    Accepts application/json or form-encoded body.
    """
    if request.method == "OPTIONS":
        return _cors_response(jsonify({}), 200)

    try:
        if request.is_json:
            data = request.get_json(force=True)
        else:
            data = request.form.to_dict()
    except Exception:
        data = {}

    errors = validate_contact(data)
    if errors:
        return _cors_response(
            jsonify({"success": False, "message": " | ".join(errors)}), 400
        )

    try:
        db_query(
            "INSERT INTO contact_messages (full_name, email, subject, message) VALUES (%s, %s, %s, %s)",
            (
                data["full_name"].strip(),
                data["email"].strip(),
                data["subject"].strip(),
                data["message"].strip()
            )
        )
        return _cors_response(
            jsonify({"success": True,
                     "message": "Your message has been sent successfully! I'll get back to you soon."}),
            200
        )
    except Error as e:
        return _cors_response(
            jsonify({"success": False, "message": f"Database error: {e}"}), 500
        )

def _cors_response(response, status):
    response.headers["Access-Control-Allow-Origin"]  = "*"
    response.headers["Access-Control-Allow-Methods"] = "POST, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    response.status_code = status
    return response

# ── Admin Auth Routes ─────────────────────────────────────────

@app.route("/admin/login", methods=["GET", "POST"])
def admin_login():
    if session.get("admin_logged_in"):
        return redirect(url_for("admin_dashboard"))

    error = None
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")

        if not username or not password:
            error = "Both username and password are required."
        else:
            try:
                user = db_query(
                    "SELECT id, username, password_hash FROM admin_users WHERE username = %s LIMIT 1",
                    (username,),
                    fetch="one"
                )
                if user and check_password_hash(user["password_hash"], password):
                    session.clear()
                    session["admin_logged_in"] = True
                    session["admin_user"]      = user["username"]
                    return redirect(url_for("admin_dashboard"))
                else:
                    error = "Invalid username or password."
            except Error as e:
                error = "Database error. Please try again."

    return render_template("login.html", error=error)


@app.route("/admin/logout")
@login_required
def admin_logout():
    session.clear()
    return redirect(url_for("admin_login"))


# ── Admin Dashboard ───────────────────────────────────────────

@app.route("/admin/dashboard")
@login_required
def admin_dashboard():
    try:
        total    = db_query("SELECT COUNT(*) AS c FROM contact_messages", fetch="one")["c"]
        unread   = db_query("SELECT COUNT(*) AS c FROM contact_messages WHERE status='unread'", fetch="one")["c"]
        read_cnt = db_query("SELECT COUNT(*) AS c FROM contact_messages WHERE status='read'",   fetch="one")["c"]
        today_cnt= db_query(
            "SELECT COUNT(*) AS c FROM contact_messages WHERE DATE(submitted_at) = CURDATE()",
            fetch="one"
        )["c"]
        contacts = db_query("SELECT COUNT(DISTINCT email) AS c FROM contact_messages", fetch="one")["c"]
    except Error as e:
        total = unread = read_cnt = today_cnt = contacts = "–"

    return render_template(
        "dashboard.html",
        admin_user = session.get("admin_user", "Admin"),
        stats = {
            "total":    total,
            "unread":   unread,
            "read":     read_cnt,
            "today":    today_cnt,
            "contacts": contacts
        }
    )


# ── Admin Messages List ───────────────────────────────────────

@app.route("/admin/messages")
@login_required
def admin_messages():
    search     = request.args.get("search",  "").strip()
    status_f   = request.args.get("status",  "all")
    sort_order = request.args.get("sort",    "desc")
    try:
        page = max(1, int(request.args.get("page", 1)))
    except ValueError:
        page = 1

    # Build WHERE clause
    where_clauses = []
    params        = []

    if search:
        where_clauses.append("(full_name LIKE %s OR email LIKE %s OR subject LIKE %s)")
        like = f"%{search}%"
        params += [like, like, like]

    if status_f in ("read", "unread"):
        where_clauses.append("status = %s")
        params.append(status_f)

    where_sql = ("WHERE " + " AND ".join(where_clauses)) if where_clauses else ""
    order_sql = "DESC" if sort_order != "asc" else "ASC"

    try:
        count_row = db_query(
            f"SELECT COUNT(*) AS c FROM contact_messages {where_sql}",
            tuple(params),
            fetch="one"
        )
        total_count = count_row["c"] if count_row else 0
        total_pages = max(1, (total_count + PER_PAGE - 1) // PER_PAGE)
        page        = min(page, total_pages)
        offset      = (page - 1) * PER_PAGE

        messages = db_query(
            f"SELECT id, full_name, email, subject, status, submitted_at "
            f"FROM contact_messages {where_sql} "
            f"ORDER BY submitted_at {order_sql} "
            f"LIMIT %s OFFSET %s",
            tuple(params) + (PER_PAGE, offset),
            fetch="all"
        ) or []
    except Error as e:
        messages    = []
        total_count = 0
        total_pages = 1

    return render_template(
        "messages.html",
        admin_user  = session.get("admin_user", "Admin"),
        messages    = messages,
        search      = search,
        status_f    = status_f,
        sort_order  = sort_order,
        page        = page,
        total_pages = total_pages,
        total_count = total_count,
        per_page    = PER_PAGE
    )


# ── Admin Message Detail ──────────────────────────────────────

@app.route("/admin/messages/<int:msg_id>")
@login_required
def admin_message_detail(msg_id):
    try:
        msg = db_query(
            "SELECT * FROM contact_messages WHERE id = %s LIMIT 1",
            (msg_id,),
            fetch="one"
        )
    except Error:
        abort(404)

    if not msg:
        abort(404)

    # Auto-mark as read when viewed
    if msg["status"] == "unread":
        try:
            db_query(
                "UPDATE contact_messages SET status='read', updated_at=NOW() WHERE id=%s",
                (msg_id,)
            )
            msg["status"] = "read"
        except Error:
            pass

    return render_template(
        "message_detail.html",
        admin_user = session.get("admin_user", "Admin"),
        msg        = msg
    )


# ── Admin AJAX Actions ────────────────────────────────────────

@app.route("/admin/messages/<int:msg_id>/mark-read", methods=["POST"])
@login_required
def admin_mark_read(msg_id):
    try:
        rows = db_query(
            "UPDATE contact_messages SET status='read', updated_at=NOW() WHERE id=%s",
            (msg_id,)
        )
        return jsonify({"success": True, "status": "read"})
    except Error as e:
        return jsonify({"success": False, "message": str(e)}), 500


@app.route("/admin/messages/<int:msg_id>/mark-unread", methods=["POST"])
@login_required
def admin_mark_unread(msg_id):
    try:
        db_query(
            "UPDATE contact_messages SET status='unread', updated_at=NOW() WHERE id=%s",
            (msg_id,)
        )
        return jsonify({"success": True, "status": "unread"})
    except Error as e:
        return jsonify({"success": False, "message": str(e)}), 500


@app.route("/admin/messages/<int:msg_id>/delete", methods=["POST"])
@login_required
def admin_delete_message(msg_id):
    try:
        db_query("DELETE FROM contact_messages WHERE id=%s", (msg_id,))
        return jsonify({"success": True})
    except Error as e:
        return jsonify({"success": False, "message": str(e)}), 500


# ── 404 handler ───────────────────────────────────────────────

@app.errorhandler(404)
def not_found(e):
    return "<h3 style='font-family:sans-serif;padding:2rem'>404 – Page not found.</h3>", 404


# ── Entry Point ───────────────────────────────────────────────

if __name__ == "__main__":
    print(f"[Portfolio Admin] Flask server starting on http://localhost:{PORT}")
    print(f"[Portfolio Admin] Admin panel  -> http://localhost:{PORT}/admin/login")
    print(f"[Portfolio Admin] Contact API  -> POST http://localhost:{PORT}/")
    app.run(host="0.0.0.0", port=PORT, debug=False)
