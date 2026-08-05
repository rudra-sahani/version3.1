import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Sparkles, Cpu, Layers, RefreshCw, Zap, CheckCircle2, AlertTriangle, Activity,
  Clock, Server, ShieldCheck, Database, Radio, Play, Check, Flame, BarChart3
} from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { apiClient } from '../lib/api.ts';
import { useToast } from './ui/Toast.tsx';
import { CardSkeleton } from './ui/Skeleton.tsx';

interface AgentMatrixViewProps {
  currentUser: UserProfile;
}

export const AgentMatrixView: React.FC<AgentMatrixViewProps> = ({ currentUser }) => {
  const [agentsHealth, setAgentsHealth] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [executingAgentId, setExecutingAgentId] = useState<string | null>(null);

  const { addToast } = useToast();

  const fetchMatrixHealth = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/api/v1/organization/telemetry');
      if (res.success && res.data?.agents) {
        const rawAgents = res.data.agents;
        const iconMap: Record<string, any> = {
          collector: Database,
          retrieval: Cpu,
          bias: ShieldCheck,
          synthesis: Sparkles,
          governance: Server
        };

        const agentList = Object.keys(rawAgents).map((key) => {
          const item = rawAgents[key];
          return {
            id: item.id || key,
            name: item.name || `${key.toUpperCase()} Agent`,
            role: item.role || 'Reasoning Pipeline Stage',
            health: item.health || 'OPERATIONAL',
            latencyMs: item.latencyMs || 120,
            throughput: item.throughput || '0 req/min',
            lastExecution: item.lastExecution || 'Never',
            queueSize: item.queueSize || 0,
            failures: item.failures || 0,
            model: item.model || 'gemini-2.5-flash',
            icon: iconMap[key] || Cpu
          };
        });
        setAgentsHealth(agentList);
      }
    } catch (err: any) {
      console.error('Error fetching agent matrix:', err);
      addToast({ type: 'error', title: 'Telemetry Fetch Failed', description: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatrixHealth();
  }, []);

  const handleTestAgentExecution = async (agentId: string) => {
    setExecutingAgentId(agentId);
    try {
      const res = await apiClient.post('/api/v1/settings/ai/test', { agentId });
      if (res.success) {
        addToast({ type: 'success', title: 'Agent Health Verified', description: `${agentId.toUpperCase()} Agent responded in ${res.data.latencyMs}ms.` });
        fetchMatrixHealth();
      }
    } catch (err: any) {
      addToast({ type: 'error', title: 'Agent Test Failed', description: err.message });
    } finally {
      setExecutingAgentId(null);
    }
  };

  const operationalCount = agentsHealth.filter(a => a.health === 'OPERATIONAL').length;
  const isAllOperational = agentsHealth.length > 0 && operationalCount === agentsHealth.length;

  return (
    <div className="space-y-6 text-[var(--color-text-primary)] font-sans">
      
      {/* Command Header */}
      <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] p-6 rounded-3xl shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-600 dark:text-cyan-300 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1">
              <Layers className="w-3 h-3 text-cyan-500" />
              <span>5-Agent Core Reasoning Architecture</span>
            </span>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${
              isAllOperational
                ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                : 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30'
            }`}>
              {isAllOperational ? '100% OPERATIONAL' : `${operationalCount}/${agentsHealth.length} STAGES OPERATIONAL`}
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-black text-[var(--color-text-primary)] font-display tracking-tight">
            AI Agent <span className="text-cyan-500">Matrix & Telemetry</span>
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)] mt-1 max-w-2xl">
            Real-time health, latency, queue length, and throughput monitoring across the 5 dedicated Gemini AI reasoning agents.
          </p>
        </div>

        <button
          onClick={fetchMatrixHealth}
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] transition-all cursor-pointer flex items-center gap-2 text-xs font-bold"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-cyan-500 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Matrix</span>
        </button>
      </div>

      {/* 5-Agent Grid */}
      {loading ? (
        <CardSkeleton rows={5} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {agentsHealth.map((agent) => {
            const IconComponent = agent.icon;
            const isExecuting = executingAgentId === agent.id;
            return (
              <motion.div
                key={agent.id}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.2 }}
                className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] hover:border-cyan-500/50 rounded-3xl p-5 shadow-xl space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2.5 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] text-cyan-500">
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-[var(--color-text-primary)] text-sm font-display">{agent.name}</h3>
                        <span className="text-[10px] font-mono text-[var(--color-text-secondary)]">{agent.role}</span>
                      </div>
                    </div>

                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                      agent.health === 'OPERATIONAL'
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/30'
                    }`}>
                      {agent.health}
                    </span>
                  </div>

                  {/* Telemetry Metrics Grid */}
                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono pt-2 border-t border-[var(--color-border-subtle)]">
                    <div className="p-2 bg-[var(--color-bg-card)] rounded-xl border border-[var(--color-border-subtle)]">
                      <span className="text-[var(--color-text-muted)] block text-[10px] uppercase">Latency</span>
                      <span className="text-cyan-500 font-bold">{agent.latencyMs}ms</span>
                    </div>

                    <div className="p-2 bg-[var(--color-bg-card)] rounded-xl border border-[var(--color-border-subtle)]">
                      <span className="text-[var(--color-text-muted)] block text-[10px] uppercase">Throughput</span>
                      <span className="text-[var(--color-text-primary)] font-bold">{agent.throughput}</span>
                    </div>

                    <div className="p-2 bg-[var(--color-bg-card)] rounded-xl border border-[var(--color-border-subtle)]">
                      <span className="text-[var(--color-text-muted)] block text-[10px] uppercase">Last Exec</span>
                      <span className="text-[var(--color-text-secondary)]">{agent.lastExecution}</span>
                    </div>

                    <div className="p-2 bg-[var(--color-bg-card)] rounded-xl border border-[var(--color-border-subtle)]">
                      <span className="text-[var(--color-text-muted)] block text-[10px] uppercase">Queue / Failures</span>
                      <span className="text-[var(--color-text-secondary)]">{agent.queueSize} queued • {agent.failures} fail</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--color-border-subtle)] flex items-center justify-between text-xs">
                  <span className="text-[10px] font-mono text-[var(--color-text-muted)]">{agent.model}</span>
                  <button
                    onClick={() => handleTestAgentExecution(agent.id)}
                    disabled={isExecuting}
                    className="px-3 py-1.5 bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-xs text-cyan-600 dark:text-cyan-300 font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Zap className={`w-3.5 h-3.5 ${isExecuting ? 'animate-spin' : ''}`} />
                    <span>{isExecuting ? 'Testing...' : 'Test Execution'}</span>
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

    </div>
  );
};
