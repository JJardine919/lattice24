import assert from 'node:assert';
import { test } from 'node:test';
import { query } from '../../src/db/index.js';

test('Proposals table exists with correct schema', async () => {
  const result = await query(`
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_name = 'proposals'
    ORDER BY ordinal_position
  `);

  const columns = result.rows.map(r => ({
    name: r.column_name,
    type: r.data_type,
    nullable: r.is_nullable
  }));

  assert.ok(columns.find(c => c.name === 'id' && c.type === 'integer'), 'Has id column');
  assert.ok(columns.find(c => c.name === 'inquiry_id'), 'Has inquiry_id column');
  assert.ok(columns.find(c => c.name === 'company_name'), 'Has company_name column');
  assert.ok(columns.find(c => c.name === 'proposal_text'), 'Has proposal_text column');
  assert.ok(columns.find(c => c.name === 'roi_projection'), 'Has roi_projection JSONB column');
  assert.ok(columns.find(c => c.name === 'pricing'), 'Has pricing JSONB column');
  assert.ok(columns.find(c => c.name === 'status'), 'Has status column');

  console.log('✓ Proposals table schema correct');
});

test('Deals table exists with correct schema', async () => {
  const result = await query(`
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_name = 'deals'
    ORDER BY ordinal_position
  `);

  const columns = result.rows.map(r => ({
    name: r.column_name,
    type: r.data_type,
    nullable: r.is_nullable
  }));

  assert.ok(columns.find(c => c.name === 'id' && c.type === 'integer'), 'Has id column');
  assert.ok(columns.find(c => c.name === 'proposal_id'), 'Has proposal_id column');
  assert.ok(columns.find(c => c.name === 'company_name'), 'Has company_name column');
  assert.ok(columns.find(c => c.name === 'contact_email'), 'Has contact_email column');
  assert.ok(columns.find(c => c.name === 'deal_value'), 'Has deal_value column');
  assert.ok(columns.find(c => c.name === 'status'), 'Has status column');
  assert.ok(columns.find(c => c.name === 'requires_approval'), 'Has requires_approval column');

  console.log('✓ Deals table schema correct');
});

test('Conversations table exists with correct schema', async () => {
  const result = await query(`
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_name = 'conversations'
    ORDER BY ordinal_position
  `);

  const columns = result.rows.map(r => ({
    name: r.column_name,
    type: r.data_type,
    nullable: r.is_nullable
  }));

  assert.ok(columns.find(c => c.name === 'id' && c.type === 'integer'), 'Has id column');
  assert.ok(columns.find(c => c.name === 'session_id'), 'Has session_id column');
  assert.ok(columns.find(c => c.name === 'agent_name'), 'Has agent_name column');
  assert.ok(columns.find(c => c.name === 'messages'), 'Has messages JSONB column');
  assert.ok(columns.find(c => c.name === 'last_message_at'), 'Has last_message_at column');

  console.log('✓ Conversations table schema correct');
});

test('Inquiries table has sales workflow columns', async () => {
  const result = await query(`
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_name = 'inquiries'
    ORDER BY ordinal_position
  `);

  const columns = result.rows.map(r => ({
    name: r.column_name,
    type: r.data_type,
    nullable: r.is_nullable
  }));

  assert.ok(columns.find(c => c.name === 'assigned_to_sales_at'), 'Has assigned_to_sales_at column');
  assert.ok(columns.find(c => c.name === 'sales_agent_response'), 'Has sales_agent_response column');
  assert.ok(columns.find(c => c.name === 'proposal_generated'), 'Has proposal_generated column');
  assert.ok(columns.find(c => c.name === 'converted_to_deal'), 'Has converted_to_deal column');
  assert.ok(columns.find(c => c.name === 'deal_id'), 'Has deal_id column');

  console.log('✓ Inquiries table has all sales workflow columns');
});

