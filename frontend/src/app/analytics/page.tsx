'use client';

import React from 'react';
import { useSidebar } from '@/components/Sidebar/SidebarProvider';
import { BarChart3 } from 'lucide-react';

export default function AnalyticsPage() {
  const { meetings } = useSidebar();
  const totalMeetings = meetings?.length ?? 0;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <BarChart3 className="w-5 h-5 text-blue-600" />
        <h1 className="text-2xl font-bold text-gray-900">Meeting Analytics</h1>
      </div>
      <p className="text-sm text-gray-500">
        Local meeting metrics from your SQLite database.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-gray-200 bg-white">
          <div className="text-xs font-medium text-gray-500">Recorded Meetings</div>
          <div className="mt-2 text-2xl font-bold text-gray-900">{totalMeetings}</div>
        </div>
        <div className="p-4 rounded-xl border border-gray-200 bg-white">
          <div className="text-xs font-medium text-gray-500">Approved Decisions</div>
          <div className="mt-2 text-2xl font-bold text-gray-900">0</div>
        </div>
        <div className="p-4 rounded-xl border border-gray-200 bg-white">
          <div className="text-xs font-medium text-gray-500">Task Completion Rate</div>
          <div className="mt-2 text-2xl font-bold text-gray-900">—</div>
        </div>
      </div>
    </div>
  );
}
