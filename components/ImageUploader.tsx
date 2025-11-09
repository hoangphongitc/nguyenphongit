
import React, { useState, useRef, useCallback } from 'react';
import { UploadIcon } from './icons/UploadIcon';
import type { UploadedImage } from '../types';

interface ImageUploaderProps {
  label: string;
  onFileSelect: (file: File | null) => void;
  className?: string;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ label, onFileSelect, className }) => {
  const [image, setImage] = useState<UploadedImage | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const newImage = {
        file: file,
        preview: URL.createObjectURL(file),
      };
      setImage(newImage);
      onFileSelect(file);
    }
  }, [onFileSelect]);

  const handleRemoveImage = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (image) {
        URL.revokeObjectURL(image.preview);
    }
    setImage(null);
    onFileSelect(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [image, onFileSelect]);

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  return (
    <div
      className={`relative border-2 border-dashed border-slate-600 rounded-lg cursor-pointer hover:border-sky-500 transition-colors duration-200 group bg-slate-700/50 flex flex-col justify-center items-center overflow-hidden ${image ? '' : 'p-4'} ${className}`}
      onClick={handleClick}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/png, image/jpeg, image/webp"
      />
      {image ? (
        <>
          <img src={image.preview} alt="Preview" className="w-full h-full object-cover" />
           <button
            onClick={handleRemoveImage}
            className="absolute top-1 right-1 bg-red-500 text-white rounded-full h-5 w-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity z-10"
            aria-label="Remove image"
           >
            &times;
           </button>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center text-slate-400 text-center">
            <UploadIcon className={`w-8 h-8 ${label ? 'mb-2' : ''}`} />
            {label && <span className="text-xs font-medium">{label}</span>}
        </div>
      )}
    </div>
  );
};
