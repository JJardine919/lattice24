#!/bin/bash

# setup-agents.sh
# Creates NemoClaw sandboxes with policy enforcement
# Phase 1a: Create only the showcase agent

set -euo pipefail

# Configuration
AGENTS=("showcase")
POLICY_DIR="agent-policies"
BASE_IMAGE="ghcr.io/nvidia/openshell-community/sandboxes/openclaw:latest"
PORT_BASE=18789

# Validate policy files exist
for agent in "${AGENTS[@]}"; do
    policy_file="${POLICY_DIR}/${agent}-policy.yaml"
    if [ ! -f "$policy_file" ]; then
        echo "ERROR: Policy file not found: $policy_file"
        exit 1
    fi
done

echo "Setting up NemoClaw sandboxes for agents: ${AGENTS[*]}"

# Create each sandbox
for agent in "${AGENTS[@]}"; do
    sandbox_name="lattice24-${agent}"
    policy_file="${POLICY_DIR}/${agent}-policy.yaml"
    port=$((PORT_BASE))

    echo "Creating sandbox: $sandbox_name"
    echo "  Policy: $policy_file"
    echo "  Port: $port"

    openshell sandbox create \
        --from "$BASE_IMAGE" \
        --name "$sandbox_name" \
        --forward "$port" \
        --policy "$policy_file"

    echo "✓ Sandbox created: $sandbox_name"
done

echo "✓ All sandboxes created successfully"
