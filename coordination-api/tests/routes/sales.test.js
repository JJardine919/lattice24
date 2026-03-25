import assert from 'node:assert';
import { test } from 'node:test';
import request from 'supertest';
import app from '../../src/index.js';
import { query } from '../../src/db/index.js';

let createdProposalId;
let createdDealId;

test('POST /api/sales/chat returns agent response', async () => {
  const response = await request(app)
    .post('/api/sales/chat')
    .send({
      message: 'How much does SUSTAI cost?',
      sessionId: 'test-sales-001'
    })
    .expect(200);

  assert.ok(response.body.response, 'Has response text');
  assert.strictEqual(response.body.sessionId, 'test-sales-001');
  assert.ok(response.body.timestamp);

  console.log('✓ POST /api/sales/chat works');
});

test('POST /api/sales/proposal creates proposal', async () => {
  // First create an inquiry to reference
  const inquiryResult = await query(`
    INSERT INTO inquiries (session_id, company_name, contact_email, industry)
    VALUES ('test-session-' || random()::text, 'Test Corp', 'test@corp.com', 'oil_gas')
    RETURNING id
  `);
  const inquiry_id = inquiryResult.rows[0].id;

  const proposalData = {
    inquiry_id,
    company_name: 'Test Corp',
    contact_email: 'test@corp.com',
    industry: 'oil_gas',
    proposal_text: 'Custom proposal...',
    roi_projection: { roi_year1: 'Infinite' },
    pricing: { year1_cost: 0 }
  };

  const response = await request(app)
    .post('/api/sales/proposal')
    .send(proposalData)
    .expect(200);

  assert.ok(response.body.id);
  assert.strictEqual(response.body.company_name, 'Test Corp');
  createdProposalId = response.body.id;

  console.log('✓ POST /api/sales/proposal works');
});

test('GET /api/sales/proposal/:id returns proposal', async () => {
  // Use the proposal created in the previous test
  if (!createdProposalId) {
    assert.fail('No proposal was created in previous test');
  }

  const response = await request(app)
    .get(`/api/sales/proposal/${createdProposalId}`)
    .expect(200);

  assert.ok(response.body.id);
  assert.ok(response.body.company_name);

  console.log('✓ GET /api/sales/proposal/:id works');
});

test('POST /api/sales/deal creates deal', async () => {
  // Use the proposal created earlier
  if (!createdProposalId) {
    assert.fail('No proposal was created in previous test');
  }

  const dealData = {
    proposal_id: createdProposalId,
    company_name: 'Test Corp',
    contact_email: 'test@corp.com',
    deal_value: 24000.00,
    requires_approval: false
  };

  const response = await request(app)
    .post('/api/sales/deal')
    .send(dealData)
    .expect(200);

  assert.ok(response.body.id);
  assert.strictEqual(response.body.status, 'in_progress');
  createdDealId = response.body.id;

  console.log('✓ POST /api/sales/deal works');
});

test('GET /api/sales/deal/:id returns deal', async () => {
  const response = await request(app)
    .get(`/api/sales/deal/${createdDealId}`)
    .expect(200);

  assert.ok(response.body.id);
  assert.ok(response.body.company_name);

  console.log('✓ GET /api/sales/deal/:id works');
});

test('GET /api/sales/conversation/:sessionId returns conversation', async () => {
  const response = await request(app)
    .get('/api/sales/conversation/test-sales-001')
    .expect(200);

  assert.ok(response.body.session_id);
  assert.ok(response.body.messages);

  console.log('✓ GET /api/sales/conversation/:sessionId works');
});

// Task 7: $50K Threshold Enforcement Tests
test('POST /api/sales/deal/close auto-closes deals ≤ $50K', async () => {
  // Create a proposal first
  const inquiryResult = await query(`
    INSERT INTO inquiries (session_id, company_name, contact_email, industry)
    VALUES ('test-session-' || random()::text, 'Small Deal Corp', 'small@corp.com', 'pharma')
    RETURNING id
  `);
  const inquiry_id = inquiryResult.rows[0].id;

  const proposalResult = await query(`
    INSERT INTO proposals (inquiry_id, company_name, contact_email, industry, proposal_text, roi_projection, pricing, status)
    VALUES ($1, 'Small Deal Corp', 'small@corp.com', 'pharma', 'Test proposal', '{}', '{}', 'accepted')
    RETURNING id
  `, [inquiry_id]);
  const proposal_id = proposalResult.rows[0].id;

  const dealData = {
    proposal_id,
    company_name: 'Small Deal Corp',
    contact_email: 'small@corp.com',
    deal_value: 45000.00 // Below threshold
  };

  const response = await request(app)
    .post('/api/sales/deal/close')
    .send(dealData)
    .expect(200);

  assert.ok(response.body.id);
  assert.strictEqual(response.body.status, 'closed_won', 'Should auto-close');
  assert.strictEqual(response.body.requires_approval, false, 'Should not require approval');
  assert.strictEqual(response.body.approval_requested_at, null, 'Should not have approval timestamp');
  assert.ok(response.body.closed_at, 'Should have closed_at timestamp');

  console.log('✓ POST /api/sales/deal/close auto-closes deals ≤ $50K');
});

