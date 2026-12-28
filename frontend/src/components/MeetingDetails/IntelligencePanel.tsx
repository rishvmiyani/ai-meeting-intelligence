'use client';

import React, { useEffect, useState } from 'react';
import { load } from '@tauri-apps/plugin-store';
import {
  CheckCircle2,
  Download,
  FileCheck2,
  HelpCircle,
  ListTodo,
  Plus,
  Quote,
  Sparkles,
} from 'lucide-react';
import type {
  DiscussionItem,
  MeetingIntelligenceReport,
  TaskItem,
} from '@/types/intelligence';

const STORE_FILE = 'rishv_intelligence.json';

export function IntelligencePanel({
  meetingId,
  transcriptText,
}: {
  meetingId: string;
  transcriptText?: string;
}) {
  const [report, setReport] = useState<MeetingIntelligenceReport>({
    meetingId,
    discussions: [],
    decisions: [],
    tasks: [],
  });
  const [taskTitle, setTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskQuote, setTaskQuote] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);

  useEffect(() => {
    if (!meetingId) return;
    const loadReport = async () => {
      try {
        const store = await load(STORE_FILE, { autoSave: true });
        const saved = await store.get<MeetingIntelligenceReport>(`report_${meetingId}`);
        if (saved) setReport(saved);
      } catch {
        // ignore
      }
    };
    loadReport();
  }, [meetingId]);

  const persist = async (next: MeetingIntelligenceReport) => {
    setReport(next);
    try {
      const store = await load(STORE_FILE, { autoSave: true });
      await store.set(`report_${meetingId}`, next);
      await store.save();
    } catch {
      // ignore
    }
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !taskAssignee.trim()) return;
    const item: TaskItem = {
      id: `${Date.now()}`,
      title: taskTitle.trim(),
      assignee: taskAssignee.trim(),
      status: 'pending',
      approvalStatus: 'ai_draft',
      evidence: {
        transcriptQuote: taskQuote.trim() || 'Added during meeting review',
        timestamp: new Date().toLocaleTimeString(),
      },
    };
    persist({ ...report, tasks: [item, ...report.tasks] });
    setTaskTitle('');
    setTaskAssignee('');
    setTaskQuote('');
  };

  const handleApproveTask = (id: string) => {
    persist({
      ...report,
      tasks: report.tasks.map((t) =>
        t.id === id ? { ...t, approvalStatus: 'human_approved' } : t
      ),
    });
  };

  const handleAutoExtract = async () => {
    setIsExtracting(true);
    setExtractError(null);
    try {
      const vpStore = await load('rishv_voiceprints.json', { autoSave: true });
      const enrolled = (await vpStore.get<{ name: string; role: string }[]>('enrolled_people')) ?? [];
      const res = await fetch('http://127.0.0.1:8100/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          meeting_id: meetingId,
          transcript_text:
            (transcriptText && transcriptText.trim()) ||
            report.tasks.map((t) => t.evidence.transcriptQuote).join('\n') ||
            'Meeting transcript',
          enrolled_people: enrolled,
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        setExtractError(data.error || 'AI worker returned an error');
        return;
      }
      const nextBreakdowns = (data.personBreakdowns || []).map((p: any, idx: number) => ({
        id: `${Date.now()}-${idx}`,
        personName: p.personName || 'Unknown',
        role: p.role,
        questionRaised: p.questionRaised || 'None',
        solutionGiven: p.solutionGiven || 'None',
        taskAssigned: p.taskAssigned || 'None',
      }));
      const nextTasks = (data.tasks || []).map((t: any, idx: number) => ({
        id: `${Date.now()}-t-${idx}`,
        title: t.title || 'Untitled Task',
        assignee: t.assignee || 'Unassigned',
        status: 'pending' as const,
        approvalStatus: 'ai_draft' as const,
        evidence: {
          transcriptQuote: t.transcriptQuote || 'Auto-extracted',
          timestamp: t.timestamp || '00:00',
        },
      }));
      await persist({
        ...report,
        personBreakdowns: nextBreakdowns,
        tasks: nextTasks,
      });
      setSelectedPersonId(null);
    } catch (err: any) {
      setExtractError(err?.message || 'AI worker not running on http://127.0.0.1:8100');
    } finally {
      setIsExtracting(false);
    }
  };

  const handlePublishReport = () => {
    persist({
      ...report,
      publishedAt: new Date().toISOString(),
    });
  };

  const handleExportMarkdown = () => {
    const lines = [
      `# Meeting Intelligence Report (${meetingId})`,
      `Published: ${report.publishedAt ?? 'Draft'}`,
      '',
      `## Discussions (${report.discussions.length})`,
      ...report.discussions.map(
        (d: DiscussionItem) =>
          `- **${d.topic}** (${d.status}, ${d.approvalStatus}): ${d.question} — Evidence: "${d.evidence.transcriptQuote}" (${d.evidence.timestamp})`
      ),
      '',
      `## Tasks (${report.tasks.length})`,
      ...report.tasks.map(
        (t) =>
          `- [${t.status}] **${t.title}** → ${t.assignee} (${t.approvalStatus}) — Evidence: "${t.evidence.transcriptQuote}" (${t.evidence.timestamp})`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rishv-report-${meetingId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-4 mt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-blue-600" />
          <h3 className="text-sm font-semibold text-gray-900">
            Structured Intelligence &amp; Evidence
          </h3>
          {report.publishedAt ? (
            <span className="px-2 py-0.5 text-xs rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Published
            </span>
          ) : (
            <span className="px-2 py-0.5 text-xs rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              AI Draft
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAutoExtract}
            disabled={isExtracting}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {isExtracting ? 'Extracting...' : 'Auto-Extract (AI)'}
          </button>
          <button
            type="button"
            onClick={handlePublishReport}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Approve &amp; Publish
          </button>
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-700 text-xs font-medium hover:bg-gray-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export MD
          </button>
        </div>
      </div>

      {extractError && (
        <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {extractError}
        </div>
      )}

      {/* Add Evidence-Linked Task */}
      <form onSubmit={handleAddTask} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input
          type="text"
          value={taskTitle}
          onChange={(e) => setTaskTitle(e.target.value)}
          placeholder="Task title..."
          className="px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg"
        />
        <input
          type="text"
          value={taskAssignee}
          onChange={(e) => setTaskAssignee(e.target.value)}
          placeholder="Assignee (e.g. Priya)"
          className="px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg"
        />
        <input
          type="text"
          value={taskQuote}
          onChange={(e) => setTaskQuote(e.target.value)}
          placeholder="Transcript evidence quote..."
          className="px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          Add Task
        </button>
      </form>

      {/* Tasks List with Evidence */}
      <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
        {report.tasks.length === 0 ? (
          <div className="text-xs text-gray-500 py-3 text-center">
            No structured tasks yet. Add an evidence-linked task above.
          </div>
        ) : (
          report.tasks.map((t) => (
            <div
              key={t.id}
              className="p-3 rounded-lg border border-gray-100 bg-gray-50 flex items-start justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <ListTodo className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-sm font-medium text-gray-900">{t.title}</span>
                  <span className="px-2 py-0.5 text-xs rounded-full bg-blue-50 text-blue-700">
                    {t.assignee}
                  </span>
                  <span
                    className={`px-2 py-0.5 text-xs rounded-full ${
                      t.approvalStatus === 'human_approved'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {t.approvalStatus === 'human_approved' ? 'Approved' : 'AI Draft'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <Quote className="w-3 h-3 shrink-0" />
                  <span className="truncate">&ldquo;{t.evidence.transcriptQuote}&rdquo;</span>
                  <span className="shrink-0">({t.evidence.timestamp})</span>
                </div>
              </div>
              {t.approvalStatus !== 'human_approved' && (
                <button
                  type="button"
                  onClick={() => handleApproveTask(t.id)}
                  className="px-2.5 py-1 text-xs font-medium rounded-md bg-emerald-600 text-white hover:bg-emerald-700 shrink-0"
                >
                  Approve
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {/* Per-Person 3-Point Breakdown */}
      <div className="pt-3 border-t border-gray-100 space-y-3">
        <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
          Per-Person 3-Point Breakdown (Question · Solution · Task)
        </h4>
        {(!report.personBreakdowns || report.personBreakdowns.length === 0) ? (
          <div className="text-xs text-gray-500 py-2">
            No per-person breakdown generated yet for this meeting.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {report.personBreakdowns.map((p) => {
                const active = (selectedPersonId ?? report.personBreakdowns?.[0]?.id) === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPersonId(p.id)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {p.personName} {p.role ? `(${p.role})` : ''}
                  </button>
                );
              })}
            </div>
            {(() => {
              const activePerson =
                report.personBreakdowns.find((p) => p.id === selectedPersonId) ??
                report.personBreakdowns[0];
              if (!activePerson) return null;
              return (
                <div className="p-3.5 rounded-lg border border-gray-200 bg-gray-50 space-y-2 text-xs">
                  <div className="font-semibold text-sm text-gray-900">
                    {activePerson.personName} {activePerson.role ? `(${activePerson.role})` : ''}
                  </div>
                  <div><strong>1. Question:</strong> {activePerson.questionRaised}</div>
                  <div><strong>2. Solution:</strong> {activePerson.solutionGiven}</div>
                  <div><strong>3. Task:</strong> {activePerson.taskAssigned}</div>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Discussions summary */}
      {report.discussions.length > 0 && (
        <div className="pt-2 border-t border-gray-100 space-y-2">
          {report.discussions.map((d) => (
            <div key={d.id} className="flex items-center gap-2 text-xs text-gray-700">
              <HelpCircle className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span className="font-medium">{d.topic}:</span>
              <span className="truncate">{d.question}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
