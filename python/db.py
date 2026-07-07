# ============================================================
# db.py - MySQL Database Connection Module
# File: python/db.py
# Description: Provides a reusable MySQL database connection
#              for the Personal Portfolio Website.
# Requirements: pip install mysql-connector-python
# ============================================================

import mysql.connector
from mysql.connector import Error


# ── Database Configuration ──────────────────────────────────
DB_CONFIG = {
    "host":     "localhost",   # MySQL server host (XAMPP default)
    "port":     3306,          # MySQL server port
    "user":     "root",        # MySQL username (XAMPP default)
    "password": "",            # MySQL password  (XAMPP default is empty)
    "database": "portfolio_db" # Database name
}


def get_connection():
    """
    Create and return a MySQL database connection.

    Returns:
        mysql.connector.connection.MySQLConnection: An active database connection.

    Raises:
        mysql.connector.Error: If the connection cannot be established.
    """
    try:
        connection = mysql.connector.connect(**DB_CONFIG)
        if connection.is_connected():
            return connection
    except Error as e:
        # Re-raise so the caller (contact.py) can handle it gracefully
        raise Error(f"Database connection failed: {e}")


def close_connection(connection, cursor=None):
    """
    Safely close a MySQL cursor and connection.

    Args:
        connection: The MySQL connection object to close.
        cursor:     (Optional) The MySQL cursor object to close first.
    """
    try:
        if cursor is not None:
            cursor.close()
        if connection is not None and connection.is_connected():
            connection.close()
    except Error:
        pass  # Silently ignore close errors