test('POST /api/sales/deal/close escalates deals > $50K', async () => {
  // Create a proposal first
  const inquiryResult = await query(`
    INSERT INTO inquiries (session_id, company_name, contact_email, industry)
    VALUES ('test-session-' || random()::text, 'Large Deal Corp', 'large@corp.com', 'oil_gas')
    RETURNING id
  `);
  const inquiry_id = inquiryResult.rows[0].id;

  const proposalResult = await query(`
    INSERT INTO proposals (inquiry_id, company_name, contact_email, industry, proposal_text, roi_projection, pricing, status)
    VALUES ($1, 'Large Deal Corp', 'large@corp.com', 'oil_gas', 'Test proposal', '{}', '{}', 'accepted')
    RETURNING id
  `, [inquiry_id]);
  const proposal_id = proposalResult.rows[0].id;

  const dealData = {
    proposal_id,
    company_name: 'Large Deal Corp',
    contact_email: 'large@corp.com',
    deal_value: 150000.00 // Above threshold - REQUIRES HUMAN APPROVAL
  };

  const response = await request(app)
    .post('/api/sales/deal/close')
    .send(dealData)
    .expect(200);

  assert.ok(response.body.id);
  assert.strictEqual(response.body.status, 'pending_approval', 'Should require approval');
  assert.strictEqual(response.body.requires_approval, true, 'Should have approval flag');
  assert.ok(response.body.approval_requested_at, 'Should have approval timestamp');
  assert.strictEqual(response.body.closed_at, null, 'Should not be closed yet');

  console.log('✓ POST /api/sales/deal/close escalates deals > $50K');
});

test('POST /api/sales/deal/close exactly at $50K threshold auto-closes', async () => {
  // Create a proposal first
  const inquiryResult = await query(`
    INSERT INTO inquiries (session_id, company_name, contact_email, industry)
    VALUES ('test-session-' || random()::text, 'Threshold Corp', 'threshold@corp.com', 'finance')
    RETURNING id
  `);
  const inquiry_id = inquiryResult.rows[0].id;

  const proposalResult = await query(`
    INSERT INTO proposals (inquiry_id, company_name, contact_email, industry, proposal_text, roi_projection, pricing, status)
    VALUES ($1, 'Threshold Corp', 'threshold@corp.com', 'finance', 'Test proposal', '{}', '{}', 'accepted')
    RETURNING id
  `, [inquiry_id]);
  const proposal_id = proposalResult.rows[0].id;

  const dealData = {
    proposal_id,
    company_name: 'Threshold Corp',
    contact_email: 'threshold@corp.com',
    deal_value: 50000.00 // Exactly at threshold - should auto-close (≤ not <)
  };

  const response = await request(app)
    .post('/api/sales/deal/close')
    .send(dealData)
    .expect(200);

  assert.ok(response.body.id);
  assert.strictEqual(response.body.status, 'closed_won', 'Should auto-close at exactly $50K');
  assert.strictEqual(response.body.requires_approval, false, 'Should not require approval');

  console.log('✓ POST /api/sales/deal/close exactly at $50K threshold auto-closes');
});

test('GET /api/sales/deals/pending returns pending approval deals', async () => {
  const response = await request(app)
    .get('/api/sales/deals/pending')
    .expect(200);

  assert.ok(Array.isArray(response.body), 'Should return array');
  assert.ok(response.body.length > 0, 'Should have at least one pending deal');

  // Verify all returned deals are pending approval
  response.body.forEach(deal => {
    assert.strictEqual(deal.status, 'pending_approval');
    assert.ok(deal.approval_requested_at);
  });

  console.log('✓ GET /api/sales/deals/pending returns pending approval deals');
});

test('POST /api/sales/deal/:id/approve approves pending deal', async () => {
  // First, find a pending deal from the previous test
  const pendingDealsResponse = await request(app)
    .get('/api/sales/deals/pending')
    .expect(200);

  const pendingDeal = pendingDealsResponse.body[0];
  assert.ok(pendingDeal, 'Should have a pending deal');

  const response = await request(app)
    .post(`/api/sales/deal/${pendingDeal.id}/approve`)
    .send({ approved_by: 'jim@voodoo.io' })
    .expect(200);

  assert.ok(response.body.id);
  assert.strictEqual(response.body.status, 'closed_won', 'Should be closed after approval');
  assert.strictEqual(response.body.approved_by, 'jim@voodoo.io');
  assert.ok(response.body.approved_at, 'Should have approval timestamp');
  assert.ok(response.body.closed_at, 'Should have closed timestamp');

  console.log('✓ POST /api/sales/deal/:id/approve approves pending deal');
});

test('POST /api/sales/deal/:id/approve rejects non-approval deals', async () => {
  // Try to approve a deal that doesn't require approval
  const response = await request(app)
    .post(`/api/sales/deal/${createdDealId}/approve`)
    .send({ approved_by: 'jim@voodoo.io' })
    .expect(400);

  assert.ok(response.body.error, 'Should return error');
  assert.ok(response.body.error.includes('does not require approval'), 'Should indicate deal does not require approval');

  console.log('✓ POST /api/sales/deal/:id/approve rejects non-approval deals');
});

