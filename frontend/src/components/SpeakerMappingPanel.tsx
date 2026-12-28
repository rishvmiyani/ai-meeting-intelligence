'use client';

import React, { useState, useEffect } from 'react';
import { load } from '@tauri-apps/plugin-store';
import { Users, Plus, Trash2 } from 'lucide-react';

export interface SpeakerMapping {
  label: string;
  name: string;
  role?: string;
}

const SPEAKERS_STORE = 'rishv_speakers.json';

export function SpeakerMappingPanel({ meetingId }: { meetingId: string }) {
  const [mappings, setMappings] = useState<SpeakerMapping[]>([]);
  const [label, setLabel] = useState('Speaker 1');
  const [name, setName] = useState('');
  const [role, setRole] = useState('');

  useEffect(() => {
    if (!meetingId) return;
    const loadMappings = async () => {
      try {
        const store = await load(SPEAKERS_STORE, { autoSave: true });
        const saved = await store.get<SpeakerMapping[]>(`meeting_${meetingId}`);
        if (saved) setMappings(saved);
      } catch {
        // ignore
      }
    };
    loadMappings();
  }, [meetingId]);

  const persist = async (next: SpeakerMapping[]) => {
    setMappings(next);
    try {
      const store = await load(SPEAKERS_STORE, { autoSave: true });
      await store.set(`meeting_${meetingId}`, next);
      await store.save();
    } catch {
      // ignore
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !name.trim()) return;
    const filtered = mappings.filter((m) => m.label !== label.trim());
    const next = [...filtered, { label: label.trim(), name: name.trim(), role: role.trim() || undefined }];
    persist(next);
    setLabel(`Speaker ${next.length + 1}`);
    setName('');
    setRole('');
  };

  const handleRemove = (lbl: string) => {
    persist(mappings.filter((m) => m.label !== lbl));
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3 mb-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
        <Users className="w-4 h-4 text-amber-600" />
        <span>Speaker-to-Person Mapping</span>
      </div>

      <form onSubmit={handleAdd} className="flex flex-wrap gap-2">
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Speaker 1"
          className="w-32 px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg"
        />
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Person name (e.g. Rahul)"
          className="flex-1 min-w-[160px] px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg"
        />
        <input
          type="text"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder="Role (optional)"
          className="w-36 px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          Map
        </button>
      </form>

      {mappings.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {mappings.map((m) => (
            <span
              key={m.label}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-amber-50 text-amber-800 border border-amber-200"
            >
              <strong>{m.label}</strong> → {m.name}
              {m.role ? ` (${m.role})` : ''}
              <button
                type="button"
                onClick={() => handleRemove(m.label)}
                className="text-amber-600 hover:text-red-600 ml-1"
                title="Remove mapping"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
