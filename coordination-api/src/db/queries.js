import { query } from './index.js';

/**
 * Inquiries
 */
export async function createInquiry(data) {
  const result = await query(
    `INSERT INTO inquiries (session_id, company_name, contact_email, contact_name, industry, message, source_demo)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [data.sessionId, data.companyName, data.contactEmail, data.contactName, data.industry, data.message, data.sourceDemo]
  );
  return result.rows[0];
}

export async function getPendingInquiries() {
  const result = await query(
    `SELECT * FROM inquiries WHERE assigned_to_sales = FALSE ORDER BY created_at DESC`
  );
  return result.rows;
}

/**
 * Demo Sessions
 */
export async function createDemoSession(sessionId, demoType) {
  const result = await query(
    `INSERT INTO demo_sessions (session_id, demo_type)
     VALUES ($1, $2)
     ON CONFLICT (session_id) DO NOTHING
     RETURNING *`,
    [sessionId, demoType]
  );
  return result.rows[0];
}

export async function endDemoSession(sessionId, interactionCount) {
  const result = await query(
    `UPDATE demo_sessions
     SET ended_at = CURRENT_TIMESTAMP,
         duration_seconds = EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - started_at)),
         interactions = $2
     WHERE session_id = $1
     RETURNING *`,
    [sessionId, interactionCount]
  );
  return result.rows[0];
}

/**
 * Support Tickets
 */
export async function createSupportTicket(data) {
  const ticketId = `SUP-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
  const result = await query(
    `INSERT INTO support_tickets (ticket_id, session_id, subject, description, priority)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [ticketId, data.sessionId, data.subject, data.description, data.priority || 'normal']
  );
  return result.rows[0];
}

/**
 * Analytics Events
 */
export async function logEvent(eventType, sessionId, metadata = {}) {
  const result = await query(
    `INSERT INTO analytics_events (event_type, session_id, metadata)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [eventType, sessionId, JSON.stringify(metadata)]
  );
  return result.rows[0];
}

/**
 * Agent Logs
 */
export async function logAgentActivity(agentName, action, data = {}) {
  const result = await query(
    `INSERT INTO agent_logs (agent_name, action, session_id, input_message, output_message, duration_ms, success, error_message)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      agentName,
      action,
      data.sessionId || null,
      data.inputMessage || null,
      data.outputMessage || null,
      data.durationMs || null,
      data.success !== false,
      data.errorMessage || null
    ]
  );
  return result.rows[0];
}
