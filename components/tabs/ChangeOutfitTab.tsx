

import React, { useState } from 'react';
import { ImageModel, ImageQuality, MultiModalGenerationOptions } from '../../types';
import { MODEL_OPTIONS, QUALITY_OPTIONS } from '../../constants';
import { ImageUploader } from '../ImageUploader';
import { Dropdown } from '../Dropdown';
import { Button } from '../Button';
import { generateImageFromMultipleInputs } from '../../services/geminiService';
import { ModelIcon } from '../icons/ModelIcon';
import { CameraIcon } from '../icons/CameraIcon';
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

const ChangeOutfitTab: React.FC<TabProps> = ({ handleApiCall, renderResults, setSelectedImage, setGeneratedImages, generatedImages }) => {
    const [referenceImage, setReferenceImage] = useState<File | null>(null);
    const [garmentImage, setGarmentImage] = useState<File | null>(null);
    const [prompt, setPrompt] = useState<string>('');
    const [model, setModel] = useState<ImageModel>(ImageModel.GEMINI_FLASH_IMAGE);
    const [quality, setQuality] = useState<ImageQuality>(ImageQuality.Q_4K);
    const [imageCount, setImageCount] = useState<number>(4);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const handleGenerateClick = () => {
        if (!referenceImage) {
            setError("Vui lòng tải ảnh gốc (người cần thay đồ).");
            return;
        }
        if (!garmentImage && !prompt) {
            setError("Vui lòng tải ảnh trang phục hoặc mô tả trang phục.");
            return;
        }

        setGeneratedImages([]);
        setSelectedImage(null);

        let mainPromptTemplate: string;

        if (!prompt.trim() && garmentImage) {
            mainPromptTemplate = `**Nhiệm vụ: Thay trang phục cho người trong 'ảnh gốc' (ảnh đầu tiên).**

1.  **Phân tích 'ảnh trang phục' (ảnh thứ hai):**
    -   Xác định chính xác phần trang phục (quần, áo, váy, v.v.).
    -   **QUAN TRỌNG:** Nếu có người mặc trong 'ảnh trang phục', hãy TỰ ĐỘNG LOẠI BỎ HOÀN TOÀN người và khuôn mặt đó. Chỉ trích xuất duy nhất phần trang phục.
    -   **BẢO TOÀN TUYỆT ĐỐI:** Giữ nguyên 100% thiết kế, kiểu dáng, chi tiết, hoa văn và màu sắc của trang phục.

2.  **Áp dụng lên 'ảnh gốc':**
    -   Mặc bộ trang phục đã được trích xuất lên người trong 'ảnh gốc'.
    -   Điều chỉnh trang phục sao cho vừa vặn tự nhiên với dáng người, tư thế và góc chụp của người trong 'ảnh gốc'.
    -   Đồng bộ hóa ánh sáng, bóng đổ và tông màu để trang phục hòa hợp hoàn hảo với môi trường của 'ảnh gốc'.
    -   Đảm bảo kết quả cuối cùng chân thực như một bức ảnh chụp thật.
    
    **Chất lượng đầu ra:**
    - Xuất ảnh ở độ phân giải ${quality}.
    - Tạo ${imageCount} phiên bản khác nhau.`;
        } else {
            const garmentImageInstruction = garmentImage 
                ? "Sử dụng 'ảnh trang phục' (ảnh thứ hai) làm tham chiếu chính về kiểu dáng và chi tiết."
                : "Tự do sáng tạo trang phục dựa trên mô tả.";

            mainPromptTemplate = `**Nhiệm vụ: Thay trang phục cho người trong 'ảnh gốc' (ảnh đầu tiên) dựa trên các chỉ dẫn sau.**

- **Mô tả trang phục:** "{USER_TEXT}"
- **Hướng dẫn tham chiếu:** ${garmentImageInstruction}

**Yêu cầu thực thi:**
1.  **Tạo trang phục:** Tạo ra bộ trang phục theo mô tả. Nếu có 'ảnh trang phục', hãy ưu tiên trích xuất và sử dụng trang phục từ đó.
2.  **Áp dụng:** Mặc bộ trang phục đã tạo lên người trong 'ảnh gốc'.
3.  **Điều chỉnh tự nhiên:** Chỉnh trang phục cho vừa vặn với dáng người, tư thế và góc chụp.
4.  **Đồng bộ hóa:** Cân chỉnh ánh sáng, bóng đổ, và tông màu để trang phục hòa hợp với môi trường của 'ảnh gốc'.
5.  **Chất lượng:** Đảm bảo kết quả chân thực như ảnh chụp studio chuyên nghiệp.

**Chất lượng đầu ra:**
- Xuất ảnh ở độ phân giải ${quality}.
- Tạo ${imageCount} phiên bản khác nhau.`;
        }
        
        const imagesToProcess: File[] = [referenceImage];
        if (garmentImage) {
            imagesToProcess.push(garmentImage);
        }
        
        const options: MultiModalGenerationOptions = {
            images: imagesToProcess,
            prompt: mainPromptTemplate,
            userText: prompt,
            imageCount: Math.max(1, imageCount),
            quality: quality,
        };

        handleApiCall(
            () => generateImageFromMultipleInputs(options),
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
                <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2">Panel điều khiển</h2>
                <div className="space-y-4">
                    <ImageUploader
                        label="Ảnh gốc (người cần thay đồ)"
                        onFileSelect={setReferenceImage}
                        className="h-[150px]"
                    />
                    <ImageUploader
                        label="Ảnh trang phục (tùy chọn)"
                        onFileSelect={setGarmentImage}
                        className="h-[150px]"
                    />
                </div>
                <div className="flex-grow flex flex-col space-y-2">
                    <div className="flex justify-between items-center">
                        <label className="text-base font-semibold text-slate-300">Mô tả trang phục</label>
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
                        placeholder="Ví dụ: 'vest đen sang trọng', 'áo dài truyền thống'..."
                        className="w-full flex-grow p-3 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition resize-none text-white placeholder:text-slate-400"
                        rows={4}
                    />
                </div>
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
                        label="Độ phân giải"
                        options={QUALITY_OPTIONS}
                        value={quality}
                        onChange={(v) => setQuality(v as ImageQuality)}
                    />
                    <div>
                        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
                            <ListIcon />
                            Số lượng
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
                <Button onClick={handleGenerateClick} isLoading={isLoading} disabled={!referenceImage}>
                    Tạo Ảnh Trang Phục Mới
                </Button>
            </aside>
            <main className="w-[65%] lg:w-[70%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col">
                    <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2 mb-4">Kết quả</h2>
                    {renderResults(
                    isLoading,
                    error,
                    generatedImages,
                    `Đang tạo trang phục bằng model ${modelName}...`
                )}
            </main>
        </div>
    );
};

export default ChangeOutfitTab;