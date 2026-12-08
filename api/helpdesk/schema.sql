-- SRS Genie HelpDesk Module - MySQL 8 Schema
-- Matches .specs/contracts/database_schema.md

CREATE TABLE IF NOT EXISTS hd_ticket_statuses (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(64) NOT NULL,
  status_category ENUM('Open', 'Paused', 'Resolved') NOT NULL,
  color VARCHAR(32) NOT NULL DEFAULT '#38bdf8',
  is_default_open TINYINT(1) NOT NULL DEFAULT 0,
  is_default_reopen TINYINT(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_ticket_priorities (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(32) NOT NULL,
  sort_order INT NOT NULL DEFAULT 1,
  color VARCHAR(32) NOT NULL DEFAULT '#38bdf8'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_ticket_types (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(64) NOT NULL,
  description TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_ticket_templates (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  default_type_id VARCHAR(36),
  default_priority_id VARCHAR(36),
  fields_json JSON NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_teams (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  description TEXT,
  agent_ids_json JSON NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_agents (
  user_id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  email VARCHAR(190) NOT NULL,
  availability ENUM('Available', 'Busy', 'Offline') NOT NULL DEFAULT 'Available',
  team_ids_json JSON NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_assignment_rules (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  priority INT NOT NULL DEFAULT 1,
  strategy ENUM('RoundRobin', 'LoadBalance') NOT NULL DEFAULT 'RoundRobin',
  match_priority_ids_json JSON NOT NULL,
  match_type_ids_json JSON NOT NULL,
  team_id VARCHAR(36),
  agent_ids_json JSON NOT NULL,
  last_assigned_agent_id VARCHAR(64)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_holiday_lists (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  dates_json JSON NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_slas (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  holiday_list_id VARCHAR(36),
  working_days_json JSON NOT NULL,
  priority_targets_json JSON NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_customers (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(190) NOT NULL,
  tenant_id VARCHAR(64) NOT NULL,
  domain VARCHAR(190),
  member_user_ids_json JSON NOT NULL,
  notes TEXT,
  INDEX idx_hd_customers_tenant (tenant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_tickets (
  id VARCHAR(36) PRIMARY KEY,
  ticket_number VARCHAR(24) NOT NULL UNIQUE,
  subject VARCHAR(255) NOT NULL,
  description MEDIUMTEXT NOT NULL,
  status_id VARCHAR(36) NOT NULL,
  status_category ENUM('Open', 'Paused', 'Resolved') NOT NULL,
  priority_id VARCHAR(36) NOT NULL,
  type_id VARCHAR(36),
  template_id VARCHAR(36),
  custom_fields_json JSON,
  source ENUM('Portal', 'Email', 'Phone') NOT NULL DEFAULT 'Portal',
  raised_by_user_id VARCHAR(64) NOT NULL,
  tenant_id VARCHAR(64) NOT NULL,
  customer_id VARCHAR(36),
  assigned_to_user_id VARCHAR(64),
  team_id VARCHAR(36),
  sla_id VARCHAR(36),
  response_by DATETIME,
  resolution_by DATETIME,
  first_responded_on DATETIME,
  on_hold_since DATETIME,
  total_hold_seconds INT NOT NULL DEFAULT 0,
  resolution_date DATETIME,
  tags_json JSON,
  linked_ticket_ids_json JSON,
  merged_into_id VARCHAR(36),
  csat_rating TINYINT,
  csat_feedback TEXT,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  INDEX idx_hd_tickets_tenant_status (tenant_id, status_category),
  INDEX idx_hd_tickets_assignee (assigned_to_user_id, status_category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_ticket_comments (
  id VARCHAR(36) PRIMARY KEY,
  ticket_id VARCHAR(36) NOT NULL,
  author_id VARCHAR(64) NOT NULL,
  author_name VARCHAR(128) NOT NULL,
  author_role VARCHAR(32) NOT NULL,
  body MEDIUMTEXT NOT NULL,
  is_internal TINYINT(1) NOT NULL DEFAULT 0,
  attachments_json JSON,
  reactions_json JSON,
  cited_article_ids_json JSON,
  created_at DATETIME NOT NULL,
  INDEX idx_hd_comments_ticket (ticket_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_ticket_activities (
  id VARCHAR(36) PRIMARY KEY,
  ticket_id VARCHAR(36) NOT NULL,
  actor_id VARCHAR(64) NOT NULL,
  actor_name VARCHAR(128) NOT NULL,
  field VARCHAR(64) NOT NULL,
  old_value TEXT,
  new_value TEXT,
  created_at DATETIME NOT NULL,
  INDEX idx_hd_activities_ticket (ticket_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_kb_categories (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  slug VARCHAR(128) NOT NULL UNIQUE,
  description TEXT,
  parent_category_id VARCHAR(36),
  is_pinned TINYINT(1) NOT NULL DEFAULT 0,
  pin_order INT NOT NULL DEFAULT 1,
  is_system_general TINYINT(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_kb_articles (
  id VARCHAR(36) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(190) NOT NULL UNIQUE,
  content MEDIUMTEXT NOT NULL,
  category_id VARCHAR(36),
  author_id VARCHAR(64) NOT NULL,
  status ENUM('Draft', 'Published', 'Archived') NOT NULL DEFAULT 'Draft',
  access ENUM('Public', 'Customers', 'Private') NOT NULL DEFAULT 'Public',
  weight INT NOT NULL DEFAULT 0,
  is_pinned TINYINT(1) NOT NULL DEFAULT 0,
  pin_order INT NOT NULL DEFAULT 1,
  views INT NOT NULL DEFAULT 0,
  helpful_count INT NOT NULL DEFAULT 0,
  not_helpful_count INT NOT NULL DEFAULT 0,
  voted_user_ids_json JSON,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  INDEX idx_hd_articles_cat (category_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_saved_replies (
  id VARCHAR(36) PRIMARY KEY,
  title VARCHAR(128) NOT NULL,
  body MEDIUMTEXT NOT NULL,
  scope ENUM('Personal', 'Team') NOT NULL DEFAULT 'Team',
  owner_user_id VARCHAR(64),
  team_id VARCHAR(36)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_custom_views (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  owner_user_id VARCHAR(64) NOT NULL,
  filters_json JSON NOT NULL,
  sort_by VARCHAR(64) NOT NULL DEFAULT 'updated_desc',
  columns_json JSON
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_notifications (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  ticket_id VARCHAR(36),
  title VARCHAR(190) NOT NULL,
  message TEXT NOT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  INDEX idx_hd_notifications_user (user_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_call_logs (
  id VARCHAR(36) PRIMARY KEY,
  direction ENUM('Inbound', 'Outbound') NOT NULL,
  caller_number VARCHAR(64) NOT NULL,
  callee_number VARCHAR(64) NOT NULL,
  duration_seconds INT NOT NULL DEFAULT 0,
  status ENUM('Completed', 'Missed', 'Voicemail') NOT NULL,
  ticket_id VARCHAR(36),
  customer_id VARCHAR(36),
  agent_user_id VARCHAR(64),
  notes TEXT,
  created_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS hd_settings (
  id VARCHAR(32) PRIMARY KEY,
  config_json JSON NOT NULL,
  updated_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
