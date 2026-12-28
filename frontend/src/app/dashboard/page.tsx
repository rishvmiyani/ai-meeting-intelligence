'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSidebar } from '@/components/Sidebar/SidebarProvider';
import { load } from '@tauri-apps/plugin-store';
import { Calendar, CheckSquare, MessageSquare, Users, BarChart3, Mic } from 'lucide-react';
import type { MeetingIntelligenceReport } from '@/types/intelligence';
import type { SpeakerMapping } from '@/components/SpeakerMappingPanel';

export default function DashboardPage() {
  const router = useRouter();
  const { meetings } = useSidebar();
  const [taskCount, setTaskCount] = useState(0);
  const [discussionCount, setDiscussionCount] = useState(0);
  const [peopleCount, setPeopleCount] = useState(0);

  useEffect(() => {
    const loadMetrics = async () => {
      try {
        const intelStore = await load('rishv_intelligence.json', { autoSave: true });
        const intelEntries = await intelStore.entries<MeetingIntelligenceReport>();
        let tCount = 0;
        let dCount = 0;
        for (const [, report] of intelEntries) {
          if (report) {
            tCount += report.tasks?.length ?? 0;
            dCount += report.discussions?.length ?? 0;
          }
        }
        setTaskCount(tCount);
        setDiscussionCount(dCount);

        const speakerStore = await load('rishv_speakers.json', { autoSave: true });
        const speakerEntries = await speakerStore.entries<SpeakerMapping[]>();
        const unique = new Set<string>();
        for (const [, list] of speakerEntries) {
          if (Array.isArray(list)) {
            for (const s of list) unique.add(s.name.toLowerCase());
          }
        }
        setPeopleCount(unique.size);
      } catch {
        // ignore
      }
    };
    loadMetrics();
  }, []);

  const totalMeetings = meetings?.length ?? 0;
  const recentMeetings = (meetings ?? []).slice(0, 6);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AI Meeting Intelligence — Organizer Dashboard</h1>
          <p className="text-sm text-gray-500">
            Local-first physical meeting intelligence, discussions, decisions, and organizer follow-up.
          </p>
        </div>
        <button
          onClick={() => router.push('/')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          <Mic className="w-4 h-4" />
          New Meeting
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-gray-200 bg-white">
          <div className="flex items-center justify-between text-gray-500 text-xs font-medium">
            <span>Total Meetings</span>
            <Calendar className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-900">{totalMeetings}</div>
          <div className="mt-1 text-xs text-gray-500">Stored locally in SQLite</div>
        </div>

        <button
          onClick={() => router.push('/discussions')}
          className="p-4 rounded-xl border border-gray-200 bg-white text-left hover:border-blue-300 transition-colors"
        >
          <div className="flex items-center justify-between text-gray-500 text-xs font-medium">
            <span>Discussions</span>
            <MessageSquare className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-900">{discussionCount}</div>
          <div className="mt-1 text-xs text-gray-500">Q&amp;A &amp; resolutions</div>
        </button>

        <button
          onClick={() => router.push('/workspace')}
          className="p-4 rounded-xl border border-gray-200 bg-white text-left hover:border-blue-300 transition-colors"
        >
          <div className="flex items-center justify-between text-gray-500 text-xs font-medium">
            <span>Tracked Tasks</span>
            <CheckSquare className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-900">{taskCount}</div>
          <div className="mt-1 text-xs text-gray-500">Open Organizer Follow-Up</div>
        </button>

        <button
          onClick={() => router.push('/people')}
          className="p-4 rounded-xl border border-gray-200 bg-white text-left hover:border-blue-300 transition-colors"
        >
          <div className="flex items-center justify-between text-gray-500 text-xs font-medium">
            <span>Participants</span>
            <Users className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-900">{peopleCount}</div>
          <div className="mt-1 text-xs text-gray-500">Mapped speakers</div>
        </button>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-900">Recent Meetings</h2>
          <button
            onClick={() => router.push('/analytics')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:underline"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            View Analytics
          </button>
        </div>

        {recentMeetings.length === 0 ? (
          <div className="text-sm text-gray-500 py-8 text-center">
            No meetings recorded yet. Click <strong>New Meeting</strong> to start recording.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentMeetings.map((m) => (
              <button
                key={m.id}
                onClick={() => router.push(`/meeting-details?id=${m.id}`)}
                className="w-full py-3 flex items-center justify-between text-left hover:bg-gray-50 px-2 rounded-lg transition-colors"
              >
                <span className="text-sm font-medium text-gray-900 truncate">{m.title}</span>
                <span className="text-xs text-gray-400 ml-4 shrink-0">Open</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
