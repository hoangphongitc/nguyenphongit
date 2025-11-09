import React from 'react';
import { KeyIcon } from './icons/KeyIcon';

interface ApiKeyManagerProps {
  isConnected: boolean;
  onOpen: () => void;
}

export const ApiKeyManager: React.FC<ApiKeyManagerProps> = ({ isConnected, onOpen }) => {
  const statusColor = isConnected ? 'bg-green-600' : 'bg-amber-500';
  const borderColor = isConnected ? 'border-green-600/70' : 'border-amber-500/70';
  const iconColor = isConnected ? 'text-green-500' : 'text-amber-500';
  const focusRingColor = isConnected ? 'focus:ring-green-600' : 'focus:ring-amber-500';

  return (
    <button
      onClick={onOpen}
      className={`absolute top-6 right-6 z-30 p-2 bg-slate-800 border-2 ${borderColor} rounded-full shadow-lg hover:bg-slate-700/80 focus:outline-none focus:ring-2 ${focusRingColor} focus:ring-offset-2 focus:ring-offset-slate-900 transition-all duration-300 group`}
      aria-label="Quản lý API Key"
      title="Quản lý API Key"
    >
      <KeyIcon className={`w-5 h-5 ${iconColor} transition-all duration-300 group-hover:scale-110`} />
      <span className={`absolute top-0.5 right-0.5 block h-2.5 w-2.5 rounded-full ${statusColor} border-2 border-slate-800`} />
    </button>
  );
};
