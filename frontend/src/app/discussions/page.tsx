'use client';

import React from 'react';
import { MessageSquare } from 'lucide-react';

export default function DiscussionsPage() {
  return (
    <div className="p-6 max-w-5xl mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <MessageSquare className="w-5 h-5 text-indigo-600" />
        <h1 className="text-2xl font-bold text-gray-900">Discussions &amp; Q&amp;A</h1>
      </div>
      <p className="text-sm text-gray-500">
        Structured questions, answers, problems, root causes, and resolutions linked to transcript evidence.
      </p>
      <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
        No extracted discussions yet. Structured discussion extraction will be enabled in Phase 6.
      </div>
    </div>
  );
}
