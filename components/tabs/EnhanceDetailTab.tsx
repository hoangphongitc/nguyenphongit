

import React, { useState } from 'react';
import { ImageModel, ImageQuality, AspectRatio, SimpleGenerationOptions } from '../../types';
import { MODEL_OPTIONS, QUALITY_OPTIONS } from '../../constants';
import { ImageUploader } from '../ImageUploader';
import { Dropdown } from '../Dropdown';
import { Button } from '../Button';
import { generateAndEditImages } from '../../services/geminiService';
import { ModelIcon } from '../icons/ModelIcon';
import { CameraIcon } from '../icons/CameraIcon';
import { ListIcon } from '../icons/ListIcon';

interface TabProps {
    handleApiCall: (apiFunction: () => Promise<any>, setLoading: (loading: boolean) => void, setError: (error: string | null) => void, onSuccess: (result: any) => void) => Promise<void>;
    // FIX: Changed JSX.Element to React.ReactNode to fix "Cannot find namespace 'JSX'" error.
    renderResults: (loading: boolean, err: string | null, images: string[], loadingMessage?: string) => React.ReactNode;
    setSelectedImage: (src: string | null) => void;
    setGeneratedImages: (images: string[]) => void;
    generatedImages: string[];
}

const EnhanceDetailTab: React.FC<TabProps> = ({ handleApiCall, renderResults, setSelectedImage, setGeneratedImages, generatedImages }) => {
    const [referenceImage, setReferenceImage] = useState<File | null>(null);
    const [model, setModel] = useState<ImageModel>(ImageModel.GEMINI_FLASH_IMAGE);
    const [quality, setQuality] = useState<ImageQuality>(ImageQuality.Q_4K);
    const [imageCount, setImageCount] = useState<number>(4);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const handleGenerateClick = () => {
        if (!referenceImage) {
            setError("Vui lòng tải ảnh gốc cần tăng nét.");
            return;
        }
        setGeneratedImages([]);
        setSelectedImage(null);
        
        const mainPrompt = `Hãy tăng cường độ nét và chi tiết cho ảnh này ở mức độ trung thực cao nhất.
Giữ nguyên khuôn mặt, ánh sáng, bố cục, màu sắc.
Khử mờ, giảm nhiễu, tăng độ tương phản cục bộ và tái tạo chi tiết thật như máy ảnh chuyên nghiệp.
Nâng cấp độ phân giải lên mức ${quality}.
Không thay đổi nội dung hay thêm chi tiết mới.
Tạo ra ${imageCount} phiên bản khác nhau với cùng chất lượng cao.`;
        
        const options: SimpleGenerationOptions = {
            referenceImage: referenceImage,
            model: model,
            quality: quality,
            aspectRatio: AspectRatio.SQUARE, // Aspect ratio isn't as relevant for enhancement
            imageCount: Math.max(1, imageCount),
            prompt: mainPrompt,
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
    
    const modelName = MODEL_OPTIONS.find(m => m.value === model)?.label || 'AI';

    return (
        <div className="flex-grow flex p-4 lg:p-6 gap-6">
            <aside className="w-[35%] lg:w-[30%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col space-y-6 overflow-y-auto">
                <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2">Bảng điều khiển</h2>
                <div className="space-y-6">
                    <ImageUploader
                        label="Tải ảnh gốc cần tăng nét"
                        onFileSelect={setReferenceImage}
                        className="h-[200px]"
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Dropdown
                            icon={<ModelIcon />}
                            label="Model AI"
                            options={MODEL_OPTIONS}
                            value={model}
                            onChange={(v) => setModel(v as ImageModel)}
                            disabled={true}
                        />
                        <Dropdown
                            icon={<CameraIcon />}
                            label="Độ phân giải đầu ra"
                            options={QUALITY_OPTIONS}
                            value={quality}
                            onChange={(v) => setQuality(v as ImageQuality)}
                        />
                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
                                <ListIcon />
                                Số lượng ảnh
                            </label>
                            <input
                                type="number"
                                value={imageCount}
                                onChange={(e) => setImageCount(parseInt(e.target.value, 10))}
                                min="1"
                                max="4"
                                className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white"
                            />
                        </div>
                    </div>
                </div>
                <div className="flex-grow"></div>
                <Button onClick={handleGenerateClick} isLoading={isLoading} disabled={!referenceImage}>
                    Tăng Nét Ngay
                </Button>
            </aside>
            <main className="w-[65%] lg:w-[70%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col">
                <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2 mb-4">Kết quả nâng cấp</h2>
                {renderResults(
                    isLoading,
                    error,
                    generatedImages,
                    `Đang xử lý ảnh với ${modelName}...`
                )}
            </main>
        </div>
    );
};

export default EnhanceDetailTab;