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
