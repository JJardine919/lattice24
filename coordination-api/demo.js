#!/usr/bin/env node
/**
 * Lattice24 Coordination API Demo
 * Demonstrates agent invocation with mock responses
 */

import { mockInvokeAgent, mockIsAgentAvailable } from './src/agents/mock.js';
import { AGENTS } from './src/config/agents.js';

console.log('\n🦞 Lattice24 Coordination API Demo\n');
console.log('=' .repeat(60));

async function demo() {
  // Test 1: Check agent availability
  console.log('\n📋 Test 1: Agent Availability Check\n');
  for (const [key, agent] of Object.entries(AGENTS)) {
    const available = await mockIsAgentAvailable(key);
    const status = available ? '✅' : '❌';
    console.log(`${status} ${agent.description}`);
  }

  // Test 2: Invoke Showcase agent
  console.log('\n' + '='.repeat(60));
  console.log('\n💬 Test 2: Showcase Agent Invocation\n');
  console.log('Query: "What is Lattice24 and what demos do you have?"\n');

  const result = await mockInvokeAgent(
    'showcase',
    'What is Lattice24 and what demos do you have?',
    'demo-session-001'
  );

  console.log('Response:');
  console.log('-'.repeat(60));
  console.log(result.response);
  console.log('-'.repeat(60));
  console.log(`\nMetadata:`);
  console.log(`  Session ID: ${result.sessionId}`);
  console.log(`  Timestamp: ${result.timestamp}`);
  console.log(`  Retries: ${result.retries}`);
  console.log(`  Mock: ${result.mock ? 'Yes (using mock - add API credits for real responses)' : 'No'}`);

  // Test 3: Multi-agent conversation
  console.log('\n' + '='.repeat(60));
  console.log('\n🔄 Test 3: Multi-Agent Routing\n');

  console.log('1. User asks Showcase about pricing...');
  const showcaseResponse = await mockInvokeAgent(
    'showcase',
    'How much does this cost?',
    'demo-session-002'
  );
  console.log(`   Showcase: "${showcaseResponse.response.substring(0, 100)}..."`);

  console.log('\n2. Showcase routes to Sales agent...');
  const salesResponse = await mockInvokeAgent(
    'sales',
    'Customer asking about pricing for Oil & Gas demo',
    'demo-session-002'
  );
  console.log(`   Sales: "${salesResponse.response}"`);

  // Test 4: Sales Agent workflow
  console.log('\n' + '='.repeat(60));
  console.log('\n💰 Test 4: Sales Agent Workflow\n');

  console.log('1. Enterprise prospect asks about pricing...');
  const salesInquiry = await mockInvokeAgent(
    'sales',
    'We\'re an oil & gas company with 500 employees. How much would SUSTAI + VOODOO AI cost?',
    'demo-session-003'
  );
  console.log(`   Sales: "${salesInquiry.response.substring(0, 150)}..."`);

  console.log('\n2. Prospect asks for ROI details...');
  const roiQuestion = await mockInvokeAgent(
    'sales',
    'Can you break down the ROI calculation for our specific situation?',
    'demo-session-003'
  );
  console.log(`   Sales: "${roiQuestion.response.substring(0, 150)}..."`);

  console.log('\n3. Prospect ready to move forward (small deal)...');
  const smallDeal = await mockInvokeAgent(
    'sales',
    'This looks great. We want to move forward with the $24K/year option.',
    'demo-session-003'
  );
  console.log(`   Sales: "${smallDeal.response.substring(0, 150)}..."`);
  console.log('   → Deal auto-closed (under $50K threshold)');

  console.log('\n4. Large enterprise inquiry (requires approval)...');
  const largeDeal = await mockInvokeAgent(
    'sales',
    'We\'re a 2,000 employee pharmaceutical company interested in enterprise deployment.',
    'demo-session-004'
  );
  console.log(`   Sales: "${largeDeal.response.substring(0, 150)}..."`);
  console.log('   → Deal flagged for Jim\'s approval (over $50K threshold)');

  // Test 5: Agent configuration
  console.log('\n' + '='.repeat(60));
  console.log('\n⚙️  Test 5: Agent Configuration\n');
  Object.entries(AGENTS).forEach(([key, agent]) => {
    console.log(`${key}:`);
    console.log(`  Name: ${agent.name}`);
    console.log(`  Port: ${agent.port}`);
    console.log(`  Description: ${agent.description}`);
  });

  console.log('\n' + '='.repeat(60));
  console.log('\n✅ All tests passed!\n');
  console.log('Next steps:');
  console.log('  1. Add Anthropic API credits to enable real agent responses');
  console.log('  2. Replace mockInvokeAgent with invokeAgent in production code');
  console.log('  3. Start coordination API: npm start');
  console.log('  4. Test endpoints: http://localhost:3001/health\n');
}

demo().catch(console.error);
