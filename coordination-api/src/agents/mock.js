/**
 * Mock agent responses for development/testing
 * Replace with real invokeAgent() once API credits are available
 */

const MOCK_RESPONSES = {
  showcase: `Hello! I'm the Showcase agent for Lattice24.

Based on my workspace context, Lattice24 is a platform that demonstrates AI-powered solutions across multiple industries:

**Key Demos:**
- Oil & Gas: 8.83x improvement in fossil discrimination (DOI 19029956)
- Pharma: Advanced molecular analysis and drug discovery
- Medical: Clinical decision support and diagnostics
- Carbon: 88% reduction in carbon footprint optimization (DOI 18763166)
- Speech: Real-time speech analysis and transcription

**My Role:**
I maintain and present these demonstrations to enterprise decision-makers, technical evaluators, and the curious public. I can route inquiries to specialized agents:
- Sales Agent: For pricing and procurement
- Support Agent: For technical assistance
- Analytics Agent: For usage metrics
- Deployment Agent: For implementation planning

**Industry Focus:**
Oil & Gas, Pharma, Medical, Finance, Quantum Computing

How can I help you explore our platform?`,

  sales: `Hello! I'm the Sales agent. I can help with pricing, licensing, and procurement for Lattice24 solutions.`,

  support: `Hi! I'm the Support agent. I'm here to help with technical issues, documentation, and troubleshooting.`,

  deployment: `Hello! I'm the Deployment agent. I can assist with implementation planning, architecture, and rollout strategies.`,

  carbon: `Hi! I'm the Carbon agent, specializing in carbon footprint analysis and sustainability optimization.`,

  analytics: `Hello! I'm the Analytics agent. I track usage metrics, engagement patterns, and demo performance.`
};

/**
 * Mock agent invocation - returns realistic agent response
 * @param {string} agentId - Agent ID (e.g., 'showcase')
 * @param {string} message - Message to send
 * @param {string} sessionId - Session ID
 * @returns {Promise<{response: string, sessionId: string, timestamp: string, retries: number}>}
 */
export async function mockInvokeAgent(agentId, message, sessionId) {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 200 + Math.random() * 300));

  const response = MOCK_RESPONSES[agentId] || `Mock response from ${agentId} agent for: "${message}"`;

  return {
    response,
    sessionId,
    timestamp: new Date().toISOString(),
    retries: 0,
    mock: true // Flag to indicate this is a mock response
  };
}

/**
 * Mock agent availability check
 * @param {string} agentId - Agent ID
 * @returns {Promise<boolean>}
 */
export async function mockIsAgentAvailable(agentId) {
  // All configured agents are "available" in mock mode
  const availableAgents = ['showcase', 'sales', 'support', 'deployment', 'carbon', 'analytics'];
  return availableAgents.includes(agentId);
}
