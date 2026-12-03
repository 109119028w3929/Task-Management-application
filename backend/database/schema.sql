CREATE DATABASE IF NOT EXISTS task_management;
USE task_management;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  description TEXT,
  status ENUM('To Do', 'In Progress', 'Completed') NOT NULL DEFAULT 'To Do',
  priority ENUM('Low', 'Medium', 'High') NOT NULL DEFAULT 'Medium',
  due_date DATE NOT NULL,
  assignee_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_tasks_user FOREIGN KEY (assignee_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_task_status (status),
  INDEX idx_task_due_date (due_date),
  INDEX idx_task_assignee (assignee_id)
);

INSERT INTO users (name, email) VALUES
('Nikhil Shetty', 'nikhil@example.com'),
('Aarav Sharma', 'aarav@example.com'),
('Priya Patel', 'priya@example.com')
ON DUPLICATE KEY UPDATE name = VALUES(name);
