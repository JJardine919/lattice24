/**
 * NemoClaw agent connection configuration
 * Based on Telegram bridge SSH invocation pattern
 */

export const AGENTS = {
  showcase: {
    name: process.env.SHOWCASE_AGENT || 'lattice24-showcase',
    port: 18789,
    description: 'Maintains showcase site demos and content'
  },
  sales: {
    name: process.env.SALES_AGENT || 'lattice24-sales',
    port: 18790,
    description: 'Handles enterprise inquiries and proposals'
  },
  deployment: {
    name: process.env.DEPLOYMENT_AGENT || 'lattice24-deployment',
    port: 18791,
    description: 'Plans and validates client deployments'
  },
  carbon: {
    name: process.env.CARBON_AGENT || 'lattice24-carbon',
    port: 18792,
    description: 'Calculates carbon reduction and credit estimates'
  },
  support: {
    name: process.env.SUPPORT_AGENT || 'lattice24-support',
    port: 18793,
    description: 'Handles support tickets and troubleshooting'
  },
  analytics: {
    name: process.env.ANALYTICS_AGENT || 'lattice24-analytics',
    port: 18794,
    description: 'Tracks metrics and generates reports'
  }
};

export function getAgentConfig(agentType) {
  const config = AGENTS[agentType];
  if (!config) {
    throw new Error(`Unknown agent type: ${agentType}`);
  }
  return config;
}
