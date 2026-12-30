'use client';

import React, { useEffect, useState } from 'react';
import { load } from '@tauri-apps/plugin-store';
import { MessageSquare, HelpCircle, CheckCircle2 } from 'lucide-react';
import type { MeetingIntelligenceReport } from '@/types/intelligence';

interface ExtractedQA {
  id: string;
  meetingId: string;
  personName: string;
  question: string;
  solution: string;
}

export default function DiscussionsPage() {
  const [items, setItems] = useState<ExtractedQA[]>([]);

  useEffect(() => {
    const loadAll = async () => {
      try {
        const store = await load('rishv_intelligence.json', { autoSave: true });
        const entries = await store.entries<MeetingIntelligenceReport>();
        const list: ExtractedQA[] = [];
        for (const [, report] of entries) {
          if (!report) continue;
          for (const d of report.discussions ?? []) {
            list.push({
              id: d.id,
              meetingId: report.meetingId,
              personName: d.questionBy || 'Participant',
              question: d.question,
              solution: d.resolution || 'Pending',
            });
          }
          for (const p of report.personBreakdowns ?? []) {
            if (p.questionRaised && p.questionRaised !== 'None') {
              list.push({
                id: p.id,
                meetingId: report.meetingId,
                personName: p.personName,
                question: p.questionRaised,
                solution: p.solutionGiven || 'None',
              });
            }
          }
        }
        setItems(list);
      } catch {
        // ignore
      }
    };
    loadAll();
  }, []);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <MessageSquare className="w-5 h-5 text-indigo-600" />
        <h1 className="text-2xl font-bold text-gray-900">Discussions &amp; Q&amp;A</h1>
      </div>
      <p className="text-sm text-gray-500">
        Questions and solutions extracted across your meetings.
      </p>
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          No extracted discussions yet. Run <strong>Auto-Extract (AI)</strong> inside any meeting.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="p-4 rounded-xl border border-gray-200 bg-white space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                  {item.personName}
                </span>
                <span className="text-xs text-gray-400">{item.meetingId}</span>
              </div>
              <div className="flex items-start gap-2 text-sm text-gray-900">
                <HelpCircle className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                <span>{item.question}</span>
              </div>
              <div className="flex items-start gap-2 text-sm text-gray-600">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <span>{item.solution}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
