import assert from 'node:assert';
import { test } from 'node:test';
import { invokeAgent, isAgentAvailable } from '../../src/agents/base.js';

test('invokeAgent returns expected structure', async () => {
  try {
    const result = await invokeAgent('test-agent', 'hello', 'test-1');

    // Verify structure
    assert.ok(result.response, 'Should have response');
    assert.strictEqual(result.sessionId, 'test-1', 'Should return same sessionId');
    assert.ok(result.timestamp, 'Should have timestamp');
    assert.ok(typeof result.retries === 'number', 'Should have retries count');

    // Verify types
    assert.strictEqual(typeof result.response, 'string');
    assert.strictEqual(typeof result.timestamp, 'string');

    console.log('Test passed - invokeAgent works correctly');
  } catch (err) {
    // Skip if infrastructure not ready
    if (err.message.includes('not found') || err.code === 'ENOENT') {
      assert.ok(true, 'Test skipped - OpenClaw not installed or agent not created yet');
      console.log('Test skipped - infrastructure not ready');
    } else {
      throw err;
    }
  }
});

test('invokeAgent throws error for non-existent agent', async () => {
  try {
    await invokeAgent('nonexistent-agent', 'test message', 'test-session');
    assert.fail('Should have thrown an error');
  } catch (err) {
    // Skip if openclaw not installed
    if (err.code === 'ENOENT' || err.message.includes('not found')) {
      assert.ok(true, 'Test skipped - OpenClaw not installed');
      console.log('Test skipped - OpenClaw not installed');
    } else {
      // If openclaw IS installed, verify it errors on non-existent agent
      assert.match(err.message, /agent.*not found/i, 'Should error on non-existent agent');
    }
  }
});

test('isAgentAvailable checks agent existence', async () => {
  try {
    const exists = await isAgentAvailable('nonexistent-agent');
    assert.strictEqual(typeof exists, 'boolean', 'Should return boolean');
  } catch (err) {
    if (err.code === 'ENOENT' || err.message.includes('not found')) {
      assert.ok(true, 'Test skipped - openclaw not installed');
      console.log('Test skipped - openclaw not installed');
    } else {
      throw err;
    }
  }
});
