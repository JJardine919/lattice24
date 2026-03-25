#!/bin/bash

# deploy-workspaces.sh
# Copies workspace files to NemoClaw sandboxes
# Deploys SOUL.md, USER.md, IDENTITY.md, and AGENTS.md

set -euo pipefail

# Configuration
AGENTS=("showcase")
WORKSPACE_DIR="agent-workspaces"
SANDBOX_WORK_DIR="/sandbox/work"

echo "Deploying workspace files to sandboxes"

# Deploy each agent's workspace
for agent in "${AGENTS[@]}"; do
    sandbox_name="lattice24-${agent}"
    agent_workspace="${WORKSPACE_DIR}/${agent}"

    # Verify workspace directory exists
    if [ ! -d "$agent_workspace" ]; then
        echo "ERROR: Workspace directory not found: $agent_workspace"
        exit 1
    fi

    # List of files to deploy
    workspace_files=("SOUL.md" "USER.md" "IDENTITY.md" "AGENTS.md")

    echo "Deploying workspace for agent: $agent (sandbox: $sandbox_name)"

    # Copy each workspace file to the sandbox
    for file in "${workspace_files[@]}"; do
        source_file="${agent_workspace}/${file}"
        if [ ! -f "$source_file" ]; then
            echo "WARNING: File not found: $source_file"
            continue
        fi

        echo "  Copying: $file"
        openshell file put "$source_file" "${SANDBOX_WORK_DIR}/${file}" --sandbox "$sandbox_name"
    done

    echo "✓ Workspace deployed for agent: $agent"
done

echo "✓ All workspaces deployed successfully"
