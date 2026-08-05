import React, { useState } from 'react';
import { Send, CheckCircle2, FileText, Sparkles } from 'lucide-react';
import { FeedbackSource, UserRole } from '../../shared/types/common.js';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { apiClient } from '../lib/api.ts';

interface FeedbackSubmissionProps {
  currentUser: UserProfile;
  employees: UserProfile[];
  onSubmitSuccess: () => void;
}

export const FeedbackSubmissionModal: React.FC<FeedbackSubmissionProps> = ({
  currentUser,
  employees,
  onSubmitSuccess
}) => {
  const [sourceType, setSourceType] = useState<FeedbackSource>('SELF_ASSESSMENT');
  const [subjectEmployeeId, setSubjectEmployeeId] = useState<string>(
    currentUser.role === 'EMPLOYEE' ? currentUser.id : (employees[0]?.id || currentUser.id)
  );
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setIsSubmitting(true);
    setSuccessMsg('');

    let endpoint = '/api/v1/feedback/self';
    if (sourceType === 'PEER_FEEDBACK') endpoint = '/api/v1/feedback/peer';
    else if (sourceType === 'MANAGER_FEEDBACK') endpoint = '/api/v1/feedback/manager';
    else if (sourceType === 'GOALS') endpoint = '/api/v1/feedback/goals';
    else if (sourceType === 'PROJECT_OUTCOMES') endpoint = '/api/v1/feedback/projects';
    else if (sourceType === 'MEETING_NOTES') endpoint = '/api/v1/feedback/meetings';

    try {
      const data = await apiClient.post(endpoint, {
        sourceType,
        subjectEmployeeId,
        title: title || `${sourceType} Feedback`,
        content
      });

      if (data.success) {
        setSuccessMsg('Feedback submitted successfully! Normalized into atomic evidence nodes.');
        setContent('');
        setTitle('');
        onSubmitSuccess();
      } else {
        alert(data.error?.message || 'Feedback submission failed');
      }
    } catch (err: any) {
      alert('Error submitting feedback: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-[#0E1626]/90 backdrop-blur-md border border-slate-800/80 rounded-2xl p-6 shadow-2xl max-w-2xl mx-auto space-y-6">
      <div className="border-b border-slate-800 pb-4 space-y-1">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-[#51E2F5]/10 border border-[#51E2F5]/30 text-[#51E2F5]">
            <Sparkles className="w-4 h-4" />
          </span>
          <h2 className="text-lg font-black font-display text-white tracking-tight">Submit Performance Feedback</h2>
        </div>
        <p className="text-xs text-slate-400">All submitted observations are normalized into atomic evidence nodes by the 5-agent pipeline.</p>
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-950/80 border border-emerald-800 text-emerald-300 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Source Type Selector */}
        <div>
          <label className="block text-xs font-mono font-bold text-slate-300 mb-1">Feedback Channel</label>
          <select
            value={sourceType}
            onChange={(e) => setSourceType(e.target.value as FeedbackSource)}
            className="w-full bg-[#131F33] border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-[#51E2F5]"
          >
            <option value="SELF_ASSESSMENT">Self Assessment</option>
            <option value="PEER_FEEDBACK">Peer Feedback</option>
            <option value="MANAGER_FEEDBACK">Manager Feedback</option>
            <option value="GOALS">Goals & KPIs</option>
            <option value="PROJECT_OUTCOMES">Project Outcomes</option>
            <option value="MEETING_NOTES">Meeting Notes</option>
          </select>
        </div>

        {/* Target Employee */}
        <div>
          <label className="block text-xs font-mono font-bold text-slate-300 mb-1">Subject Employee</label>
          {currentUser.role === 'EMPLOYEE' ? (
            <input
              type="text"
              readOnly
              value={currentUser.full_name}
              className="w-full bg-[#131F33]/50 border border-slate-800/50 rounded-xl px-3 py-2 text-xs text-slate-400 cursor-not-allowed font-medium"
            />
          ) : (
            <select
              value={subjectEmployeeId}
              onChange={(e) => setSubjectEmployeeId(e.target.value)}
              className="w-full bg-[#131F33] border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-[#51E2F5]"
            >
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name} ({emp.employee_code})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Title */}
        <div>
          <label className="block text-xs font-mono font-bold text-slate-300 mb-1">Title / Context (Optional)</label>
          <input
            type="text"
            placeholder="e.g., Q2 Database Migration Project Outcome"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-[#131F33] border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#51E2F5]"
          />
        </div>

        {/* Feedback Content */}
        <div>
          <label className="block text-xs font-mono font-bold text-slate-300 mb-1">Observations & Concrete Impact *</label>
          <textarea
            rows={5}
            required
            placeholder="Provide specific, observable feedback, achievements, challenges, or deliverables..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full bg-[#131F33] border border-slate-800 rounded-xl p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#51E2F5] leading-relaxed"
          />
        </div>

        {/* Submit Button */}
        <div className="pt-2 flex items-center justify-between border-t border-slate-800">
          <span className="text-[10px] font-mono text-slate-500">Indexed into evidence graph</span>
          <button
            type="submit"
            disabled={isSubmitting || !content.trim()}
            className="bg-[#51E2F5] hover:bg-[#8CF8FF] text-slate-950 font-bold py-2.5 px-5 rounded-xl text-xs shadow-lg shadow-[#51E2F5]/20 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#51E2F5]"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isSubmitting ? 'Submitting...' : 'Submit to AI Engine'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

