import assert from 'assert';
import { initializeDatabasePool, seedPgDatabase } from '../repositories/pg-client.js';
import { agentRunsRepository } from '../repositories/agent-runs.repository.js';
import { operationsQueueRepository } from '../repositories/operations-queue.repository.js';
import { v4 as uuidv4 } from 'uuid';

async function runTelemetryTest() {
  console.log('🧪 Starting Agent Runs Aggregation & Telemetry Test Suite...');

  // Initialize in-memory database and seed test data
  initializeDatabasePool();
  seedPgDatabase();

  // Test 1: Fetch initial stage telemetry
  const telemetry = await agentRunsRepository.getStageTelemetry();
  assert(telemetry.collector, 'Collector telemetry stage must exist');
  assert(telemetry.retrieval, 'Retrieval telemetry stage must exist');
  assert(telemetry.bias, 'Bias telemetry stage must exist');
  assert(telemetry.synthesis, 'Synthesis telemetry stage must exist');
  assert(telemetry.governance, 'Governance telemetry stage must exist');

  console.log('   ✓ Test 1 Passed: 5 reasoning agent stages initialized in telemetry.');

  // Test 2: Check health status derivation from operations queue open failures
  assert.strictEqual(telemetry.bias.health, 'DEGRADED', 'Bias stage should be DEGRADED due to open operations queue failure');
  assert.strictEqual(telemetry.collector.health, 'OPERATIONAL', 'Collector stage should be OPERATIONAL');

  console.log('   ✓ Test 2 Passed: Stage health correctly derived from operations_queue.');

  // Test 3: Create a new agent run and verify dynamic aggregation updates
  const newRunId = uuidv4();
  await agentRunsRepository.create({
    id: newRunId,
    agent_name: 'Collector',
    started_at: new Date(Date.now() - 500).toISOString(),
    ended_at: new Date().toISOString(),
    duration_ms: 250,
    status: 'SUCCEEDED',
    input_ref: 'TEST_INPUT',
    output_ref: 'TEST_OUTPUT',
    retry_count: 0
  });

  const updatedTelemetry = await agentRunsRepository.getStageTelemetry();
  assert.strictEqual(updatedTelemetry.collector.totalRuns >= 2, true, 'Collector total runs count increased');
  assert.strictEqual(updatedTelemetry.collector.successes >= 2, true, 'Collector successes count increased');

  console.log(`   ✓ Test 3 Passed: Agent run creation dynamically updated collector stage (Avg Latency: ${updatedTelemetry.collector.latencyMs}ms, Total Runs: ${updatedTelemetry.collector.totalRuns}).`);

  console.log('====================================================');
  console.log('ALL AGENT RUNS TELEMETRY TESTS PASSED SUCCESSFULLY!');
  console.log('====================================================');
}

runTelemetryTest().catch(err => {
  console.error('❌ Telemetry Test Failed:', err);
  process.exit(1);
});
