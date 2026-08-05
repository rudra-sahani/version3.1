import React, { useState, useEffect } from 'react';
import { 
  Upload, Download, FileSpreadsheet, CheckCircle2, AlertTriangle, XCircle, 
  RefreshCw, ArrowRight, ArrowLeft, ShieldAlert, FileText, Layers, 
  Building2, Users, UserCheck, Search, Filter, History, ChevronRight, Check, Info, Trash2
} from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { apiClient, getApiUrl } from '../lib/api.ts';
import { EmptyState } from './ui/EmptyState.tsx';
import { TableSkeleton } from './ui/Skeleton.tsx';
import { Badge } from './ui/Badge.tsx';

interface WorkforceImportViewProps {
  currentUser: UserProfile;
  authToken: string;
  onNavigateToEmployees?: () => void;
}

export const WorkforceImportView: React.FC<WorkforceImportViewProps> = ({
  currentUser,
  authToken,
  onNavigateToEmployees
}) => {
  const isAuthorized = currentUser.role === 'OWNER' || currentUser.role === 'HR_ADMIN';

  // Wizard State
  const [activeTab, setActiveTab] = useState<'import' | 'history'>('import');
  const [currentStep, setCurrentStep] = useState<number>(1);

  // File Upload State
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileContent, setFileContent] = useState<string | null>(null);

  // Validation & Processing State
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processingProgress, setProcessingProgress] = useState<number>(0);
  const [jobId, setJobId] = useState<string | null>(null);
  const [validationSummary, setValidationSummary] = useState<any | null>(null);
  const [validationErrors, setValidationErrors] = useState<any[]>([]);
  const [validationWarnings, setValidationWarnings] = useState<any[]>([]);
  const [previewRows, setPreviewRows] = useState<any[]>([]);
  const [parsedRecords, setParsedRecords] = useState<any[]>([]);

  // Execution & Summary State
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [executionResult, setExecutionResult] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // History State
  const [importHistory, setImportHistory] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);
  const [selectedHistoryJob, setSelectedHistoryJob] = useState<any | null>(null);

  // Filters for preview table
  const [previewFilter, setPreviewFilter] = useState<'all' | 'errors' | 'warnings' | 'valid'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory();
    }
  }, [activeTab]);

  const fetchHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const data = await apiClient.get('/api/v1/workforce-import/history');
      if (data.success) {
        setImportHistory(data.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch import history:', err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleDownloadTemplate = () => {
    window.open(getApiUrl('/api/v1/workforce-import/template'), '_blank');
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processSelectedFile(e.target.files[0]);
    }
  };

  const processSelectedFile = (file: File) => {
    setSelectedFile(file);
    setErrorMessage(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setFileContent(content);
      setCurrentStep(2); // File selected, ready for parsing
    };
    reader.onerror = () => {
      setErrorMessage('Failed to read selected file.');
    };

    if (file.name.endsWith('.csv')) {
      reader.readAsText(file);
    } else {
      reader.readAsDataURL(file); // Base64 for .xlsx
    }
  };

  const handleStartParsingAndValidation = async () => {
    if (!selectedFile || !fileContent) return;

    setIsProcessing(true);
    setCurrentStep(3);
    setProcessingProgress(20);

    try {
      const interval = setInterval(() => {
        setProcessingProgress((prev) => (prev < 90 ? prev + 15 : prev));
      }, 200);

      const data = await apiClient.post('/api/v1/workforce-import/upload', {
        file_name: selectedFile.name,
        file_content: fileContent
      });

      clearInterval(interval);
      setProcessingProgress(100);

      if (!data.success) {
        throw new Error(data.error?.message || 'Validation failed');
      }

      setJobId(data.data.job_id);
      setValidationSummary(data.data.summary);
      setValidationErrors(data.data.errors || []);
      setValidationWarnings(data.data.warnings || []);
      setPreviewRows(data.data.preview_rows || []);
      setParsedRecords(data.data.parsed_records || []);

      setTimeout(() => {
        setIsProcessing(false);
        setCurrentStep(data.data.summary.can_import ? 5 : 4);
      }, 400);

    } catch (err: any) {
      setIsProcessing(false);
      setErrorMessage(err.message || 'Error occurred while validating file.');
      setCurrentStep(2);
    }
  };

  const handleConfirmImport = async () => {
    if (!jobId || !parsedRecords || parsedRecords.length === 0) return;

    setIsImporting(true);
    setErrorMessage(null);

    try {
      const data = await apiClient.post('/api/v1/workforce-import/confirm', {
        job_id: jobId,
        parsed_records: parsedRecords
      });

      if (!data.success) {
        throw new Error(data.error?.message || 'Transaction-safe import execution failed.');
      }

      setExecutionResult(data.data);
      setCurrentStep(8); // Completed Summary
    } catch (err: any) {
      setErrorMessage(err.message || 'Import failed and transaction was safely rolled back.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleDownloadReport = (jobIdToDownload?: string) => {
    const targetJob = jobIdToDownload || jobId;
    if (!targetJob) return;
    window.open(`/api/v1/workforce-import/validation-report/${targetJob}?format=csv`, '_blank');
  };

  const resetWizard = () => {
    setSelectedFile(null);
    setFileContent(null);
    setJobId(null);
    setValidationSummary(null);
    setValidationErrors([]);
    setValidationWarnings([]);
    setPreviewRows([]);
    setParsedRecords([]);
    setExecutionResult(null);
    setErrorMessage(null);
    setCurrentStep(1);
  };

  // Filter preview rows
  const filteredPreviewRows = previewRows.filter((row) => {
    if (previewFilter === 'errors' && row._isValid) return false;
    if (previewFilter === 'warnings' && row._warnings.length === 0) return false;
    if (previewFilter === 'valid' && (!row._isValid || row._warnings.length > 0)) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchEmail = String(row['Email'] || row.email || '').toLowerCase().includes(q);
      const matchName = String(row['First Name'] || row.first_name || '').toLowerCase().includes(q) ||
                        String(row['Last Name'] || row.last_name || '').toLowerCase().includes(q);
      const matchCode = String(row['Employee ID'] || row.employee_id || '').toLowerCase().includes(q);
      return matchEmail || matchName || matchCode;
    }

    return true;
  });

  if (!isAuthorized) {
    return (
      <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-8 text-center max-w-2xl mx-auto my-12">
        <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold font-display text-[var(--color-text-primary)] mb-2">Access Restricted</h2>
        <p className="text-[var(--color-text-secondary)] text-sm mb-6">
          Enterprise Workforce Import is restricted to Organization Owners and HR Administrators. Your current role (<span className="text-cyan-500 font-semibold">{currentUser.role}</span>) does not have import permissions.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-6 shadow-xl">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold font-display text-[var(--color-text-primary)] tracking-tight">
              Enterprise Workforce Bulk Import
            </h1>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-600 dark:text-cyan-300 border border-cyan-500/30">
              ACID Transaction Safe
            </span>
          </div>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Bulk onboard, update, and organize thousands of employees, departments, teams, and designations seamlessly.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('import')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'import'
                ? 'bg-cyan-500 text-slate-950 shadow-md font-bold'
                : 'bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-elevated)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Upload className="w-3.5 h-3.5 inline mr-1.5" />
            New Import
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-cyan-500 text-slate-950 shadow-md font-bold'
                : 'bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-elevated)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <History className="w-3.5 h-3.5 inline mr-1.5" />
            Import History
          </button>

          <button
            onClick={handleDownloadTemplate}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--color-bg-card)] text-cyan-600 dark:text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/10 transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 inline mr-1.5" />
            Download CSV Template
          </button>
        </div>
      </div>

      {/* ERROR ALERT */}
      {errorMessage && (
        <div className="bg-rose-950/40 border border-rose-500/50 rounded-2xl p-4 text-rose-200 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="text-sm font-bold font-display">Execution Error / Rollback Alert</div>
            <div className="text-xs text-rose-300 mt-1">{errorMessage}</div>
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-rose-400 hover:text-white">
            <XCircle className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* IMPORT HISTORY TAB */}
      {activeTab === 'history' ? (
        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold font-display text-[var(--color-text-primary)]">Historical Bulk Import Audits</h2>
            <button
              onClick={fetchHistory}
              className="p-2 rounded-xl bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] text-xs flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingHistory ? 'animate-spin' : ''}`} />
              Refresh Log
            </button>
          </div>

          {isLoadingHistory ? (
            <TableSkeleton rows={4} columns={6} />
          ) : importHistory.length === 0 ? (
            <EmptyState
              icon={History}
              title="No Import History Found"
              description="No historical workforce import jobs recorded for this organization yet. Click 'New Import' to perform your first bulk import."
              primaryAction={{
                label: 'New Import',
                onClick: () => setActiveTab('import'),
                icon: Upload
              }}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] font-mono text-[11px] uppercase">
                    <th className="py-3 px-4">Job ID</th>
                    <th className="py-3 px-4">File Name</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Records</th>
                    <th className="py-3 px-4">New Entities</th>
                    <th className="py-3 px-4">Duration</th>
                    <th className="py-3 px-4">Imported At</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
                  {importHistory.map((job) => (
                    <tr key={job.id} className="hover:bg-[var(--color-bg-card)] transition-colors">
                      <td className="py-3 px-4 font-mono text-[11px] text-[var(--color-text-muted)]">{job.id.substring(0, 8)}...</td>
                      <td className="py-3 px-4 font-semibold text-[var(--color-text-primary)]">{job.file_name}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                          job.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30' :
                          job.status === 'VALIDATED' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30' :
                          'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                        }`}>
                          {job.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-emerald-500 font-bold">{job.success_count}</span> / {job.record_count}
                      </td>
                      <td className="py-3 px-4 text-[var(--color-text-muted)]">
                        {job.created_departments_count || 0} Depts, {job.created_teams_count || 0} Teams
                      </td>
                      <td className="py-3 px-4 font-mono text-[var(--color-text-muted)]">{job.duration_ms} ms</td>
                      <td className="py-3 px-4 text-[var(--color-text-muted)]">{new Date(job.created_at).toLocaleString()}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleDownloadReport(job.id)}
                          className="px-2.5 py-1 rounded bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] text-cyan-600 dark:text-cyan-300 text-[11px] font-mono border border-cyan-500/30 transition-all cursor-pointer"
                        >
                          Report
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* WIZARD PROCESS TAB */
        <div className="space-y-6">
          {/* STEP PROGRESS BAR */}
          <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-4 shadow-xl">
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2 text-center text-xs">
              {[
                { step: 1, label: '1. Template' },
                { step: 2, label: '2. Select File' },
                { step: 3, label: '3. Parsing' },
                { step: 4, label: '4. Defects' },
                { step: 5, label: '5. Preview' },
                { step: 6, label: '6. Discovery' },
                { step: 7, label: '7. Confirm' },
                { step: 8, label: '8. Summary' }
              ].map((s) => {
                const isActive = currentStep === s.step;
                const isCompleted = currentStep > s.step;
                return (
                  <div
                    key={s.step}
                    className={`py-2 px-1 rounded-xl transition-all font-mono text-[11px] font-bold ${
                      isActive ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 shadow-sm' :
                      isCompleted ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' :
                      'bg-[var(--color-bg-card)] text-[var(--color-text-muted)] border border-transparent'
                    }`}
                  >
                    {isCompleted ? <Check className="w-3.5 h-3.5 inline mr-1" /> : null}
                    {s.label}
                  </div>
                );
              })}
            </div>
          </div>

          {/* STEP 1: DOWNLOAD TEMPLATE & CHOOSE FILE */}
          {currentStep === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Box 1: Download Standard Template */}
              <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-6 shadow-xl flex flex-col justify-between">
                <div>
                  <div className="p-3 bg-cyan-500/10 text-cyan-500 rounded-xl w-fit mb-4 border border-cyan-500/20">
                    <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold font-display text-[var(--color-text-primary)] mb-2">
                    Step 1: Download Standard Template
                  </h3>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed mb-4">
                    Download our official Enterprise Workforce CSV template. It includes standardized column headers and sample data demonstrating hierarchy mapping, status indicators, and department routing.
                  </p>
                  <div className="bg-[var(--color-bg-card)] p-3 rounded-xl border border-[var(--color-border-subtle)] text-[11px] font-mono text-[var(--color-text-secondary)] space-y-1 mb-6">
                    <div>Headers: <span className="text-cyan-600 dark:text-cyan-300">Employee ID, First Name, Last Name, Email, Department, Team, Designation, Manager Email...</span></div>
                  </div>
                </div>

                <button
                  onClick={handleDownloadTemplate}
                  className="w-full py-3 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/20 font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download Standard CSV Template
                </button>
              </div>

              {/* Box 2: Drag & Drop / Upload File */}
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className={`bg-[var(--color-bg-surface)] border-2 border-dashed rounded-2xl p-6 shadow-xl text-center flex flex-col items-center justify-center transition-all ${
                  dragActive ? 'border-cyan-500 bg-cyan-500/5 scale-[1.01]' : 'border-[var(--color-border-subtle)] hover:border-cyan-500/50'
                }`}
              >
                <div className="p-4 bg-[var(--color-bg-card)] text-rose-400 rounded-full mb-4 border border-[var(--color-border-subtle)]">
                  <Upload className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold font-display text-[var(--color-text-primary)] mb-1">
                  Upload CSV or Excel Spreadsheet
                </h3>
                <p className="text-xs text-[var(--color-text-secondary)] max-w-sm mb-6">
                  Drag and drop your workforce dataset file here (.csv, .xlsx, .xls) or click below to browse files from your computer.
                </p>

                <label className="cursor-pointer px-6 py-3 rounded-xl bg-cyan-500 text-slate-950 hover:bg-cyan-400 font-bold text-xs shadow-lg transition-all inline-flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Browse Local File
                  <input
                    type="file"
                    accept=".csv, .xlsx, .xls"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}

          {/* STEP 2: FILE SELECTED & READY FOR PARSING */}
          {currentStep === 2 && selectedFile && (
            <div className="bg-[#0E1626] border border-[#A28089]/20 rounded-2xl p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-[#51E2F5]/10 text-[#51E2F5] rounded-xl border border-[#51E2F5]/20">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold font-display text-slate-100">{selectedFile.name}</h3>
                    <p className="text-xs text-slate-400 font-mono">
                      Size: {(selectedFile.size / 1024).toFixed(1)} KB | Type: {selectedFile.type || 'Spreadsheet'}
                    </p>
                  </div>
                </div>

                <button
                  onClick={resetWizard}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 text-xs font-semibold border border-rose-500/30 transition-all flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove & Choose Another
                </button>
              </div>

              <div className="bg-[#131F33] p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="text-xs font-bold font-display text-slate-200">Validation System Check</div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Clicking <span className="text-[#51E2F5] font-semibold">Start Parsing & Deep Validation</span> will trigger our 2-pass validation engine: verifying syntax, detecting duplicate IDs/emails, discovering uncreated departments/teams, and constructing a reporting hierarchy graph to catch circular reporting loops.
                </p>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={resetWizard}
                  className="px-4 py-2.5 rounded-xl bg-[#131F33] text-slate-300 hover:bg-[#1C2C4E] text-xs font-semibold transition-all"
                >
                  Back
                </button>
                <button
                  onClick={handleStartParsingAndValidation}
                  className="px-6 py-2.5 rounded-xl bg-[#51E2F5] text-slate-950 hover:bg-[#8CF8FF] font-bold text-xs shadow-lg transition-all flex items-center gap-2"
                >
                  Start Parsing & Deep Validation
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: PROCESSING & VALIDATING ANIMATION */}
          {currentStep === 3 && (
            <div className="bg-[#0E1626] border border-[#A28089]/20 rounded-2xl p-12 shadow-xl text-center space-y-6">
              <RefreshCw className="w-12 h-12 text-[#51E2F5] animate-spin mx-auto" />
              <div>
                <h3 className="text-lg font-bold font-display text-slate-100 mb-1">
                  Validating Enterprise Dataset...
                </h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Running two-pass validation, checking file duplicate signatures, and verifying reporting hierarchy acyclicity.
                </p>
              </div>

              <div className="max-w-md mx-auto bg-[#131F33] rounded-full h-3 border border-slate-800 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-[#51E2F5] to-[#9DF9EF] h-full transition-all duration-300"
                  style={{ width: `${processingProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* STEP 4: VALIDATION DEFECTS FOUND (CANNOT IMPORT UNTIL FIXED) */}
          {currentStep === 4 && validationSummary && !validationSummary.can_import && (
            <div className="bg-[#0E1626] border border-rose-500/40 rounded-2xl p-6 shadow-xl space-y-6">
              <div className="flex items-start justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-rose-500/10 text-rose-400 rounded-xl border border-rose-500/30">
                    <XCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold font-display text-slate-100">
                      Validation Defects Detected ({validationErrors.length} Critical Error{validationErrors.length !== 1 ? 's' : ''})
                    </h3>
                    <p className="text-xs text-slate-400">
                      Import is strictly blocked to maintain database integrity. Please review defects below, update your file, and re-upload.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => handleDownloadReport()}
                  className="px-3.5 py-2 rounded-xl bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs font-semibold border border-rose-500/30 transition-all flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Error Report (CSV)
                </button>
              </div>

              {/* ERROR TABLE */}
              <div className="max-h-80 overflow-y-auto rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#131F33] text-slate-400 font-mono text-[11px] sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3">Row</th>
                      <th className="py-2.5 px-3">Column / Field</th>
                      <th className="py-2.5 px-3">Error Code</th>
                      <th className="py-2.5 px-3">Description</th>
                      <th className="py-2.5 px-3">Invalid Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-300">
                    {validationErrors.map((err, idx) => (
                      <tr key={idx} className="bg-rose-950/20 hover:bg-rose-950/30 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-bold text-rose-400">Row {err.row_number}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-200">{err.column || err.field}</td>
                        <td className="py-2.5 px-3 font-mono text-[10px] text-rose-300 font-bold">{err.code}</td>
                        <td className="py-2.5 px-3 text-slate-300">{err.message}</td>
                        <td className="py-2.5 px-3 font-mono text-xs text-amber-300">{err.value || '(empty)'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-between items-center pt-2">
                <button
                  onClick={resetWizard}
                  className="px-4 py-2.5 rounded-xl bg-[#131F33] text-slate-300 hover:bg-[#1C2C4E] text-xs font-semibold transition-all"
                >
                  Re-upload Corrected File
                </button>
              </div>
            </div>
          )}

          {/* STEP 5 & 6: PREVIEW DATASET & NEW ENTITY DISCOVERY */}
          {(currentStep === 5 || currentStep === 6) && validationSummary && (
            <div className="space-y-6">
              {/* SUMMARY STATS & DISCOVERY CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#0E1626] border border-[#A28089]/20 rounded-2xl p-4 flex items-center gap-3">
                  <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/30">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Valid Records</div>
                    <div className="text-xl font-bold font-display text-emerald-400">
                      {validationSummary.valid_records_count} / {validationSummary.total_records}
                    </div>
                  </div>
                </div>

                <div className="bg-[#0E1626] border border-[#A28089]/20 rounded-2xl p-4 flex items-center gap-3">
                  <div className="p-3 bg-[#51E2F5]/10 text-[#51E2F5] rounded-xl border border-[#51E2F5]/30">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">New Departments</div>
                    <div className="text-xl font-bold font-display text-[#51E2F5]">
                      {validationSummary.new_departments.length} Detected
                    </div>
                  </div>
                </div>

                <div className="bg-[#0E1626] border border-[#A28089]/20 rounded-2xl p-4 flex items-center gap-3">
                  <div className="p-3 bg-[#9DF9EF]/10 text-[#9DF9EF] rounded-xl border border-[#9DF9EF]/30">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">New Teams</div>
                    <div className="text-xl font-bold font-display text-[#9DF9EF]">
                      {validationSummary.new_teams.length} Detected
                    </div>
                  </div>
                </div>

                <div className="bg-[#0E1626] border border-[#A28089]/20 rounded-2xl p-4 flex items-center gap-3">
                  <div className="p-3 bg-[#FFA8BE]/10 text-[#FFA8BE] rounded-xl border border-[#FFA8BE]/30">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">New Designations</div>
                    <div className="text-xl font-bold font-display text-[#FFA8BE]">
                      {validationSummary.new_designations.length} Detected
                    </div>
                  </div>
                </div>
              </div>

              {/* NEW ENTITY AUTO-CREATION CALLOUT */}
              {(validationSummary.new_departments.length > 0 || validationSummary.new_teams.length > 0 || validationSummary.new_designations.length > 0) && (
                <div className="bg-[#131F33] border border-[#51E2F5]/30 rounded-2xl p-4 text-xs text-slate-300 space-y-2">
                  <div className="font-bold font-display text-[#51E2F5] flex items-center gap-2">
                    <Info className="w-4 h-4" />
                    Auto-Creation Discovery Notice
                  </div>
                  <p className="text-slate-400">
                    The following entities were found in your spreadsheet and will be automatically created inside the database transaction during import:
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {validationSummary.new_departments.map((d: any) => (
                      <span key={d.name} className="px-2.5 py-1 rounded bg-[#51E2F5]/10 text-[#51E2F5] border border-[#51E2F5]/30 font-mono">
                        Dept: {d.name} ({d.count})
                      </span>
                    ))}
                    {validationSummary.new_teams.map((t: any) => (
                      <span key={t.name} className="px-2.5 py-1 rounded bg-[#9DF9EF]/10 text-[#9DF9EF] border border-[#9DF9EF]/30 font-mono">
                        Team: {t.name} ({t.count})
                      </span>
                    ))}
                    {validationSummary.new_designations.map((des: any) => (
                      <span key={des.name} className="px-2.5 py-1 rounded bg-[#FFA8BE]/10 text-[#FFA8BE] border border-[#FFA8BE]/30 font-mono">
                        Desig: {des.name} ({des.count})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* INTERACTIVE PREVIEW TABLE */}
              <div className="bg-[#0E1626] border border-[#A28089]/20 rounded-2xl p-6 shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPreviewFilter('all')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono ${
                        previewFilter === 'all' ? 'bg-[#51E2F5] text-slate-950' : 'bg-[#131F33] text-slate-400'
                      }`}
                    >
                      All ({previewRows.length})
                    </button>
                    <button
                      onClick={() => setPreviewFilter('valid')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono ${
                        previewFilter === 'valid' ? 'bg-emerald-500 text-slate-950' : 'bg-[#131F33] text-slate-400'
                      }`}
                    >
                      Valid ({previewRows.filter(r => r._isValid).length})
                    </button>
                    {validationWarnings.length > 0 && (
                      <button
                        onClick={() => setPreviewFilter('warnings')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono ${
                          previewFilter === 'warnings' ? 'bg-amber-500 text-slate-950' : 'bg-[#131F33] text-slate-400'
                        }`}
                      >
                        Warnings ({previewRows.filter(r => r._warnings.length > 0).length})
                      </button>
                    )}
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search preview rows..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-[#131F33] border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-[#51E2F5]"
                    />
                  </div>
                </div>

                <div className="max-h-96 overflow-auto border border-slate-800 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#131F33] text-slate-400 font-mono text-[11px] sticky top-0">
                      <tr>
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">Employee ID</th>
                        <th className="py-2.5 px-3">Full Name</th>
                        <th className="py-2.5 px-3">Email</th>
                        <th className="py-2.5 px-3">Department</th>
                        <th className="py-2.5 px-3">Team</th>
                        <th className="py-2.5 px-3">Designation</th>
                        <th className="py-2.5 px-3">Manager Email</th>
                        <th className="py-2.5 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-slate-300">
                      {filteredPreviewRows.map((row) => (
                        <tr
                          key={row._rowNumber}
                          className={`hover:bg-[#131F33]/80 transition-colors ${
                            !row._isValid ? 'bg-rose-950/20' : row._warnings.length > 0 ? 'bg-amber-950/20' : ''
                          }`}
                        >
                          <td className="py-2 px-3 font-mono text-[11px] text-slate-500">{row._rowNumber}</td>
                          <td className="py-2 px-3 font-mono font-bold text-slate-200">{row['Employee ID'] || row.employee_id}</td>
                          <td className="py-2 px-3 font-semibold text-slate-100">
                            {row['First Name'] || row.first_name} {row['Last Name'] || row.last_name}
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-300">{row['Email'] || row.email}</td>
                          <td className="py-2 px-3 text-slate-300">{row['Department'] || row.department}</td>
                          <td className="py-2 px-3 text-slate-300">{row['Team'] || row.team}</td>
                          <td className="py-2 px-3 text-slate-300">{row['Designation'] || row.designation}</td>
                          <td className="py-2 px-3 font-mono text-slate-400">{row['Manager Email'] || row.manager_email || '-'}</td>
                          <td className="py-2 px-3">
                            {row._isValid ? (
                              <span className="text-emerald-400 font-bold flex items-center gap-1 text-[11px]">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                              </span>
                            ) : (
                              <span className="text-rose-400 font-bold flex items-center gap-1 text-[11px]">
                                <XCircle className="w-3.5 h-3.5" /> Defect
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-between items-center pt-4 border-t border-slate-800">
                  <button
                    onClick={resetWizard}
                    className="px-4 py-2.5 rounded-xl bg-[#131F33] text-slate-300 hover:bg-[#1C2C4E] text-xs font-semibold transition-all"
                  >
                    Cancel
                  </button>

                  <button
                    onClick={() => setCurrentStep(7)}
                    className="px-6 py-2.5 rounded-xl bg-[#51E2F5] text-slate-950 hover:bg-[#8CF8FF] font-bold text-xs shadow-lg transition-all flex items-center gap-2"
                  >
                    Proceed to Import Confirmation
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 7: TRANSACTION-SAFE CONFIRMATION */}
          {currentStep === 7 && validationSummary && (
            <div className="bg-[#0E1626] border border-[#51E2F5]/30 rounded-2xl p-8 shadow-2xl space-y-6 max-w-2xl mx-auto">
              <div className="text-center space-y-2">
                <div className="p-4 bg-[#51E2F5]/10 text-[#51E2F5] rounded-full w-fit mx-auto border border-[#51E2F5]/30">
                  <ShieldAlert className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-bold font-display text-slate-100">
                  Confirm Enterprise Import Execution
                </h2>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  You are about to import <span className="text-[#51E2F5] font-bold">{validationSummary.valid_records_count} employees</span> into your organization dataset.
                </p>
              </div>

              <div className="bg-[#131F33] p-4 rounded-xl border border-slate-800 space-y-3 text-xs text-slate-300">
                <div className="font-bold text-[#51E2F5] font-display">Execution Guarantees:</div>
                <ul className="space-y-1.5 list-disc list-inside text-slate-400">
                  <li>Atomic PostgreSQL transaction scope with full rollback on error.</li>
                  <li>Automatic creation of new Departments ({validationSummary.new_departments.length}), Teams ({validationSummary.new_teams.length}), and Designations ({validationSummary.new_designations.length}).</li>
                  <li>Two-pass manager ID resolution to construct reporting hierarchy.</li>
                  <li>Audit log entry generated in immutable enterprise audit trail.</li>
                </ul>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setCurrentStep(5)}
                  disabled={isImporting}
                  className="flex-1 py-3 rounded-xl bg-[#131F33] text-slate-300 hover:bg-[#1C2C4E] text-xs font-semibold transition-all"
                >
                  Back to Preview
                </button>

                <button
                  onClick={handleConfirmImport}
                  disabled={isImporting}
                  className="flex-1 py-3 rounded-xl bg-[#51E2F5] text-slate-950 hover:bg-[#8CF8FF] font-bold text-xs shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  {isImporting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Executing Import Transaction...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Execute Transactional Import
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* STEP 8: IMPORT EXECUTION SUMMARY & REPORT */}
          {currentStep === 8 && executionResult && (
            <div className="bg-[#0E1626] border border-emerald-500/40 rounded-2xl p-8 shadow-2xl space-y-6 max-w-2xl mx-auto text-center">
              <div className="p-4 bg-emerald-500/10 text-emerald-400 rounded-full w-fit mx-auto border border-emerald-500/30">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <h2 className="text-2xl font-bold font-display text-slate-100 mb-1">
                  Workforce Import Successfully Executed
                </h2>
                <p className="text-xs text-slate-400">
                  Job ID: <span className="font-mono text-[#51E2F5]">{executionResult.job_id}</span> | Duration: <span className="font-mono text-emerald-400">{executionResult.duration_ms} ms</span>
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 bg-[#131F33] p-4 rounded-xl border border-slate-800">
                <div>
                  <div className="text-[10px] uppercase font-mono text-slate-400">New Employees</div>
                  <div className="text-lg font-bold font-display text-emerald-400">{executionResult.imported_count}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-mono text-slate-400">Updated Records</div>
                  <div className="text-lg font-bold font-display text-blue-400">{executionResult.updated_count}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-mono text-slate-400">Status</div>
                  <div className="text-xs font-bold font-mono text-emerald-400 mt-1">{executionResult.status}</div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={resetWizard}
                  className="flex-1 py-3 rounded-xl bg-[#131F33] text-slate-300 hover:bg-[#1C2C4E] text-xs font-semibold transition-all"
                >
                  Perform Another Import
                </button>

                {onNavigateToEmployees && (
                  <button
                    onClick={onNavigateToEmployees}
                    className="flex-1 py-3 rounded-xl bg-[#51E2F5] text-slate-950 hover:bg-[#8CF8FF] font-bold text-xs shadow-lg transition-all flex items-center justify-center gap-2"
                  >
                    <Users className="w-4 h-4" />
                    View Employee Directory
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
