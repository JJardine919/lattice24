import { query } from '../index.js';

/**
 * Create a new proposal
 */
export async function createProposal(data) {
  const {
    inquiry_id,
    company_name,
    contact_email,
    industry,
    proposal_text,
    roi_projection,
    pricing
  } = data;

  const result = await query(`
    INSERT INTO proposals (
      inquiry_id, company_name, contact_email, industry,
      proposal_text, roi_projection, pricing, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'draft')
    RETURNING *
  `, [
    inquiry_id,
    company_name,
    contact_email,
    industry,
    proposal_text,
    JSON.stringify(roi_projection),
    JSON.stringify(pricing)
  ]);

  return result.rows[0];
}

/**
 * Get proposal by ID
 */
export async function getProposal(id) {
  const result = await query('SELECT * FROM proposals WHERE id = $1', [id]);
  return result.rows[0];
}

/**
 * Update proposal status
 */
export async function updateProposalStatus(id, status) {
  const result = await query(`
    UPDATE proposals
    SET status = $1, updated_at = CURRENT_TIMESTAMP
    WHERE id = $2
    RETURNING *
  `, [status, id]);

  return result.rows[0];
}

/**
 * Create a new deal
 */
export async function createDeal(data) {
  const {
    proposal_id,
    company_name,
    contact_email,
    deal_value,
    requires_approval
  } = data;

  const status = requires_approval ? 'pending_approval' : 'in_progress';

  const result = await query(`
    INSERT INTO deals (
      proposal_id, company_name, contact_email, deal_value,
      status, requires_approval, approval_requested_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *
  `, [
    proposal_id,
    company_name,
    contact_email,
    deal_value,
    status,
    requires_approval,
    requires_approval ? new Date() : null
  ]);

  return result.rows[0];
}

/**
 * Get deal by ID
 */
export async function getDeal(id) {
  const result = await query('SELECT * FROM deals WHERE id = $1', [id]);
  return result.rows[0];
}

/**
 * Update deal status
 */
export async function updateDealStatus(id, status, approved_by = null) {
  const result = await query(`
    UPDATE deals
    SET status = $1,
        approved_by = $2,
        approved_at = CASE WHEN $1 = 'approved' THEN CURRENT_TIMESTAMP ELSE approved_at END,
        closed_at = CASE WHEN $1 IN ('closed_won', 'closed_lost') THEN CURRENT_TIMESTAMP ELSE closed_at END,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $3
    RETURNING *
  `, [status, approved_by, id]);

  return result.rows[0];
}

/**
 * Get or create conversation for session
 */
export async function getOrCreateConversation(session_id, agent_name) {
  // Try to get existing conversation
  let result = await query(`
    SELECT * FROM conversations WHERE session_id = $1
  `, [session_id]);

  if (result.rows.length > 0) {
    return result.rows[0];
  }

  // Create new conversation
  result = await query(`
    INSERT INTO conversations (session_id, agent_name, messages)
    VALUES ($1, $2, '[]')
    RETURNING *
  `, [session_id, agent_name]);

  return result.rows[0];
}

/**
 * Append message to conversation
 */
export async function appendMessage(session_id, role, content) {
  const result = await query(`
    UPDATE conversations
    SET messages = messages || $1::jsonb,
        last_message_at = CURRENT_TIMESTAMP
    WHERE session_id = $2
    RETURNING *
  `, [JSON.stringify([{ role, content, timestamp: new Date().toISOString() }]), session_id]);

  return result.rows[0];
}

/**
 * Get conversation history
 */
export async function getConversation(session_id) {
  const result = await query(`
    SELECT * FROM conversations WHERE session_id = $1
  `, [session_id]);

  return result.rows[0];
}
