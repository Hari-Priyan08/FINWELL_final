-- FinWell AI MySQL schema (safe to re-run)
CREATE DATABASE IF NOT EXISTS finwell_ai;
USE finwell_ai;

CREATE TABLE IF NOT EXISTS users (
  user_id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
INSERT IGNORE INTO users (user_id, name) VALUES (1, 'Demo User');

CREATE TABLE IF NOT EXISTS documents (
  document_id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  original_filename VARCHAR(255),
  stored_filename VARCHAR(255),
  file_path VARCHAR(500),
  file_hash CHAR(64),
  document_type VARCHAR(50) DEFAULT 'unknown',
  page_count INT DEFAULT 0,
  processing_status VARCHAR(20) DEFAULT 'pending',
  error_message TEXT,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  processed_at TIMESTAMP NULL,
  INDEX (user_id), INDEX (file_hash)
);

CREATE TABLE IF NOT EXISTS transactions (
  transaction_id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  document_id INT,
  transaction_date DATE,
  description VARCHAR(500),
  debit DECIMAL(14,2),
  credit DECIMAL(14,2),
  balance DECIMAL(14,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id), INDEX (document_id)
);

CREATE TABLE IF NOT EXISTS loans (
  loan_id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  document_id INT NULL,
  lender_name VARCHAR(100),
  loan_type VARCHAR(50),
  principal_amount DECIMAL(14,2),
  interest_rate DECIMAL(5,2),
  loan_start_date DATE NULL,
  loan_end_date DATE NULL,
  monthly_emi DECIMAL(14,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS investments (
  investment_id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  document_id INT NULL,
  investment_name VARCHAR(150),
  investment_type VARCHAR(50),
  quantity DECIMAL(14,4),
  purchase_value DECIMAL(14,2),
  current_value DECIMAL(14,2),
  investment_date DATE NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Stage 3 output: reconciliation results per transaction
CREATE TABLE IF NOT EXISTS reconciliation_results (
  transaction_id INT PRIMARY KEY,
  user_id INT NOT NULL,
  merchant VARCHAR(100),
  category VARCHAR(50),
  status VARCHAR(30),
  confidence DECIMAL(4,2),
  note VARCHAR(255),
  reconciled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX (user_id)
);

-- Stage 5 output: snapshots of computed financial summaries
CREATE TABLE IF NOT EXISTS financial_summaries (
  summary_id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  health_score INT,
  data JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_settings (
  user_id INT PRIMARY KEY,
  liquid_balance DECIMAL(14,2)
);
