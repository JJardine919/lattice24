import { spawn } from 'child_process';

/**
 * Invokes an agent using OpenClaw's native agent commands
 *
 * @param {string} agentId - OpenClaw agent ID (e.g., 'showcase')
 * @param {string} message - Message to send to the agent
 * @param {string} sessionId - Session ID for correlation
 * @param {number} attempt - Current attempt number (for retry logic)
 * @returns {Promise<{response: string, sessionId: string, timestamp: string, retries: number}>}
 */
export async function invokeAgent(agentId, message, sessionId, attempt = 1) {
  const MAX_RETRIES = 3;
  const TIMEOUT_MS = 120000; // 2 minutes
  const BACKOFF_BASE = 1000; // 1 second

  return new Promise((resolve, reject) => {
    // Build command args array (spawn, not execAsync - prevents shell injection)
    const args = [
      'agent',
      '--agent',
      agentId,
      '--message',
      message,
      '--session-id',
      sessionId,
      '--local', // Run locally without delivery
      '--json'   // JSON output for parsing
    ];

    // Spawn the process
    const child = spawn('openclaw', args, {
      stdio: ['ignore', 'pipe', 'pipe'], // stdin ignored, capture stdout/stderr
      shell: false // CRITICAL: No shell = no injection risk
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    // Set timeout
    const timeout = setTimeout(() => {
      timedOut = true;
      child.kill('SIGTERM');

      // Give it 5 seconds to clean up, then force kill
      setTimeout(() => {
        if (!child.killed) {
          child.kill('SIGKILL');
        }
      }, 5000);
    }, TIMEOUT_MS);

    // Collect stdout
    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    // Collect stderr
    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    // Handle completion
    child.on('close', (code) => {
      clearTimeout(timeout);

      if (timedOut) {
        const err = new Error(`Agent invocation timed out after ${TIMEOUT_MS}ms`);
        err.code = 'ETIMEDOUT';

        // Retry on timeout
        if (attempt < MAX_RETRIES) {
          const delay = BACKOFF_BASE * Math.pow(2, attempt - 1);
          setTimeout(() => {
            invokeAgent(agentId, message, sessionId, attempt + 1)
              .then(resolve)
              .catch(reject);
          }, delay);
        } else {
          reject(err);
        }
        return;
      }

      if (code === 0) {
        // Success
        resolve({
          response: stdout,
          sessionId: sessionId,
          timestamp: new Date().toISOString(),
          retries: attempt - 1
        });
      } else {
        // Error - categorize
        const errorMessage = stderr || stdout || `Process exited with code ${code}`;
        const err = new Error(errorMessage);
        err.code = code;
        err.stderr = stderr;
        err.stdout = stdout;

        reject(err);
      }
    });

    // Handle spawn errors (e.g., ENOENT if openclaw not found)
    child.on('error', (err) => {
      clearTimeout(timeout);

      // ENOENT = command not found - don't retry
      if (err.code === 'ENOENT') {
        err.message = `openclaw command not found: ${err.message}`;
        reject(err);
        return;
      }

      // Other errors - retry with exponential backoff
      if (attempt < MAX_RETRIES) {
        const delay = BACKOFF_BASE * Math.pow(2, attempt - 1);
        setTimeout(() => {
          invokeAgent(agentId, message, sessionId, attempt + 1)
            .then(resolve)
            .catch(reject);
        }, delay);
      } else {
        reject(err);
      }
    });
  });
}

/**
 * Check if an agent exists and is configured in OpenClaw
 * @param {string} agentId - OpenClaw agent ID
 * @returns {Promise<boolean>}
 */
export async function isAgentAvailable(agentId) {
  return new Promise((resolve) => {
    const proc = spawn('openclaw', ['agents', 'list'], {
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: false
    });

    let stdout = '';

    proc.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    proc.on('close', (code) => {
      if (code === 0) {
        // Check if agent ID appears in the list output
        resolve(stdout.includes(agentId));
      } else {
        resolve(false); // Fail safe
      }
    });

    proc.on('error', (err) => {
      console.error('Failed to check agent status:', err);
      resolve(false); // Fail safe
    });
  });
}
