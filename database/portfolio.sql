-- ============================================================
-- Portfolio Database Setup
-- File: database/portfolio.sql
-- Description: Creates the portfolio_db database and all tables
--              required for the Personal Portfolio Website,
--              including the Admin Panel (admin_users table +
--              status/updated_at columns on contact_messages).
-- Usage: Import in phpMyAdmin or run via MySQL CLI:
--        mysql -u root -p < database/portfolio.sql
-- ============================================================

-- Create the database if it doesn't exist
CREATE DATABASE IF NOT EXISTS `portfolio_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- Select the database
USE `portfolio_db`;

-- ============================================================
-- Table: contact_messages
-- Stores messages submitted through the Contact Us form.
-- New columns: status, updated_at
-- ============================================================
DROP TABLE IF EXISTS `contact_messages`;

CREATE TABLE `contact_messages` (
  `id`           INT(11)                    NOT NULL AUTO_INCREMENT,
  `full_name`    VARCHAR(150)               NOT NULL COMMENT 'Full name of the sender',
  `email`        VARCHAR(255)               NOT NULL COMMENT 'Email address of the sender',
  `subject`      VARCHAR(255)               NOT NULL COMMENT 'Subject of the message',
  `message`      TEXT                       NOT NULL COMMENT 'Body of the message',
  `status`       ENUM('unread','read')      NOT NULL DEFAULT 'unread' COMMENT 'Read/unread status',
  `submitted_at` DATETIME                   NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Timestamp when the message was submitted',
  `updated_at`   DATETIME                   NULL ON UPDATE CURRENT_TIMESTAMP COMMENT 'Timestamp of last status change',
  PRIMARY KEY (`id`),
  INDEX `idx_email`        (`email`),
  INDEX `idx_submitted_at` (`submitted_at`),
  INDEX `idx_status`       (`status`)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Stores contact form submissions from the portfolio website';

-- ============================================================
-- Table: admin_users
-- Stores admin login credentials (password is bcrypt-hashed).
-- ============================================================
DROP TABLE IF EXISTS `admin_users`;

CREATE TABLE `admin_users` (
  `id`            INT(11)      NOT NULL AUTO_INCREMENT,
  `username`      VARCHAR(80)  NOT NULL UNIQUE COMMENT 'Admin login username',
  `password_hash` VARCHAR(255) NOT NULL COMMENT 'Werkzeug/bcrypt hashed password',
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Admin panel users';

-- ============================================================
-- Default admin user
-- Username : admin
-- Password : admin123  (stored as werkzeug pbkdf2:sha256 hash)
-- CHANGE THIS PASSWORD in production!
-- ============================================================
INSERT INTO `admin_users` (`username`, `password_hash`) VALUES
('admin', 'scrypt:32768:8:1$nhAba0ipFUPan4YB$92811438e43ebacee6026b5cdd58ca0cbbccedfcb42d6f76ee8b79403187f5c922fe3ecc58686135d9be762e26596441121b6963ceb89fa3927b35b53b08a0c2');

-- ============================================================
-- Sample Contact Messages (with status)
-- ============================================================
INSERT INTO `contact_messages` (`full_name`, `email`, `subject`, `message`, `status`, `submitted_at`) VALUES
(
  'Alice Johnson',
  'alice.johnson@example.com',
  'Job Opportunity – Full Stack Developer',
  'Hello! I came across your portfolio and was impressed by your work on the e-commerce project. We have an opening for a Full Stack Developer at TechCorp. Would love to connect!',
  'read',
  '2026-06-15 09:30:00'
),
(
  'Bob Smith',
  'bob.smith@example.com',
  'Project Collaboration',
  'Hi, I am working on an open-source project and I think your skills in Bootstrap and JavaScript would be a great fit. Let me know if you are interested in collaborating.',
  'unread',
  '2026-06-20 14:45:00'
),
(
  'Carol White',
  'carol.white@example.com',
  'Freelance Project Inquiry',
  'I need a responsive portfolio website built for my photography business. I reviewed your projects and I am confident you can deliver exactly what I need. Please reach out.',
  'unread',
  '2026-07-01 11:00:00'
),
(
  'David Brown',
  'david.brown@example.com',
  'Internship Referral',
  'Great portfolio! I would like to refer you to our internship program at Innovate Labs. Please send me your updated resume at your earliest convenience.',
  'unread',
  '2026-07-05 16:20:00'
),
(
  'Eva Martinez',
  'eva.martinez@example.com',
  'General Inquiry',
  'Hello! I really liked your portfolio design. Could you share what tools and libraries you used? I am building my own portfolio and looking for inspiration.',
  'read',
  '2026-07-07 10:10:00'
);