test('Full approval workflow: create > escalate > approve > close', async () => {
  // 1. Create inquiry and proposal
  const inquiryResult = await query(`
    INSERT INTO inquiries (session_id, company_name, contact_email, industry)
    VALUES ('test-workflow-' || random()::text, 'Workflow Corp', 'workflow@corp.com', 'oil_gas')
    RETURNING id
  `);
  const inquiry_id = inquiryResult.rows[0].id;

  const proposalResult = await query(`
    INSERT INTO proposals (inquiry_id, company_name, contact_email, industry, proposal_text, roi_projection, pricing, status)
    VALUES ($1, 'Workflow Corp', 'workflow@corp.com', 'oil_gas', 'Enterprise proposal', '{}', '{}', 'accepted')
    RETURNING id
  `, [inquiry_id]);
  const proposal_id = proposalResult.rows[0].id;

  // 2. Attempt to close deal > $50K (should escalate)
  const closeResponse = await request(app)
    .post('/api/sales/deal/close')
    .send({
      proposal_id,
      company_name: 'Workflow Corp',
      contact_email: 'workflow@corp.com',
      deal_value: 250000.00 // Large deal
    })
    .expect(200);

  assert.strictEqual(closeResponse.body.status, 'pending_approval');
  const dealId = closeResponse.body.id;

  // 3. Verify it appears in pending deals
  const pendingResponse = await request(app)
    .get('/api/sales/deals/pending')
    .expect(200);

  const foundDeal = pendingResponse.body.find(d => d.id === dealId);
  assert.ok(foundDeal, 'Deal should appear in pending list');

  // 4. Jim approves the deal
  const approveResponse = await request(app)
    .post(`/api/sales/deal/${dealId}/approve`)
    .send({ approved_by: 'jim@voodoo.io' })
    .expect(200);

  assert.strictEqual(approveResponse.body.status, 'closed_won');
  assert.ok(approveResponse.body.closed_at);

  // 5. Verify it no longer appears in pending deals
  const finalPendingResponse = await request(app)
    .get('/api/sales/deals/pending')
    .expect(200);

  const stillPending = finalPendingResponse.body.find(d => d.id === dealId);
  assert.strictEqual(stillPending, undefined, 'Approved deal should not appear in pending list');

  console.log('✓ Full approval workflow: create > escalate > approve > close');
});

test('$49,999 deal auto-closes (one cent below threshold)', async () => {
  // Create a proposal first
  const inquiryResult = await query(`
    INSERT INTO inquiries (session_id, company_name, contact_email, industry)
    VALUES ('test-session-' || random()::text, 'Boundary Test Corp', 'test@boundary.com', 'finance')
    RETURNING id
  `);
  const inquiry_id = inquiryResult.rows[0].id;

  const proposalResult = await query(`
    INSERT INTO proposals (inquiry_id, company_name, contact_email, industry, proposal_text, roi_projection, pricing, status)
    VALUES ($1, 'Boundary Test Corp', 'test@boundary.com', 'finance', 'Test proposal', '{}', '{}', 'accepted')
    RETURNING id
  `, [inquiry_id]);
  const proposal_id = proposalResult.rows[0].id;

  const response = await request(app)
    .post('/api/sales/deal/close')
    .send({
      proposal_id: proposal_id,
      company_name: 'Boundary Test Corp',
      contact_email: 'test@boundary.com',
      deal_value: 49999.99
    })
    .expect(200);

  assert.strictEqual(response.body.status, 'closed_won');
  assert.strictEqual(response.body.requires_approval, false);

  console.log('✓ $49,999 deal auto-closes correctly');
});

test('$50,001 deal escalates (one cent above threshold)', async () => {
  // Create a proposal first
  const inquiryResult = await query(`
    INSERT INTO inquiries (session_id, company_name, contact_email, industry)
    VALUES ('test-session-' || random()::text, 'Escalation Test Corp', 'test@escalate.com', 'oil_gas')
    RETURNING id
  `);
  const inquiry_id = inquiryResult.rows[0].id;

  const proposalResult = await query(`
    INSERT INTO proposals (inquiry_id, company_name, contact_email, industry, proposal_text, roi_projection, pricing, status)
    VALUES ($1, 'Escalation Test Corp', 'test@escalate.com', 'oil_gas', 'Test proposal', '{}', '{}', 'accepted')
    RETURNING id
  `, [inquiry_id]);
  const proposal_id = proposalResult.rows[0].id;

  const response = await request(app)
    .post('/api/sales/deal/close')
    .send({
      proposal_id: proposal_id,
      company_name: 'Escalation Test Corp',
      contact_email: 'test@escalate.com',
      deal_value: 50000.01
    })
    .expect(200);

  assert.strictEqual(response.body.status, 'pending_approval');
  assert.strictEqual(response.body.requires_approval, true);

  console.log('✓ $50,001 deal escalates correctly');
});
