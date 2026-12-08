---
tier: 3
role: database-contract
depends-on: architecture/data_model.md · domain/domain_rules.md
feeds-into: api/helpdesk/schema.sql · execution/tasks.md
updated: 2026-12-08
---

# Database Schema Contract (MySQL 8 / PHP Bridge)

All tables use `hd_` prefix to avoid collisions with existing `srs_genie` tables (`api/helpdesk/schema.sql`).

## Core Tables

- `hd_ticket_statuses (id VARCHAR(36) PK, name VARCHAR(64), status_category ENUM('Open','Paused','Resolved'), color VARCHAR(32), is_default_open TINYINT(1), is_default_reopen TINYINT(1))`
- `hd_ticket_priorities (id VARCHAR(36) PK, name VARCHAR(32), sort_order INT, color VARCHAR(32))`
- `hd_ticket_types (id VARCHAR(36) PK, name VARCHAR(64), description TEXT)`
- `hd_ticket_templates (id VARCHAR(36) PK, name VARCHAR(128), default_type_id VARCHAR(36), default_priority_id VARCHAR(36), fields_json JSON)`
- `hd_teams (id VARCHAR(36) PK, name VARCHAR(128), description TEXT, agent_ids_json JSON)`
- `hd_agents (user_id VARCHAR(64) PK, name VARCHAR(128), email VARCHAR(190), availability ENUM('Available','Busy','Offline'), team_ids_json JSON)`
- `hd_assignment_rules (id VARCHAR(36) PK, name VARCHAR(128), enabled TINYINT(1), priority INT, strategy ENUM('RoundRobin','LoadBalance'), match_priority_ids_json JSON, match_type_ids_json JSON, team_id VARCHAR(36), agent_ids_json JSON, last_assigned_agent_id VARCHAR(64))`
- `hd_holiday_lists (id VARCHAR(36) PK, name VARCHAR(128), dates_json JSON)`
- `hd_slas (id VARCHAR(36) PK, name VARCHAR(128), is_default TINYINT(1), enabled TINYINT(1), holiday_list_id VARCHAR(36), working_days_json JSON, priority_targets_json JSON)`
- `hd_customers (id VARCHAR(36) PK, name VARCHAR(190), tenant_id VARCHAR(64), domain VARCHAR(190), member_user_ids_json JSON, notes TEXT)`
- `hd_tickets (id VARCHAR(36) PK, ticket_number VARCHAR(24) UNIQUE, subject VARCHAR(255), description MEDIUMTEXT, status_id VARCHAR(36), status_category ENUM('Open','Paused','Resolved'), priority_id VARCHAR(36), type_id VARCHAR(36), template_id VARCHAR(36), custom_fields_json JSON, source ENUM('Portal','Email','Phone'), raised_by_user_id VARCHAR(64), tenant_id VARCHAR(64), customer_id VARCHAR(36), assigned_to_user_id VARCHAR(64), team_id VARCHAR(36), sla_id VARCHAR(36), response_by DATETIME, resolution_by DATETIME, first_responded_on DATETIME, on_hold_since DATETIME, total_hold_seconds INT DEFAULT 0, resolution_date DATETIME, tags_json JSON, linked_ticket_ids_json JSON, merged_into_id VARCHAR(36), csat_rating TINYINT, csat_feedback TEXT, created_at DATETIME, updated_at DATETIME)` — Indexes on `(tenant_id, status_category)`, `(assigned_to_user_id, status_category)`, `(ticket_number)`.
- `hd_ticket_comments (id VARCHAR(36) PK, ticket_id VARCHAR(36) INDEX, author_id VARCHAR(64), author_name VARCHAR(128), author_role VARCHAR(32), body MEDIUMTEXT, is_internal TINYINT(1) DEFAULT 0, attachments_json JSON, reactions_json JSON, cited_article_ids_json JSON, created_at DATETIME)`
- `hd_ticket_activities (id VARCHAR(36) PK, ticket_id VARCHAR(36) INDEX, actor_id VARCHAR(64), actor_name VARCHAR(128), field VARCHAR(64), old_value TEXT, new_value TEXT, created_at DATETIME)`
- `hd_kb_categories (id VARCHAR(36) PK, name VARCHAR(128), slug VARCHAR(128) UNIQUE, description TEXT, parent_category_id VARCHAR(36), is_pinned TINYINT(1), pin_order INT, is_system_general TINYINT(1))`
- `hd_kb_articles (id VARCHAR(36) PK, title VARCHAR(255), slug VARCHAR(190) UNIQUE, content MEDIUMTEXT, category_id VARCHAR(36) INDEX, author_id VARCHAR(64), status ENUM('Draft','Published','Archived'), access ENUM('Public','Customers','Private'), weight INT DEFAULT 0, is_pinned TINYINT(1), pin_order INT, views INT DEFAULT 0, helpful_count INT DEFAULT 0, not_helpful_count INT DEFAULT 0, voted_user_ids_json JSON, created_at DATETIME, updated_at DATETIME)`
- `hd_saved_replies (id VARCHAR(36) PK, title VARCHAR(128), body MEDIUMTEXT, scope ENUM('Personal','Team'), owner_user_id VARCHAR(64), team_id VARCHAR(36))`
- `hd_custom_views (id VARCHAR(36) PK, name VARCHAR(128), owner_user_id VARCHAR(64), filters_json JSON, sort_by VARCHAR(64), columns_json JSON)`
- `hd_notifications (id VARCHAR(36) PK, user_id VARCHAR(64) INDEX, ticket_id VARCHAR(36), title VARCHAR(190), message TEXT, is_read TINYINT(1) DEFAULT 0, created_at DATETIME)`
- `hd_call_logs (id VARCHAR(36) PK, direction ENUM('Inbound','Outbound'), caller_number VARCHAR(64), callee_number VARCHAR(64), duration_seconds INT, status ENUM('Completed','Missed','Voicemail'), ticket_id VARCHAR(36), customer_id VARCHAR(36), agent_user_id VARCHAR(64), notes TEXT, created_at DATETIME)`
- `hd_settings (id VARCHAR(32) PK, config_json JSON, updated_at DATETIME)`
