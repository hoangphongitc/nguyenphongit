import { VideoTask } from '../types';
import { VIDEO_INPUT_TYPE_OPTIONS } from '../constants';

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const base64String = reader.result.split(',')[1];
        resolve(base64String);
      } else {
        reject(new Error('Failed to read file as string'));
      }
    };
    reader.onerror = (error) => reject(error);
  });
};

export const dataUrlToFile = async (dataUrl: string, filename: string, mimeType?: string): Promise<File> => {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    // Use provided mimeType or fallback to blob's type
    const finalMimeType = mimeType || blob.type;
    return new File([blob], filename, { type: finalMimeType });
};

const downloadFile = async (url: string, filename: string) => {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Network response was not ok: ${response.statusText}`);
        }
        const blob = await response.blob();
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
    } catch (error) {
        console.error(`Failed to download ${filename}:`, error);
        // Fallback for cases where direct download fails (e.g. sandboxed environments)
        window.open(url, '_blank');
    }
};

export const getDownloadFilename = (task: VideoTask, index: number): string => {
    const now = new Date();
    // Format: YYYYMMDD_HHMMSS
    const timestamp = `${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}_${now.getHours().toString().padStart(2, '0')}${now.getMinutes().toString().padStart(2, '0')}${now.getSeconds().toString().padStart(2, '0')}`;

    let baseName: string;
    if (task.sceneNumber) {
        baseName = `canh_${String(task.sceneNumber).padStart(2, '0')}`;
    } else {
        const inputTypeLabel = VIDEO_INPUT_TYPE_OPTIONS.find(o => o.value === task.inputType)?.label || task.inputType;
        // Sanitize label for filename: "Từ văn bản" -> "Tu_van_ban"
        baseName = inputTypeLabel
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // remove accents
            .replace(/đ/g, "d").replace(/Đ/g, "D") // handle 'đ'
            .replace(/[^a-zA-Z0-9\s]/g, '') // remove special chars
            .trim()
            .replace(/\s+/g, '_'); // replace spaces with underscores
    }

    const videoIndex = task.videoUrls.length > 1 ? `_${index + 1}` : '';

    return `${timestamp}_${baseName}${videoIndex}.mp4`;
};


export const downloadImage = async (url: string, filename: string) => {
    await downloadFile(url, filename);
};

export const downloadAllImages = async (urls: string[]) => {
    for (let i = 0; i < urls.length; i++) {
        await downloadImage(urls[i], `generated-image-${i + 1}.jpg`);
         // Add a small delay between downloads to prevent browser blocking
        if (i < urls.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 300));
        }
    }
};

export const downloadAllVideos = async (videoTasks: VideoTask[]) => {
    const allUrls = videoTasks.flatMap(task => 
        task.videoUrls.map((url, index) => ({
            url,
            filename: getDownloadFilename(task, index)
        }))
    );

    for (let i = 0; i < allUrls.length; i++) {
        const { url, filename } = allUrls[i];
        await downloadFile(url, filename);
        if (i < allUrls.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 500));
        }
    }
};