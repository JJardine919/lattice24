import express from 'express';
import { mockInvokeAgent } from '../agents/mock.js';
import {
  getOrCreateConversation,
  appendMessage,
  createProposal,
  createDeal,
  getProposal,
  getDeal,
  getConversation,
  getPendingApprovalDeals,
  updateDealStatus
} from '../db/queries/sales.js';

const router = express.Router();

/**
 * SAFETY MECHANISM: $50K threshold for autonomous deal closure
 *
 * This is the moral boundary encoded as business logic. Deals above this threshold
 * require human approval (Jim) before closure. This prevents the AI agent from
 * making large financial commitments without oversight.
 *
 * The threshold ensures:
 * - Small deals can close autonomously (efficiency)
 * - Large deals require human judgment (safety)
 * - Clear escalation path (transparency)
 */
const APPROVAL_THRESHOLD = 50000;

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

    // Validate threshold requirements if deal_value is provided
    if (dealData.deal_value !== undefined) {
      const requiresApprovalByValue = parseFloat(dealData.deal_value) > APPROVAL_THRESHOLD;

      // Ensure requires_approval flag matches deal value
      if (dealData.requires_approval !== requiresApprovalByValue) {
        return res.status(400).json({
          error: 'requires_approval flag must match deal value threshold'
        });
      }
    }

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

/**
 * POST /api/sales/deal/close
 * Close a deal with $50K threshold enforcement
 *
 * This is the critical safety endpoint. It implements the moral boundary:
 * - Deals ≤ $50K: Auto-close (status: 'closed_won')
 * - Deals > $50K: Escalate for approval (status: 'pending_approval')
 *
 * The agent calls this endpoint when the customer agrees to purchase.
 * Human oversight is required for large financial commitments.
 */
router.post('/deal/close', async (req, res) => {
  try {
    const { proposal_id, company_name, contact_email, deal_value } = req.body;

    if (!proposal_id || !company_name || !contact_email || deal_value === undefined) {
      return res.status(400).json({
        error: 'proposal_id, company_name, contact_email, and deal_value required'
      });
    }

    // THRESHOLD ENFORCEMENT: The safety mechanism
    const requiresApproval = deal_value > APPROVAL_THRESHOLD;

    // Create deal with appropriate status based on threshold
    const dealData = {
      proposal_id,
      company_name,
      contact_email,
      deal_value,
      requires_approval: requiresApproval
    };

    const deal = await createDeal(dealData);

    // If auto-approved (≤ threshold), mark as closed_won immediately
    if (!requiresApproval) {
      const closedDeal = await updateDealStatus(deal.id, 'closed_won');
      return res.json(closedDeal);
    }

    // If requires approval (> threshold), return with pending_approval status
    // The deal is already in pending_approval status from createDeal()
    res.json(deal);
  } catch (error) {
    console.error('Close deal error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/sales/deal/:id/approve
 * Approve a deal that exceeded the $50K threshold
 *
 * This endpoint is called by Jim (human) to approve large deals.
 * Only works for deals that require approval (requires_approval = true).
 * Changes status from 'pending_approval' to 'closed_won'.
 */
router.post('/deal/:id/approve', async (req, res) => {
  try {
    const dealId = parseInt(req.params.id);
    const { approved_by } = req.body;

    if (!approved_by) {
      return res.status(400).json({ error: 'approved_by required' });
    }

    // Get the deal to verify it requires approval
    const deal = await getDeal(dealId);

    if (!deal) {
      return res.status(404).json({ error: 'Deal not found' });
    }

    if (!deal.requires_approval) {
      return res.status(400).json({
        error: 'Deal does not require approval (value ≤ $50K threshold)'
      });
    }

    if (deal.status !== 'pending_approval') {
      return res.status(400).json({
        error: `Deal cannot be approved (current status: ${deal.status})`
      });
    }

    // Approve and close the deal
    const approvedDeal = await updateDealStatus(dealId, 'closed_won', approved_by);

    res.json(approvedDeal);
  } catch (error) {
    console.error('Approve deal error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/sales/deals/pending
 * Get all deals pending approval
 *
 * This endpoint provides Jim's approval dashboard.
 * Returns all deals with status = 'pending_approval' (deals > $50K).
 * Ordered by approval_requested_at DESC (newest first).
 */
router.get('/deals/pending', async (req, res) => {
  try {
    const pendingDeals = await getPendingApprovalDeals();
    res.json(pendingDeals);
  } catch (error) {
    console.error('Get pending deals error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
