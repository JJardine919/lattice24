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
    roi_projection,
    pricing
  ]);

  return result.rows[0];
}

/**
 * Get proposal by ID
 */
export async function getProposal(id) {
  const result = await query('SELECT * FROM proposals WHERE id = $1', [id]);
  return result.rows[0] || null;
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
  return result.rows[0] || null;
}

/**
 * Update deal status
 */
export async function updateDealStatus(id, status, approved_by = null) {
  const result = await query(`
    UPDATE deals
    SET status = $1::VARCHAR,
        approved_by = $2::VARCHAR,
        approved_at = CASE WHEN $2::VARCHAR IS NOT NULL THEN CURRENT_TIMESTAMP ELSE approved_at END,
        closed_at = CASE WHEN $1::VARCHAR IN ('closed_won', 'closed_lost') THEN CURRENT_TIMESTAMP ELSE closed_at END,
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
  const result = await query(`
    INSERT INTO conversations (session_id, agent_name, messages)
    VALUES ($1, $2, '[]'::jsonb)
    ON CONFLICT (session_id) DO UPDATE
    SET session_id = EXCLUDED.session_id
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
    SET messages = messages || jsonb_build_array(
      jsonb_build_object(
        'role', $1::text,
        'content', $2::text,
        'timestamp', $3::text
      )
    ),
    last_message_at = CURRENT_TIMESTAMP
    WHERE session_id = $4::text
    RETURNING *
  `, [role, content, new Date().toISOString(), session_id]);

  return result.rows[0] || null;
}

/**
 * Get conversation history
 */
export async function getConversation(session_id) {
  const result = await query(`
    SELECT * FROM conversations WHERE session_id = $1
  `, [session_id]);

  return result.rows[0] || null;
}

/**
 * Get all deals pending approval
 * Returns deals with status = 'pending_approval' ordered by approval_requested_at DESC
 */
export async function getPendingApprovalDeals() {
  const result = await query(`
    SELECT * FROM deals
    WHERE status = 'pending_approval'
    ORDER BY approval_requested_at DESC
  `);

  return result.rows;
}
