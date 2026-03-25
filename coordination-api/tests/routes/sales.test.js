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
