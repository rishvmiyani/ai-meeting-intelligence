'use client';

import React, { useEffect, useState } from 'react';
import { load } from '@tauri-apps/plugin-store';
import { ClipboardCheck, Quote } from 'lucide-react';
import type { MeetingIntelligenceReport, TaskItem } from '@/types/intelligence';

const STORE_FILE = 'rishv_intelligence.json';

export default function OrganizerFollowUpPage() {
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [tasks, setTasks] = useState<(TaskItem & { meetingId: string })[]>([]);

  const loadAll = async () => {
    try {
      const store = await load(STORE_FILE, { autoSave: true });
      const entries = await store.entries<MeetingIntelligenceReport>();
      const all: (TaskItem & { meetingId: string })[] = [];
      for (const [, report] of entries) {
        if (report && Array.isArray(report.tasks)) {
          for (const t of report.tasks) {
            all.push({ ...t, meetingId: report.meetingId });
          }
        }
      }
      setTasks(all);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleStatus = async (task: TaskItem & { meetingId: string }) => {
    const nextStatus: TaskItem['status'] =
      task.status === 'completed' ? 'pending' : 'completed';
    try {
      const store = await load(STORE_FILE, { autoSave: true });
      const report = await store.get<MeetingIntelligenceReport>(`report_${task.meetingId}`);
      if (report) {
        report.tasks = report.tasks.map((t) =>
          t.id === task.id ? { ...t, status: nextStatus } : t
        );
        await store.set(`report_${task.meetingId}`, report);
        await store.save();
        await loadAll();
      }
    } catch {
      // ignore
    }
  };

  const filtered = assigneeFilter.trim()
    ? tasks.filter((t) =>
        t.assignee.toLowerCase().includes(assigneeFilter.trim().toLowerCase())
      )
    : tasks;

  const pendingCount = filtered.filter((t) => t.status !== 'completed').length;
  const completedCount = filtered.filter((t) => t.status === 'completed').length;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="w-5 h-5 text-blue-600" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Organizer Follow-Up</h1>
            <p className="text-xs text-gray-500">
              Track all assigned tasks and commitments across meetings in one organizer view.
            </p>
          </div>
        </div>
        <input
          type="text"
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
          placeholder="Filter by assignee (e.g. Priya)..."
          className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg w-64"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-gray-200 bg-white">
          <div className="text-xs font-medium text-gray-500">Total Tracked Tasks</div>
          <div className="mt-1 text-2xl font-bold text-gray-900">{filtered.length}</div>
        </div>
        <div className="p-4 rounded-xl border border-gray-200 bg-white">
          <div className="text-xs font-medium text-gray-500">Pending Follow-Up</div>
          <div className="mt-1 text-2xl font-bold text-amber-600">{pendingCount}</div>
        </div>
        <div className="p-4 rounded-xl border border-gray-200 bg-white">
          <div className="text-xs font-medium text-gray-500">Completed</div>
          <div className="mt-1 text-2xl font-bold text-emerald-600">{completedCount}</div>
        </div>
      </div>

      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
            No tasks tracked yet.
          </div>
        ) : (
          filtered.map((t) => (
            <div key={t.id} className="p-4 rounded-xl border border-gray-200 bg-white flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`font-medium ${t.status === 'completed' ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                    {t.title}
                  </span>
                  <span className="px-2 py-0.5 text-xs rounded-full bg-blue-50 text-blue-700">
                    {t.assignee}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <Quote className="w-3 h-3 shrink-0" />
                  <span className="truncate">&ldquo;{t.evidence.transcriptQuote}&rdquo; ({t.evidence.timestamp})</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleStatus(t)}
                className={`px-3 py-1 rounded-lg text-xs font-medium shrink-0 ${
                  t.status === 'completed'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                }`}
              >
                {t.status === 'completed' ? 'Completed' : 'Mark Done'}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
