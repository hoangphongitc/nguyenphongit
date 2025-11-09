import React from 'react';
import { BellIcon } from './icons/BellIcon';

interface UpdateNotificationProps {
  newModels: { value: string; label: string; }[];
  onDismiss: () => void;
}

export const UpdateNotification: React.FC<UpdateNotificationProps> = ({ newModels, onDismiss }) => {
  return (
    <div className="bg-gradient-to-r from-sky-500 to-indigo-600 text-white text-sm font-semibold py-3 px-6 shadow-lg flex items-center justify-between animate-slide-down">
      <div className="flex items-center gap-4">
        <BellIcon className="w-6 h-6 flex-shrink-0" />
        <p>
          Cập nhật mới! Các model video sau đã được thêm vào: 
          <span className="font-bold ml-2">
            {newModels.map(model => model.label).join(', ')}
          </span>
        </p>
      </div>
      <button 
        onClick={onDismiss} 
        className="text-white hover:bg-white/20 rounded-full p-1 transition-colors"
        aria-label="Đóng thông báo"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
        </svg>
      </button>
      <style>{`
        @keyframes slide-down {
          from { opacity: 0; transform: translateY(-100%); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-down {
          animation: slide-down 0.5s ease-out forwards;
        }
      `}</style>
    </div>
  );
};