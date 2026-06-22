-- =========================================================
-- Delhi JanSamadhan AI - MySQL Database Schema
-- Production Deployment Configuration
-- =========================================================

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `feedback`;
DROP TABLE IF EXISTS `notifications`;
DROP TABLE IF EXISTS `complaint_history`;
DROP TABLE IF EXISTS `complaints`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `departments`;
DROP TABLE IF EXISTS `news_updates`;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Departments Table
CREATE TABLE `departments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `description` TEXT,
  `escalation_hours` INT DEFAULT 24,
  `icon` VARCHAR(50),
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Users Table
CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `phone` VARCHAR(20),
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('citizen', 'officer', 'admin', 'cm') NOT NULL DEFAULT 'citizen',
  `department_id` INT DEFAULT NULL,
  `status` VARCHAR(20) DEFAULT 'active',
  `house_no` VARCHAR(100) DEFAULT NULL,
  `street` VARCHAR(150) DEFAULT NULL,
  `landmark` VARCHAR(150) DEFAULT NULL,
  `district` VARCHAR(100) DEFAULT NULL,
  `state` VARCHAR(100) DEFAULT 'Delhi',
  `pincode` VARCHAR(10) DEFAULT NULL,
  `latitude` DECIMAL(10, 8) DEFAULT NULL,
  `longitude` DECIMAL(11, 8) DEFAULT NULL,
  `profile_photo` LONGTEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create index for quick searches
CREATE INDEX idx_user_role ON users(role);
CREATE INDEX idx_user_email ON users(email);

-- 3. Complaints Table
CREATE TABLE `complaints` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(200) NOT NULL,
  `description` TEXT NOT NULL,
  `citizen_id` INT NOT NULL,
  `department_id` INT NOT NULL,
  `district` VARCHAR(100) NOT NULL,
  `location` VARCHAR(255) NOT NULL,
  `latitude` DECIMAL(10, 8) DEFAULT NULL,
  `longitude` DECIMAL(11, 8) DEFAULT NULL,
  `priority` ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium',
  `status` ENUM('submitted', 'assigned', 'in_progress', 'resolved', 'escalated') DEFAULT 'submitted',
  `evidence_url` VARCHAR(255) DEFAULT NULL,
  `ai_category_predicted` VARCHAR(100) DEFAULT NULL,
  `ai_priority_predicted` VARCHAR(50) DEFAULT NULL,
  `is_duplicate` TINYINT(1) DEFAULT 0,
  `duplicate_of_id` INT DEFAULT NULL,
  `sentiment_score` DECIMAL(3, 2) DEFAULT 0.00,
  `ai_summary` TEXT,
  `rating` INT DEFAULT NULL,
  `feedback_remarks` TEXT,
  `sla_expiration` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`citizen_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE RESTRICT,
  FOREIGN KEY (`duplicate_of_id`) REFERENCES `complaints` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_complaint_status ON complaints(status);
CREATE INDEX idx_complaint_priority ON complaints(priority);
CREATE INDEX idx_complaint_district ON complaints(district);
CREATE INDEX idx_complaint_citizen ON complaints(citizen_id);
CREATE INDEX idx_complaint_department ON complaints(department_id);

-- 4. Complaint History Table
CREATE TABLE `complaint_history` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `complaint_id` INT NOT NULL,
  `action_by_user_id` INT NOT NULL,
  `previous_status` VARCHAR(50) DEFAULT NULL,
  `new_status` VARCHAR(50) NOT NULL,
  `remarks` TEXT,
  `evidence_url` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`complaint_id`) REFERENCES `complaints` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`action_by_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Notifications Table
CREATE TABLE `notifications` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `message` TEXT NOT NULL,
  `type` VARCHAR(50) DEFAULT 'info',
  `is_read` TINYINT(1) DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_notification_user ON notifications(user_id, is_read);

-- 6. News & Announcements Table
CREATE TABLE `news_updates` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(200) NOT NULL,
  `content` TEXT NOT NULL,
  `type` VARCHAR(50) DEFAULT 'announcement',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed initial departments
INSERT INTO `departments` (`name`, `code`, `description`, `escalation_hours`, `icon`) VALUES
('Roads & Infrastructure', 'ROADS', 'Potholes, broken roads, pavement repairs', 48, 'Road'),
('Delhi Jal Board (Water)', 'WATER', 'Water leakage, supply shortage, contamination', 24, 'Droplet'),
('Power & Electricity (BSES/NDPL)', 'ELECTRICITY', 'Load shedding, transformer sparking, billing errors', 12, 'Zap'),
('Municipal Sanitation & Waste', 'SANITATION', 'Garbage accumulation, clogged drains, street sweeping', 24, 'Trash2'),
('Public Transport (DTC/Metro)', 'TRANSPORT', 'Bus delays, metro station maintenance, e-rickshaw issues', 36, 'Bus'),
('Health & Mohalla Clinics', 'HEALTH', 'Medicine shortage, clinic hygiene, doctor unavailability', 24, 'HeartPulse'),
('Delhi Police & Safety', 'POLICE', 'Street lights, dark spots, patrolling requests, local nuisance', 12, 'Shield'),
('Education & Gov Schools', 'EDUCATION', 'School infrastructure, mid-day meal issues, staff absence', 48, 'GraduationCap');