test('createProposal inserts proposal and returns it', async () => {
  const { createProposal } = await import('../../src/db/queries/sales.js');

  // First create an inquiry to reference
  const inquiryResult = await query(`
    INSERT INTO inquiries (session_id, company_name, contact_email, industry)
    VALUES ('test-session-' || random()::text, 'Test Oil Corp', 'cto@testoil.com', 'oil_gas')
    RETURNING id
  `);
  const inquiry_id = inquiryResult.rows[0].id;

  const proposalData = {
    inquiry_id,
    company_name: 'Test Oil Corp',
    contact_email: 'cto@testoil.com',
    industry: 'oil_gas',
    proposal_text: 'Custom proposal for Test Oil Corp...',
    roi_projection: {
      labor_savings: 120000,
      carbon_reduction_value: 450000,
      total_year1_value: 570000,
      roi_year1: 'Infinite (Year 1 free)',
      roi_ongoing: 23.75
    },
    pricing: {
      year1_cost: 0,
      year2_cost: 24000,
      compute_hours_included: 500
    }
  };

  const result = await createProposal(proposalData);

  assert.ok(result.id, 'Returns proposal with ID');
  assert.strictEqual(result.company_name, 'Test Oil Corp');
  assert.strictEqual(result.status, 'draft');
  assert.ok(result.created_at);

  console.log('✓ createProposal works');
});

test('createDeal with approval requirement works', async () => {
  const { createDeal } = await import('../../src/db/queries/sales.js');

  // First create an inquiry and proposal to reference
  const inquiryResult = await query(`
    INSERT INTO inquiries (session_id, company_name, contact_email, industry)
    VALUES ('test-session-' || random()::text, 'Big Pharma Inc', 'vp@bigpharma.com', 'pharma')
    RETURNING id
  `);
  const inquiry_id = inquiryResult.rows[0].id;

  const proposalResult = await query(`
    INSERT INTO proposals (inquiry_id, company_name, contact_email, industry, proposal_text, roi_projection, pricing)
    VALUES ($1, 'Big Pharma Inc', 'vp@bigpharma.com', 'pharma', 'Proposal text', '{}', '{}')
    RETURNING id
  `, [inquiry_id]);
  const proposal_id = proposalResult.rows[0].id;

  const dealData = {
    proposal_id,
    company_name: 'Big Pharma Inc',
    contact_email: 'vp@bigpharma.com',
    deal_value: 75000.00,
    requires_approval: true
  };

  const result = await createDeal(dealData);

  assert.strictEqual(result.status, 'pending_approval');
  assert.strictEqual(result.requires_approval, true);
  assert.ok(result.approval_requested_at);

  console.log('✓ createDeal with approval works');
});

test('getOrCreateConversation creates new conversation', async () => {
  const { getOrCreateConversation } = await import('../../src/db/queries/sales.js');

  const sessionId = 'test-session-' + Date.now();
  const conv = await getOrCreateConversation(sessionId, 'sales');

  assert.strictEqual(conv.session_id, sessionId);
  assert.strictEqual(conv.agent_name, 'sales');
  // Messages comes back as an object from PostgreSQL, not a string
  const messages = Array.isArray(conv.messages) ? conv.messages : JSON.parse(conv.messages);
  assert.ok(Array.isArray(messages));

  console.log('✓ getOrCreateConversation works');
});

test('appendMessage adds message to conversation', async () => {
  const { getOrCreateConversation, appendMessage } = await import('../../src/db/queries/sales.js');

  const sessionId = 'test-session-' + Date.now() + '-msg';
  await getOrCreateConversation(sessionId, 'sales');
  const result = await appendMessage(sessionId, 'user', 'How much does it cost?');

  // Messages comes back as an object from PostgreSQL, not a string
  const messages = Array.isArray(result.messages) ? result.messages : JSON.parse(result.messages);
  assert.strictEqual(messages.length, 1);
  assert.strictEqual(messages[0].role, 'user');
  assert.strictEqual(messages[0].content, 'How much does it cost?');

  console.log('✓ appendMessage works');
});
