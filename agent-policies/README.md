# Lattice24 Agent Network Policies

Each agent has tailored network policies following principle of least privilege.

## Policy Structure

Based on NemoClaw's default policy at:
`~/Projects/nemoclaw/nemoclaw-blueprint/policies/openclaw-sandbox.yaml`

## Agent-Specific Policies

### Showcase Agent (`showcase-policy.yaml`)
**Purpose**: Maintain public demo platform

**Allowed Endpoints**:
- `api.anthropic.com`: Agent inference
- `zenodo.org`: Fetch latest VOODOO DOI results
- `host.docker.internal:5432`: PostgreSQL for metrics
- `host.docker.internal:6379`: Redis for task queue
- `host.docker.internal:3001`: Coordination API for reporting

**Denied**: All other egress (no arbitrary web access)

## Applying Policies

Policies applied during sandbox creation:

```bash
openshell sandbox create \
  --from ghcr.io/nvidia/openshell-community/sandboxes/openclaw:latest \
  --name lattice24-showcase \
  --forward 18789 \
  --policy agent-policies/showcase-policy.yaml
```

## Dynamic Updates

Update running sandbox policy:

```bash
openshell policy set agent-policies/showcase-policy.yaml --sandbox lattice24-showcase
```

**Note**: Network policies are hot-reloadable. Filesystem/process policies are locked at creation.
