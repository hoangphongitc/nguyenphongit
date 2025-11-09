import React, { useEffect, useState } from 'react';

interface ImageModalProps {
  src: string;
  onClose: () => void;
}

export const ImageModal: React.FC<ImageModalProps> = ({ src, onClose }) => {
  const [viewMode, setViewMode] = useState<'fit' | 'actual'>('fit');

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  // Reset view mode to 'fit' when the image source changes
  useEffect(() => {
    setViewMode('fit');
  }, [src]);

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Large image view"
    >
      <div 
        className="relative max-w-4xl w-full max-h-[90vh] bg-slate-800 p-2 rounded-lg shadow-xl flex flex-col"
        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking on the modal content
      >
        {/* Image container that handles scrolling */}
        <div className={`flex-grow relative rounded ${viewMode === 'actual' ? 'overflow-auto' : 'overflow-hidden flex justify-center items-center'}`}>
          <img 
            src={src} 
            alt="Enlarged view" 
            className={`transition-transform duration-300 ease-in-out ${
              viewMode === 'fit' 
              ? 'max-w-full max-h-full object-contain' 
              : 'max-w-none max-h-none'
            }`}
            onDoubleClick={() => setViewMode(prev => prev === 'fit' ? 'actual' : 'fit')}
          />
        </div>
        
        {/* View mode toggle button */}
        <div className="flex justify-center items-center pt-3 pb-1">
          <button
            onClick={() => setViewMode(prev => prev === 'fit' ? 'actual' : 'fit')}
            className="bg-slate-700 hover:bg-slate-600/80 text-slate-200 px-4 py-1.5 rounded-full text-sm font-semibold transition"
            title={viewMode === 'fit' ? 'Xem kích thước thật' : 'Thu nhỏ để vừa màn hình'}
          >
            {viewMode === 'fit' ? 'Kích thước thật (1:1)' : 'Vừa với màn hình'}
          </button>
        </div>
        
        {/* Close button */}
        <button 
          onClick={onClose} 
          className="absolute -top-3 -right-3 bg-red-500 text-white rounded-full h-8 w-8 flex items-center justify-center text-lg font-bold hover:bg-red-600 transition z-10"
          aria-label="Close"
        >
          &times;
        </button>
      </div>
    </div>
  );
};
