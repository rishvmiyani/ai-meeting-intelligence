'use client';

import React, { useEffect, useState } from 'react';
import { load } from '@tauri-apps/plugin-store';
import { CheckSquare, Quote } from 'lucide-react';
import type { MeetingIntelligenceReport, TaskItem } from '@/types/intelligence';

export default function TasksPage() {
  const [tasks, setTasks] = useState<(TaskItem & { meetingId: string })[]>([]);

  useEffect(() => {
    const loadTasks = async () => {
      try {
        const store = await load('rishv_intelligence.json', { autoSave: true });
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
    loadTasks();
  }, []);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <CheckSquare className="w-5 h-5 text-emerald-600" />
        <h1 className="text-2xl font-bold text-gray-900">Tasks &amp; Action Items</h1>
      </div>
      <p className="text-sm text-gray-500">
        Accountable tasks with assignees, approval status, and transcript evidence.
      </p>
      {tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          No tasks yet. Open any meeting in <strong>Meeting Details</strong> to add or approve evidence-linked tasks.
        </div>
      ) : (
        <div className="space-y-2">
          {tasks.map((t) => (
            <div key={t.id} className="p-4 rounded-xl border border-gray-200 bg-white space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-medium text-gray-900">{t.title}</span>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 text-xs rounded-full bg-blue-50 text-blue-700">{t.assignee}</span>
                  <span className={`px-2 py-0.5 text-xs rounded-full ${t.approvalStatus === 'human_approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                    {t.approvalStatus === 'human_approved' ? 'Approved' : 'AI Draft'}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <Quote className="w-3 h-3" />
                <span>&ldquo;{t.evidence.transcriptQuote}&rdquo; ({t.evidence.timestamp})</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
