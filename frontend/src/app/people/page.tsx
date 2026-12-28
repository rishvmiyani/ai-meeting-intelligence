'use client';

import React, { useEffect, useState, useRef } from 'react';
import { load } from '@tauri-apps/plugin-store';
import { Users, Mic, Square, Plus, Trash2, CheckCircle2 } from 'lucide-react';

export interface EnrolledPerson {
  id: string;
  name: string;
  role: string;
  enrolledAt: string;
  sampleDurationSec: number;
}

const VOICEPRINTS_STORE = 'rishv_voiceprints.json';

export default function PeoplePage() {
  const [people, setPeople] = useState<EnrolledPerson[]>([]);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const loadAll = async () => {
      try {
        const store = await load(VOICEPRINTS_STORE, { autoSave: true });
        const saved = await store.get<EnrolledPerson[]>('enrolled_people');
        if (saved) setPeople(saved);
      } catch {
        // ignore
      }
    };
    loadAll();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const persist = async (next: EnrolledPerson[]) => {
    setPeople(next);
    try {
      const store = await load(VOICEPRINTS_STORE, { autoSave: true });
      await store.set('enrolled_people', next);
      await store.save();
    } catch {
      // ignore
    }
  };

  const toggleRecord = () => {
    if (isRecording) {
      if (timerRef.current) clearInterval(timerRef.current);
      setIsRecording(false);
    } else {
      setRecordSec(0);
      setIsRecording(true);
      timerRef.current = setInterval(() => {
        setRecordSec((s) => s + 1);
      }, 1000);
    }
  };

  const handleEnroll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const entry: EnrolledPerson = {
      id: `${Date.now()}`,
      name: name.trim(),
      role: role.trim() || 'Team Member',
      enrolledAt: new Date().toISOString(),
      sampleDurationSec: recordSec || 60,
    };
    persist([entry, ...people]);
    setName('');
    setRole('');
    setRecordSec(0);
    if (isRecording) toggleRecord();
  };

  const handleRemove = (id: string) => {
    persist(people.filter((p) => p.id !== id));
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-2">
        <Users className="w-5 h-5 text-amber-600" />
        <div>
          <h1 className="text-2xl font-bold text-gray-900">People &amp; Voice Enrollment</h1>
          <p className="text-sm text-gray-500">
            Enroll each team member once (~1 min voice sample) so meetings automatically identify who spoke.
          </p>
        </div>
      </div>

      <form onSubmit={handleEnroll} className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
        <h2 className="text-sm font-semibold text-gray-900">Enroll Team Member</h2>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name (e.g. Rahul)"
            className="flex-1 min-w-[160px] px-3 py-1.5 text-sm border border-gray-200 rounded-lg"
          />
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Role (e.g. Project Manager)"
            className="flex-1 min-w-[160px] px-3 py-1.5 text-sm border border-gray-200 rounded-lg"
          />
          <button
            type="button"
            onClick={toggleRecord}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium ${
              isRecording
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
            }`}
          >
            {isRecording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            {isRecording ? `Stop (${recordSec}s)` : 'Record Voice Sample'}
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            Enroll
          </button>
        </div>
      </form>

      {people.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          No team members enrolled yet. Add your team above.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {people.map((p) => (
            <div key={p.id} className="p-4 rounded-xl border border-gray-200 bg-white flex items-start justify-between">
              <div>
                <div className="flex items-center gap-1.5 font-semibold text-gray-900">
                  <span>{p.name}</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div className="text-xs text-gray-500 mt-0.5">{p.role}</div>
                <div className="text-xs text-gray-400 mt-1">Voiceprint: {p.sampleDurationSec}s</div>
              </div>
              <button
                type="button"
                onClick={() => handleRemove(p.id)}
                className="text-gray-400 hover:text-red-600 p-1"
                title="Remove"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
