import React, { useState, useRef, useCallback, useEffect } from 'react';
import { UploadIcon } from './icons/UploadIcon';
import type { UploadedImage } from '../types';
import { PlusCircleIcon } from './icons/PlusCircleIcon';
import { XCircleIcon } from './icons/XCircleIcon';

interface MultiImageUploaderProps {
  label: string;
  onFilesSelect: (files: File[]) => void;
  className?: string;
  key?: string; // Allow key prop to reset component state
}

export const MultiImageUploader: React.FC<MultiImageUploaderProps> = ({ label, onFilesSelect, className, key }) => {
  const [images, setImages] = useState<UploadedImage[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Reset state when the key prop changes.
    // This was previously bugged, causing a reset whenever the `onFilesSelect`
    // function reference changed. It now correctly only depends on the `key` prop.
    setImages([]);
    onFilesSelect([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);


  useEffect(() => {
    // Cleanup object URLs on unmount
    return () => {
      images.forEach(image => URL.revokeObjectURL(image.preview));
    };
  }, [images]);

  const handleFiles = useCallback((files: FileList | File[] | null) => {
    if (files && files.length > 0) {
      const newImages = Array.from(files).map(file => ({
        file: file,
        preview: URL.createObjectURL(file),
      }));
      setImages(prevImages => {
        // Cleanup old previews before updating state to prevent memory leaks if component re-renders often
        const updatedImagesState = [...prevImages, ...newImages];
        const updatedFiles = updatedImagesState.map(img => img.file);
        onFilesSelect(updatedFiles);
        return updatedImagesState;
      });
    }
  }, [onFilesSelect]);

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(event.target.files);
    if(fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  }, [handleFiles]);

  const handleRemoveImage = useCallback((e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    setImages(prevImages => {
      const imageToRemove = prevImages[index];
      URL.revokeObjectURL(imageToRemove.preview);
      const updatedImages = prevImages.filter((_, i) => i !== index);
      onFilesSelect(updatedImages.map(img => img.file));
      return updatedImages;
    });
  }, [onFilesSelect]);

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
  }, []);
  
  const handleDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    handleFiles(event.dataTransfer.files);
  }, [handleFiles]);
  
  const handlePaste = useCallback(async (event: React.ClipboardEvent) => {
    const items = event.clipboardData.items;
    const imageFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
        if (items[i].kind === 'file' && items[i].type.startsWith('image/')) {
            const file = items[i].getAsFile();
            if (file) {
                // Create a new file with a more descriptive name
                const timestamp = new Date().getTime();
                const fileExtension = file.type.split('/')[1] || 'png';
                const newFile = new File([file], `pasted-image-${timestamp}.${fileExtension}`, { type: file.type });
                imageFiles.push(newFile);
            }
        }
    }
    if (imageFiles.length > 0) {
        event.preventDefault();
        event.stopPropagation();
        handleFiles(imageFiles);
    }
  }, [handleFiles]);

  return (
    <div
      className={`relative border-2 border-dashed border-slate-600 rounded-lg group bg-slate-700/50 flex flex-col justify-center items-center overflow-hidden p-4 ${className} focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/50`}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onPaste={handlePaste}
      tabIndex={0} // Make div focusable for paste event
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/png, image/jpeg, image/webp"
        multiple
      />
      {images.length > 0 ? (
        <div className="w-full h-full">
            <div className="grid grid-cols-3 gap-3">
                 {images.map((image, index) => (
                    <div key={`${image.file.name}-${index}`} className="relative group/item aspect-square">
                        <img src={image.preview} alt={`Preview ${index + 1}`} className="w-full h-full object-cover rounded-md" />
                        <div className="absolute top-1 left-1 bg-black/70 text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full pointer-events-none z-10">
                            {index + 1}
                        </div>
                        <div 
                            className="absolute inset-0 bg-black/60 opacity-0 group-hover/item:opacity-100 transition-opacity flex items-center justify-center rounded-md cursor-pointer"
                            onClick={(e) => handleRemoveImage(e, index)}
                             aria-label={`Remove image ${index + 1}`}
                        >
                            <XCircleIcon className="w-8 h-8 text-red-500" />
                        </div>
                    </div>
                ))}
                 <button
                    onClick={handleClick}
                    className="flex flex-col items-center justify-center aspect-square bg-slate-800/50 hover:bg-slate-800/80 rounded-md text-slate-400 hover:text-sky-400 transition-colors"
                    aria-label="Add more images"
                >
                    <PlusCircleIcon className="w-10 h-10" />
                    <span className="text-xs mt-1">Thêm ảnh</span>
                </button>
            </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center text-slate-400 text-center py-8 cursor-pointer" onClick={handleClick}>
            <UploadIcon className={`w-10 h-10 mb-3`} />
            {label && <span className="text-sm font-medium">{label}</span>}
        </div>
      )}
    </div>
  );
};