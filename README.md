# Lattice24 Platform

Autonomous enterprise licensing platform for VOODOO AI's 24D octonion framework.

## Architecture

- **6 NemoClaw Agents**: Showcase, Sales, Deployment, Carbon, Support, Analytics
- **Coordination API**: Node.js/Express orchestrating agents via SSH
- **Showcase Site**: Next.js 14 public website
- **Infrastructure**: PostgreSQL (data), Redis (queues), Docker

## Quick Start

### Prerequisites

- NemoClaw installed (`curl -fsSL https://www.nvidia.com/nemoclaw.sh | bash`)
- Node.js 20+
- Docker & Docker Compose
- NVIDIA GPU (for VOODOO demos)

### Setup

1. Start infrastructure:
   ```bash
   docker-compose up -d
   ```

2. Create NemoClaw agents:
   ```bash
   npm run setup:agents
   ```

3. Deploy agent workspaces:
   ```bash
   npm run deploy:workspaces
   ```

4. Start development servers:
   ```bash
   npm run dev
   ```

## Agent Architecture

Each agent runs in isolated NemoClaw sandbox:

- **Showcase** (port 18789): Maintains demo site content
- **Sales** (port 18790): Handles enterprise inquiries
- **Deployment** (port 18791): Plans client deployments
- **Carbon** (port 18792): Calculates carbon reduction
- **Support** (port 18793): Handles support tickets
- **Analytics** (port 18794): Tracks platform metrics

Coordination API routes requests via SSH to appropriate agent.

## License

GNU Affero General Public License v3.0 only (AGPL-3.0-only). See [LICENSE](LICENSE).
