-- Lattice24 Platform Database Schema

-- Enterprise inquiries from showcase site
CREATE TABLE inquiries (
    id SERIAL PRIMARY KEY,
    session_id VARCHAR(255) NOT NULL,
    company_name VARCHAR(255),
    contact_email VARCHAR(255) NOT NULL,
    contact_name VARCHAR(255),
    industry VARCHAR(100) CHECK (industry IN ('oil_gas', 'pharma', 'medical', 'finance', 'quantum', 'other')),
    message TEXT,
    source_demo VARCHAR(100) CHECK (source_demo IN ('oil_gas', 'pharma', 'medical', 'carbon', 'speech', 'unknown')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    assigned_to_sales BOOLEAN DEFAULT FALSE,
    sales_response TEXT,
    sales_responded_at TIMESTAMP
);

CREATE INDEX idx_inquiries_session ON inquiries(session_id);
CREATE INDEX idx_inquiries_email ON inquiries(contact_email);
CREATE INDEX idx_inquiries_created ON inquiries(created_at DESC);

-- Demo engagement tracking
CREATE TABLE demo_sessions (
    id SERIAL PRIMARY KEY,
    session_id VARCHAR(255) NOT NULL UNIQUE,
    demo_type VARCHAR(100) NOT NULL, -- 'oil_gas', 'pharma', 'medical', 'carbon', 'speech'
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMP,
    duration_seconds INTEGER,
    interactions INTEGER DEFAULT 0, -- Clicks, inputs, etc.
    converted_to_inquiry BOOLEAN DEFAULT FALSE
);

CREATE INDEX idx_demo_sessions_type ON demo_sessions(demo_type);
CREATE INDEX idx_demo_sessions_started ON demo_sessions(started_at DESC);

-- Support tickets
CREATE TABLE support_tickets (
    id SERIAL PRIMARY KEY,
    ticket_id VARCHAR(50) UNIQUE NOT NULL,
    session_id VARCHAR(255),
    subject VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    priority VARCHAR(20) DEFAULT 'normal', -- 'low', 'normal', 'high', 'critical'
    status VARCHAR(50) DEFAULT 'open', -- 'open', 'in_progress', 'resolved', 'closed'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP,
    assigned_to VARCHAR(100) DEFAULT 'support', -- Agent that owns this
    resolution_notes TEXT
);

CREATE INDEX idx_support_status ON support_tickets(status);
CREATE INDEX idx_support_created ON support_tickets(created_at DESC);

-- Analytics events
CREATE TABLE analytics_events (
    id SERIAL PRIMARY KEY,
    event_type VARCHAR(100) NOT NULL, -- 'page_view', 'demo_start', 'demo_complete', 'inquiry_submit', etc.
    session_id VARCHAR(255),
    metadata JSONB, -- Flexible event data
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_analytics_type ON analytics_events(event_type);
CREATE INDEX idx_analytics_created ON analytics_events(created_at DESC);
CREATE INDEX idx_analytics_metadata ON analytics_events USING GIN (metadata);

-- Agent activity log
CREATE TABLE agent_logs (
    id SERIAL PRIMARY KEY,
    agent_name VARCHAR(100) NOT NULL, -- 'showcase', 'sales', 'deployment', etc.
    action VARCHAR(255) NOT NULL,
    session_id VARCHAR(255),
    input_message TEXT,
    output_message TEXT,
    duration_ms INTEGER,
    success BOOLEAN DEFAULT TRUE,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_agent_logs_agent ON agent_logs(agent_name);
CREATE INDEX idx_agent_logs_created ON agent_logs(created_at DESC);
CREATE INDEX idx_agent_logs_success ON agent_logs(success);
