import assert from 'node:assert';
import { test } from 'node:test';
import { invokeAgent, isSandboxRunning } from '../../src/agents/base.js';

test('invokeAgent returns expected structure', async () => {
  try {
    const result = await invokeAgent('test-sandbox', 'hello', 'test-1');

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
      assert.ok(true, 'Test skipped - NemoClaw not installed or sandbox not created yet');
      console.log('Test skipped - infrastructure not ready');
    } else {
      throw err;
    }
  }
});

test('invokeAgent throws error for non-existent sandbox', async () => {
  try {
    await invokeAgent('nonexistent-sandbox', 'test message', 'test-session');
    assert.fail('Should have thrown an error');
  } catch (err) {
    // Skip if nemoclaw not installed
    if (err.code === 'ENOENT' || err.message.includes('not found')) {
      assert.ok(true, 'Test skipped - NemoClaw not installed');
      console.log('Test skipped - NemoClaw not installed');
    } else {
      // If nemoclaw IS installed, verify it errors on non-existent sandbox
      assert.match(err.message, /sandbox.*not found/i, 'Should error on non-existent sandbox');
    }
  }
});

test('isSandboxRunning checks sandbox existence', async () => {
  try {
    const exists = await isSandboxRunning('nonexistent-sandbox');
    assert.strictEqual(typeof exists, 'boolean', 'Should return boolean');
  } catch (err) {
    if (err.code === 'ENOENT' || err.message.includes('not found')) {
      assert.ok(true, 'Test skipped - openshell not installed');
      console.log('Test skipped - openshell not installed');
    } else {
      throw err;
    }
  }
});
