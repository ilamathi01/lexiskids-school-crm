-- Engagement-owned schema (database "engagement"). Idempotent so existing deployments baseline cleanly.
CREATE SEQUENCE IF NOT EXISTS crm_calendar_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS crm_enquiry_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS crm_message_templates_seq START WITH 1 INCREMENT BY 50;

CREATE TABLE IF NOT EXISTS crm_calendar_event (
    id BIGINT PRIMARY KEY,
    description VARCHAR(255),
    end_date DATE,
    event_date DATE NOT NULL,
    event_time TIME(0),
    event_type VARCHAR(255),
    location VARCHAR(255),
    title VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_enquiries (
    id BIGINT PRIMARY KEY,
    area VARCHAR(255),
    child_name VARCHAR(255),
    date_of_birth DATE,
    enquiry_date DATE,
    expected_joining_date DATE,
    follow_up_done BOOLEAN NOT NULL,
    interested_class VARCHAR(255),
    next_follow_up_date DATE,
    notes VARCHAR(255),
    parent_name VARCHAR(255),
    phone VARCHAR(255),
    source VARCHAR(255),
    stage VARCHAR(255) NOT NULL,
    whatsapp_number VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS crm_message_templates (
    id BIGINT PRIMARY KEY,
    channel VARCHAR(255) NOT NULL,
    created_at TIMESTAMP(6),
    message_content VARCHAR(4000) NOT NULL,
    title VARCHAR(255) NOT NULL
);
