'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSidebar } from '@/components/Sidebar/SidebarProvider';
import { load } from '@tauri-apps/plugin-store';
import { Search } from 'lucide-react';
import type { MeetingIntelligenceReport, TaskItem } from '@/types/intelligence';

export default function CrossMeetingSearchPage() {
  const router = useRouter();
  const { meetings } = useSidebar();
  const [query, setQuery] = useState('');
  const [tasks, setTasks] = useState<(TaskItem & { meetingId: string })[]>([]);

  useEffect(() => {
    const loadAll = async () => {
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
    loadAll();
  }, []);

  const q = query.trim().toLowerCase();
  const matchedMeetings = q
    ? (meetings ?? []).filter((m) => m.title.toLowerCase().includes(q))
    : [];
  const matchedTasks = q
    ? tasks.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.assignee.toLowerCase().includes(q) ||
          t.evidence.transcriptQuote.toLowerCase().includes(q)
      )
    : [];

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">
      <div className="flex items-center gap-2">
        <Search className="w-5 h-5 text-blue-600" />
        <h1 className="text-2xl font-bold text-gray-900">Cross-Meeting Search</h1>
      </div>

      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search across meetings, tasks, assignees, and transcript quotes..."
        className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      {q && (
        <div className="space-y-4">
          <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-2">
            <h2 className="text-sm font-semibold text-gray-900">
              Meetings ({matchedMeetings.length})
            </h2>
            {matchedMeetings.map((m) => (
              <button
                key={m.id}
                onClick={() => router.push(`/meeting-details?id=${m.id}`)}
                className="w-full text-left py-2 px-2 rounded-lg hover:bg-gray-50 text-sm text-gray-800"
              >
                {m.title}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-2">
            <h2 className="text-sm font-semibold text-gray-900">
              Tasks &amp; Evidence ({matchedTasks.length})
            </h2>
            {matchedTasks.map((t) => (
              <div key={t.id} className="py-2 text-sm text-gray-800 border-b border-gray-100 last:border-0">
                <span className="font-medium">{t.title}</span> — {t.assignee}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
