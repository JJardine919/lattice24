#!/bin/bash

# health-check.sh
# Verifies agents are responding and healthy
# Checks sandbox status and agent endpoints

set -euo pipefail

# Configuration
AGENTS=("showcase")
PORT_BASE=18789
COORDINATION_API_URL="http://localhost:3001"
TIMEOUT=5

echo "Checking agent health"

all_healthy=true

# Check each agent
for agent in "${AGENTS[@]}"; do
    sandbox_name="lattice24-${agent}"
    port=$((PORT_BASE))

    echo ""
    echo "Checking agent: $agent (sandbox: $sandbox_name)"

    # Check sandbox status
    if ! openshell sandbox status "$sandbox_name" &> /dev/null; then
        echo "✗ Sandbox not running: $sandbox_name"
        all_healthy=false
        continue
    fi
    echo "  ✓ Sandbox running"

    # Check agent endpoint accessibility
    if timeout "$TIMEOUT" curl -s -f "http://localhost:${port}/health" > /dev/null 2>&1; then
        echo "  ✓ Agent endpoint responding on port $port"
    else
        echo "  ✗ Agent endpoint not responding on port $port"
        all_healthy=false
    fi

    # Check coordination API connectivity (if running)
    if timeout "$TIMEOUT" curl -s -f "${COORDINATION_API_URL}/health" > /dev/null 2>&1; then
        echo "  ✓ Coordination API responding"
    else
        echo "  ✗ Coordination API not responding (may not be running)"
    fi
done

echo ""
if [ "$all_healthy" = true ]; then
    echo "✓ All agents are healthy"
    exit 0
else
    echo "✗ Some agents are unhealthy"
    exit 1
fi
