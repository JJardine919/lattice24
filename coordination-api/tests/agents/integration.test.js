import assert from 'node:assert';
import { test } from 'node:test';
import { mockInvokeAgent, mockIsAgentAvailable } from '../../src/agents/mock.js';

test('Mock agent invocation returns expected structure', async () => {
  const result = await mockInvokeAgent('showcase', 'Hello', 'test-session-1');

  // Verify structure
  assert.ok(result.response, 'Should have response');
  assert.strictEqual(result.sessionId, 'test-session-1', 'Should return same sessionId');
  assert.ok(result.timestamp, 'Should have timestamp');
  assert.strictEqual(result.retries, 0, 'Should have zero retries');
  assert.strictEqual(result.mock, true, 'Should be flagged as mock');

  // Verify types
  assert.strictEqual(typeof result.response, 'string');
  assert.strictEqual(typeof result.timestamp, 'string');

  // Verify response contains expected content
  assert.ok(result.response.includes('Lattice24'), 'Response should mention Lattice24');
  assert.ok(result.response.includes('Showcase'), 'Response should identify as Showcase agent');

  console.log('✓ Mock agent invocation works correctly');
});

test('Mock agent returns different responses for different agents', async () => {
  const showcaseResult = await mockInvokeAgent('showcase', 'test', 'session-1');
  const salesResult = await mockInvokeAgent('sales', 'test', 'session-2');

  assert.notStrictEqual(showcaseResult.response, salesResult.response, 'Different agents should have different responses');
  assert.ok(showcaseResult.response.includes('Showcase'), 'Showcase agent response');
  assert.ok(salesResult.response.includes('Sales'), 'Sales agent response');

  console.log('✓ Different agents return different responses');
});

test('Mock agent availability check works', async () => {
  const showcaseAvailable = await mockIsAgentAvailable('showcase');
  const unknownAvailable = await mockIsAgentAvailable('unknown-agent');

  assert.strictEqual(showcaseAvailable, true, 'Showcase should be available');
  assert.strictEqual(unknownAvailable, false, 'Unknown agent should not be available');

  console.log('✓ Agent availability check works');
});

test('Mock agent simulates realistic delay', async () => {
  const start = Date.now();
  await mockInvokeAgent('showcase', 'test', 'session-delay');
  const duration = Date.now() - start;

  assert.ok(duration >= 200, 'Should have at least 200ms delay');
  assert.ok(duration < 1000, 'Should complete within 1 second');

  console.log(`✓ Realistic delay simulated (${duration}ms)`);
});
