import { DeterministicRuntime } from './deterministicRuntime.js';
import { CopilotSdkRuntime } from './copilotSdkRuntime.js';
import { buildReleaseOpsTools } from './tools.js';

export function createRuntime({ mode = process.env.COPILOT_RUNTIME || 'demo' } = {}) {
  const tools = buildReleaseOpsTools();
  if (mode === 'sdk') {
    return new CopilotSdkRuntime({ tools });
  }
  return new DeterministicRuntime({ tools });
}
