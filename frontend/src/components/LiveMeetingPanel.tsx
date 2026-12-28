'use client';

import React, { useState, useEffect } from 'react';
import { load } from '@tauri-apps/plugin-store';
import { ShieldCheck, Plus, Trash2, HelpCircle, CheckCircle2, ListTodo } from 'lucide-react';

export interface LiveMark {
  id: string;
  type: 'question' | 'decision' | 'task';
  text: string;
  assignee?: string;
  timestamp: string;
}

export interface MeetingSetupMeta {
  project: string;
  language: 'en' | 'hi' | 'gu' | 'mixed';
  participants: string;
  consentGiven: boolean;
  consentTimestamp?: string;
}

const STORE_FILE = 'rishv_meetings.json';

export function LiveMeetingPanel({ isRecording }: { isRecording: boolean }) {
  const [meta, setMeta] = useState<MeetingSetupMeta>({
    project: 'General',
    language: 'mixed',
    participants: '',
    consentGiven: false,
  });
  const [marks, setMarks] = useState<LiveMark[]>([]);
  const [markType, setMarkType] = useState<LiveMark['type']>('question');
  const [markText, setMarkText] = useState('');
  const [markAssignee, setMarkAssignee] = useState('');

  useEffect(() => {
    const loadSaved = async () => {
      try {
        const store = await load(STORE_FILE, { autoSave: true });
        const savedMeta = await store.get<MeetingSetupMeta>('current_setup');
        const savedMarks = await store.get<LiveMark[]>('current_marks');
        if (savedMeta) setMeta(savedMeta);
        if (savedMarks) setMarks(savedMarks);
      } catch {
        // Fallback if store unavailable
      }
    };
    loadSaved();
  }, []);

  const persistMeta = async (next: MeetingSetupMeta) => {
    setMeta(next);
    try {
      const store = await load(STORE_FILE, { autoSave: true });
      await store.set('current_setup', next);
      await store.save();
    } catch {
      // ignore
    }
  };

  const persistMarks = async (next: LiveMark[]) => {
    setMarks(next);
    try {
      const store = await load(STORE_FILE, { autoSave: true });
      await store.set('current_marks', next);
      await store.save();
    } catch {
      // ignore
    }
  };

  const handleToggleConsent = (checked: boolean) => {
    persistMeta({
      ...meta,
      consentGiven: checked,
      consentTimestamp: checked ? new Date().toISOString() : undefined,
    });
  };

  const handleAddMark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!markText.trim()) return;
    const next: LiveMark = {
      id: `${Date.now()}`,
      type: markType,
      text: markText.trim(),
      assignee: markType === 'task' && markAssignee.trim() ? markAssignee.trim() : undefined,
      timestamp: new Date().toLocaleTimeString(),
    };
    persistMarks([next, ...marks]);
    setMarkText('');
    setMarkAssignee('');
  };

  const handleDeleteMark = (id: string) => {
    persistMarks(marks.filter((m) => m.id !== id));
  };

  return (
    <div className="w-full max-w-4xl mx-auto mt-4 space-y-4">
      {/* Consent & Meeting Setup */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <ShieldCheck className={`w-4 h-4 ${meta.consentGiven ? 'text-emerald-600' : 'text-amber-500'}`} />
            <span>Physical Meeting Setup &amp; Consent</span>
          </div>
          {isRecording && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
              Recording Active
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Project</label>
            <input
              type="text"
              value={meta.project}
              onChange={(e) => persistMeta({ ...meta, project: e.target.value })}
              placeholder="e.g. Customer Portal"
              className="w-full px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Language</label>
            <select
              value={meta.language}
              onChange={(e) => persistMeta({ ...meta, language: e.target.value as MeetingSetupMeta['language'] })}
              className="w-full px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="mixed">Mixed (EN / HI / GU)</option>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="gu">Gujarati</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Participants</label>
            <input
              type="text"
              value={meta.participants}
              onChange={(e) => persistMeta({ ...meta, participants: e.target.value })}
              placeholder="Rahul, Priya, Amit..."
              className="w-full px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={meta.consentGiven}
            onChange={(e) => handleToggleConsent(e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span>
            All participants have been notified and consented to physical meeting recording
            {meta.consentTimestamp ? ` (logged ${new Date(meta.consentTimestamp).toLocaleTimeString()})` : ''}
          </span>
        </label>
      </div>

      {/* Live Marks: Questions, Decisions, Tasks */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-900">Live Marks (Questions, Decisions &amp; Tasks)</h3>
        <form onSubmit={handleAddMark} className="flex flex-wrap gap-2">
          <select
            value={markType}
            onChange={(e) => setMarkType(e.target.value as LiveMark['type'])}
            className="px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg bg-white"
          >
            <option value="question">Question</option>
            <option value="decision">Decision</option>
            <option value="task">Task</option>
          </select>
          <input
            type="text"
            value={markText}
            onChange={(e) => setMarkText(e.target.value)}
            placeholder="Capture a question, decision, or task..."
            className="flex-1 min-w-[200px] px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {markType === 'task' && (
            <input
              type="text"
              value={markAssignee}
              onChange={(e) => setMarkAssignee(e.target.value)}
              placeholder="Assignee (e.g. Priya)"
              className="w-36 px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        </form>

        {marks.length > 0 && (
          <div className="divide-y divide-gray-100 max-h-48 overflow-y-auto">
            {marks.map((m) => (
              <div key={m.id} className="py-2 flex items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-2 min-w-0">
                  {m.type === 'question' && <HelpCircle className="w-4 h-4 text-indigo-600 shrink-0" />}
                  {m.type === 'decision' && <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />}
                  {m.type === 'task' && <ListTodo className="w-4 h-4 text-emerald-600 shrink-0" />}
                  <span className="text-gray-900 truncate">{m.text}</span>
                  {m.assignee && (
                    <span className="px-2 py-0.5 text-xs rounded-full bg-emerald-50 text-emerald-700 shrink-0">
                      {m.assignee}
                    </span>
                  )}
                  <span className="text-xs text-gray-400 shrink-0">{m.timestamp}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteMark(m.id)}
                  className="text-gray-400 hover:text-red-600 p-1"
                  title="Remove mark"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
