

import React, { useState } from 'react';
import { ImageModel, ImageQuality, AspectRatio, SimpleGenerationOptions, IDPhotoBackgroundColor } from '../../types';
import { MODEL_OPTIONS, QUALITY_OPTIONS, ID_PHOTO_ASPECT_RATIO_OPTIONS, ID_PHOTO_BACKGROUND_COLOR_OPTIONS } from '../../constants';
import { ImageUploader } from '../ImageUploader';
import { Dropdown } from '../Dropdown';
import { Button } from '../Button';
import { generateAndEditImages } from '../../services/geminiService';
import { ModelIcon } from '../icons/ModelIcon';
import { CameraIcon } from '../icons/CameraIcon';
import { AspectRatioIcon } from '../icons/AspectRatioIcon';
import { ListIcon } from '../icons/ListIcon';
import { XCircleIcon } from '../icons/XCircleIcon';

interface TabProps {
    handleApiCall: (apiFunction: () => Promise<any>, setLoading: (loading: boolean) => void, setError: (error: string | null) => void, onSuccess: (result: any) => void) => Promise<void>;
    // FIX: Changed JSX.Element to React.ReactNode to fix "Cannot find namespace 'JSX'" error.
    renderResults: (loading: boolean, err: string | null, images: string[], loadingMessage?: string) => React.ReactNode;
    setSelectedImage: (src: string | null) => void;
    setGeneratedImages: (images: string[]) => void;
    generatedImages: string[];
}

const IdPhotoTab: React.FC<TabProps> = ({ handleApiCall, renderResults, setSelectedImage, setGeneratedImages, generatedImages }) => {
    const [referenceImage, setReferenceImage] = useState<File | null>(null);
    const [model, setModel] = useState<ImageModel>(ImageModel.GEMINI_FLASH_IMAGE);
    const [quality, setQuality] = useState<ImageQuality>(ImageQuality.Q_4K);
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>(AspectRatio.PORTRAIT_3_4);
    const [backgroundColor, setBackgroundColor] = useState<IDPhotoBackgroundColor>(IDPhotoBackgroundColor.WHITE);
    const [imageCount, setImageCount] = useState<number>(4);
    const [prompt, setPrompt] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const handleGenerateClick = () => {
        if (!referenceImage) {
            setError("Vui lòng tải ảnh gốc để tạo ảnh thẻ.");
            return;
        }
        setGeneratedImages([]);
        setSelectedImage(null);
        
        const idPhotoDefaultPrompt = `Adjust this portrait photo into a standard ID photo. The subject should face directly forward with a neutral expression, eyes looking straight at the camera, head upright and centered. Dress the subject in a plain white dress shirt with a visible collar. Use a clean light gray or white background. Ensure even lighting and clear facial visibility, with no shadows or distractions.`;

        const finalPrompt = `**Nhiệm vụ: Tạo ảnh thẻ chuyên nghiệp.**
- Mô tả: ${prompt || idPhotoDefaultPrompt}
- Màu nền: ${backgroundColor}
- Tỷ lệ khung hình BẮT BUỘC: ${aspectRatio}
- Chất lượng ảnh: ${quality}`;
        
        const options: SimpleGenerationOptions = {
            referenceImage: referenceImage,
            model: model,
            quality: quality,
            aspectRatio: aspectRatio,
            imageCount: Math.max(1, imageCount),
            prompt: finalPrompt,
        };
        handleApiCall(
            () => generateAndEditImages(options),
            setIsLoading,
            setError,
            (results) => {
                setGeneratedImages(results);
            }
        );
    };

    return (
        <div className="flex-grow flex p-4 lg:p-6 gap-6">
            <aside className="w-[35%] lg:w-[30%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col space-y-6 overflow-y-auto">
                <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2">Tải ảnh & tuỳ chỉnh ảnh thẻ</h2>
                <div className="space-y-6">
                    <ImageUploader
                        label="📷 Tải ảnh góc / ảnh tham chiếu"
                        onFileSelect={setReferenceImage}
                        className="h-[200px]"
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Dropdown
                            icon={<ModelIcon />}
                            label="🧠 Model tạo ảnh"
                            options={MODEL_OPTIONS}
                            value={model}
                            onChange={(v) => setModel(v as ImageModel)}
                            disabled={true}
                        />
                        <Dropdown
                            icon={<AspectRatioIcon />}
                            label="📐 Kích thước ảnh thẻ"
                            options={ID_PHOTO_ASPECT_RATIO_OPTIONS}
                            value={aspectRatio}
                            onChange={(v) => setAspectRatio(v as AspectRatio)}
                        />
                        <Dropdown
                            label="🎨 Màu nền ảnh"
                            options={ID_PHOTO_BACKGROUND_COLOR_OPTIONS}
                            value={backgroundColor}
                            onChange={(v) => setBackgroundColor(v as IDPhotoBackgroundColor)}
                        />
                            <Dropdown
                            icon={<CameraIcon />}
                            label="💎 Chất lượng ảnh"
                            options={QUALITY_OPTIONS}
                            value={quality}
                            onChange={(v) => setQuality(v as ImageQuality)}
                        />
                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
                                <ListIcon />
                                🔢 Số lượng ảnh
                            </label>
                            <input
                                type="number"
                                value={imageCount}
                                onChange={(e) => setImageCount(parseInt(e.target.value, 10))}
                                min="1"
                                max="8"
                                className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white"
                            />
                        </div>
                    </div>
                </div>
                <div className="flex-grow flex flex-col space-y-2">
                    <div className="flex justify-between items-center">
                        <label className="text-base font-semibold text-slate-300">🧾 Mô tả (Tùy chọn)</label>
                        {prompt.trim() && (
                            <button
                                onClick={() => setPrompt('')}
                                className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-red-400 transition-colors"
                                title="Xóa prompt"
                            >
                                <XCircleIcon className="w-5 h-5" />
                                Xóa
                            </button>
                        )}
                    </div>
                    <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="VD: áo sơ mi trắng, tóc vuốt gọn gàng..."
                        className="w-full flex-grow p-3 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition resize-none text-white placeholder:text-slate-400"
                        rows={6}
                    />
                </div>
                <Button onClick={handleGenerateClick} isLoading={isLoading}>
                    🚀 Tạo Ảnh Thẻ
                </Button>
            </aside>
            <main className="w-[65%] lg:w-[70%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col">
                <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2 mb-4">Kết quả Ảnh Thẻ</h2>
                {renderResults(isLoading, error, generatedImages)}
            </main>
        </div>
    );
};

export default IdPhotoTab;