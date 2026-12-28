'use client';

import React, { createContext, useContext } from 'react';
import { UpdateInfo } from '@/services/updateService';

interface UpdateCheckContextType {
  updateInfo: UpdateInfo | null;
  isChecking: boolean;
  checkForUpdates: (force?: boolean) => Promise<void>;
  showUpdateDialog: () => void;
}

const UpdateCheckContext = createContext<UpdateCheckContextType | undefined>(undefined);

/**
 * Upstream Meetily auto-updater is disabled in Rishv AI.
 * Preserves UpdateCheckContext shape for existing consumers without network calls.
 */
export function UpdateCheckProvider({ children }: { children: React.ReactNode }) {
  const value: UpdateCheckContextType = {
    updateInfo: null,
    isChecking: false,
    checkForUpdates: async () => {},
    showUpdateDialog: () => {},
  };

  return (
    <UpdateCheckContext.Provider value={value}>
      {children}
    </UpdateCheckContext.Provider>
  );
}

export function useUpdateCheckContext() {
  const context = useContext(UpdateCheckContext);
  if (context === undefined) {
    throw new Error('useUpdateCheckContext must be used within an UpdateCheckProvider');
  }
  return context;
}
