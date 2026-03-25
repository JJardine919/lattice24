import express from 'express';
import { mockInvokeAgent } from '../agents/mock.js';
import {
  getOrCreateConversation,
  appendMessage,
  createProposal,
  createDeal,
  getProposal,
  getDeal,
  getConversation
} from '../db/queries/sales.js';

const router = express.Router();

/**
 * POST /api/sales/chat
 * Send message to Sales Agent
 */
router.post('/chat', async (req, res) => {
  try {
    const { message, sessionId } = req.body;

    if (!message || !sessionId) {
      return res.status(400).json({ error: 'message and sessionId required' });
    }

    // Get or create conversation
    await getOrCreateConversation(sessionId, 'sales');

    // Append user message
    await appendMessage(sessionId, 'user', message);

    // Invoke Sales Agent (mock for now, replace with real agent after API credits)
    const result = await mockInvokeAgent('sales', message, sessionId);

    // Append agent response
    await appendMessage(sessionId, 'assistant', result.response);

    res.json(result);
  } catch (error) {
    console.error('Sales chat error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/sales/proposal
 * Create a proposal
 */
router.post('/proposal', async (req, res) => {
  try {
    const proposalData = req.body;
    const proposal = await createProposal(proposalData);
    res.json(proposal);
  } catch (error) {
    console.error('Create proposal error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/sales/proposal/:id
 * Get proposal by ID
 */
router.get('/proposal/:id', async (req, res) => {
  try {
    const proposal = await getProposal(parseInt(req.params.id));
    if (!proposal) {
      return res.status(404).json({ error: 'Proposal not found' });
    }
    res.json(proposal);
  } catch (error) {
    console.error('Get proposal error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/sales/deal
 * Create a deal
 */
router.post('/deal', async (req, res) => {
  try {
    const dealData = req.body;
    const deal = await createDeal(dealData);
    res.json(deal);
  } catch (error) {
    console.error('Create deal error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/sales/deal/:id
 * Get deal by ID
 */
router.get('/deal/:id', async (req, res) => {
  try {
    const deal = await getDeal(parseInt(req.params.id));
    if (!deal) {
      return res.status(404).json({ error: 'Deal not found' });
    }
    res.json(deal);
  } catch (error) {
    console.error('Get deal error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/sales/conversation/:sessionId
 * Get conversation history
 */
router.get('/conversation/:sessionId', async (req, res) => {
  try {
    const conversation = await getConversation(req.params.sessionId);

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    res.json(conversation);
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
