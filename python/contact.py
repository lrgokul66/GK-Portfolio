# ============================================================
# contact.py - Contact Form Handler (HTTP CGI / WSGI Script)
# File: python/contact.py
# Description: Receives POST data from the Contact form,
#              validates inputs, inserts into MySQL, and returns
#              a JSON response.
#
# Run modes:
#   a) CGI (with XAMPP/Apache):
#      Place portfolio/ under htdocs, enable CGI in httpd.conf,
#      and add the shebang line at top pointing to your Python.
#
#   b) Standalone HTTP server (easiest for testing):
#      python contact.py          → starts on http://localhost:8000
#
# The frontend's fetch() call posts to /python/contact.py (CGI)
# or http://localhost:8000 (standalone server mode).
# ============================================================

import json
import sys
import re
import os
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs

# Append the python directory to sys.path so db.py can be found
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)

from db import get_connection, close_connection
from mysql.connector import Error


# ── Constants ────────────────────────────────────────────────
PORT        = 8000          # Port for standalone server mode
MAX_NAME    = 150           # Maximum length for full_name
MAX_EMAIL   = 255           # Maximum length for email
MAX_SUBJECT = 255           # Maximum length for subject
MAX_MESSAGE = 5000          # Maximum length for message
EMAIL_REGEX = re.compile(
    r'^[a-zA-Z0-9_.+\-]+@[a-zA-Z0-9\-]+\.[a-zA-Z0-9.\-]+$'
)


# ── Validation ───────────────────────────────────────────────

def validate_inputs(full_name: str, email: str, subject: str, message: str) -> list[str]:
    """
    Validate all contact form fields.

    Args:
        full_name: Sender's full name.
        email:     Sender's email address.
        subject:   Message subject.
        message:   Message body.

    Returns:
        A list of error strings. Empty list means all inputs are valid.
    """
    errors = []

    # ── Full Name ────────────────────────────────────────────
    if not full_name:
        errors.append("Full name is required.")
    elif len(full_name) > MAX_NAME:
        errors.append(f"Full name must not exceed {MAX_NAME} characters.")

    # ── Email ────────────────────────────────────────────────
    if not email:
        errors.append("Email address is required.")
    elif not EMAIL_REGEX.match(email):
        errors.append("Please enter a valid email address.")
    elif len(email) > MAX_EMAIL:
        errors.append(f"Email must not exceed {MAX_EMAIL} characters.")

    # ── Subject ──────────────────────────────────────────────
    if not subject:
        errors.append("Subject is required.")
    elif len(subject) > MAX_SUBJECT:
        errors.append(f"Subject must not exceed {MAX_SUBJECT} characters.")

    # ── Message ──────────────────────────────────────────────
    if not message:
        errors.append("Message is required.")
    elif len(message) > MAX_MESSAGE:
        errors.append(f"Message must not exceed {MAX_MESSAGE} characters.")

    return errors


# ── Database Operation ───────────────────────────────────────

def save_contact_message(full_name: str, email: str, subject: str, message: str) -> dict:
    """
    Insert a validated contact message into the database.

    Args:
        full_name: Sender's full name.
        email:     Sender's email address.
        subject:   Message subject.
        message:   Message body.

    Returns:
        dict with keys:
            success (bool): True if inserted, False otherwise.
            message (str):  Human-readable result description.
    """
    connection = None
    cursor     = None

    sql = """
        INSERT INTO contact_messages (full_name, email, subject, message)
        VALUES (%s, %s, %s, %s)
    """

    try:
        connection = get_connection()
        cursor     = connection.cursor()
        cursor.execute(sql, (full_name, email, subject, message))
        connection.commit()

        return {
            "success": True,
            "message": "Your message has been sent successfully! I'll get back to you soon."
        }

    except Error as db_err:
        return {
            "success": False,
            "message": f"Database error: {db_err}"
        }

    except Exception as exc:
        return {
            "success": False,
            "message": f"An unexpected error occurred: {exc}"
        }

    finally:
        close_connection(connection, cursor)


# ── Request Handler ──────────────────────────────────────────

def handle_contact_request(post_body: bytes) -> dict:
    """
    Parse POST body, validate, and persist the contact message.

    Args:
        post_body: Raw bytes of the POST request body.
                   Supports both application/x-www-form-urlencoded
                   and application/json content types.

    Returns:
        A dict with 'success' (bool) and 'message' (str).
    """
    # ── Parse JSON or form-encoded body ─────────────────────
    try:
        data      = json.loads(post_body.decode("utf-8"))
        full_name = str(data.get("full_name", "")).strip()
        email     = str(data.get("email",     "")).strip()
        subject   = str(data.get("subject",   "")).strip()
        message   = str(data.get("message",   "")).strip()
    except (json.JSONDecodeError, ValueError):
        # Fall back to form-encoded
        params    = parse_qs(post_body.decode("utf-8"))
        full_name = params.get("full_name", [""])[0].strip()
        email     = params.get("email",     [""])[0].strip()
        subject   = params.get("subject",   [""])[0].strip()
        message   = params.get("message",   [""])[0].strip()

    # ── Validate ─────────────────────────────────────────────
    errors = validate_inputs(full_name, email, subject, message)
    if errors:
        return {"success": False, "message": " | ".join(errors)}

    # ── Persist ───────────────────────────────────────────────
    return save_contact_message(full_name, email, subject, message)


# ── Standalone HTTP Server ───────────────────────────────────

class ContactHandler(BaseHTTPRequestHandler):
    """Simple HTTP handler for standalone server mode (testing)."""

    def do_OPTIONS(self):
        """Handle CORS preflight requests."""
        self.send_response(200)
        self._set_cors_headers()
        self.end_headers()

    def do_POST(self):
        """Handle POST requests from the contact form."""
        content_length = int(self.headers.get("Content-Length", 0))
        post_body      = self.rfile.read(content_length)

        result      = handle_contact_request(post_body)
        json_output = json.dumps(result).encode("utf-8")

        self.send_response(200)
        self._set_cors_headers()
        self.send_header("Content-Type",   "application/json")
        self.send_header("Content-Length", str(len(json_output)))
        self.end_headers()
        self.wfile.write(json_output)

    def _set_cors_headers(self):
        """Add CORS headers to allow requests from the frontend."""
        self.send_header("Access-Control-Allow-Origin",  "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def log_message(self, format, *args):
        """Override to suppress default access log noise during testing."""
        sys.stderr.write(f"[ContactServer] {self.address_string()} - {format % args}\n")


# ── Entry Point ──────────────────────────────────────────────

if __name__ == "__main__":
    # ── CGI mode detection ───────────────────────────────────
    # When run as a CGI script by Apache, REQUEST_METHOD is set.
    if os.environ.get("REQUEST_METHOD") == "POST":
        # CGI mode
        content_length = int(os.environ.get("CONTENT_LENGTH", 0))
        post_body      = sys.stdin.buffer.read(content_length)
        result         = handle_contact_request(post_body)

        print("Content-Type: application/json")
        print("Access-Control-Allow-Origin: *")
        print()  # blank line separates headers from body
        print(json.dumps(result))

    else:
        # Standalone server mode
        server = HTTPServer(("", PORT), ContactHandler)
        print(f"[ContactServer] Running at http://localhost:{PORT}")
        print("[ContactServer] Press Ctrl+C to stop.")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\n[ContactServer] Stopped.")
            server.server_close()
