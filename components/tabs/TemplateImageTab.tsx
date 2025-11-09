
import React, { useState } from 'react';
import { ImageQuality, AspectRatio, MultiModalGenerationOptions } from '../../types';
import { ASPECT_RATIO_OPTIONS } from '../../constants';
import { ImageUploader } from '../ImageUploader';
import { Dropdown } from '../Dropdown';
import { Button } from '../Button';
import { generateImageFromMultipleInputs, describeImage } from '../../services/geminiService';

// Constants for the new UI, derived from the JSON specification
const TEMPLATE_AI_MODEL_OPTIONS = [
    { value: 'gemini-2.5-flash-image', label: 'Gemini 2.5 Flash Image' },
    { value: 'dalle-3-ultra', label: 'DALL·E 3 Ultra' },
    { value: 'stable-diffusion-xl', label: 'Stable Diffusion XL' },
];

const TEMPLATE_RESOLUTION_OPTIONS = [
    { value: ImageQuality.Q_2K, label: '2K (Standard)' },
    { value: ImageQuality.Q_4K, label: '4K (High)' },
    { value: ImageQuality.Q_8K, label: '8K (Ultra)' },
];

const TEMPLATE_PROCESSING_MODE_OPTIONS = [
    { value: 'realistic', label: 'Tự nhiên (Realistic)' },
    { value: 'stylized', label: 'Phong cách hoá (Stylized)' },
];

// Main Tab Props
interface TabProps {
    handleApiCall: (apiFunction: () => Promise<any>, setLoading: (loading: boolean) => void, setError: (error: string | null) => void, onSuccess: (result: any) => void) => Promise<void>;
    renderResults: (loading: boolean, err: string | null, images: string[], loadingMessage?: string) => React.ReactNode;
    setSelectedImage: (src: string | null) => void;
    setGeneratedImages: (images: string[]) => void;
    generatedImages: string[];
}

const TemplateImageTab: React.FC<TabProps> = ({ handleApiCall, renderResults, setSelectedImage, setGeneratedImages, generatedImages }) => {
    // State for all controls
    const [subjectImage, setSubjectImage] = useState<File | null>(null);
    const [backgroundImage, setBackgroundImage] = useState<File | null>(null);
    const [additionalPrompt, setAdditionalPrompt] = useState<string>('');
    const [aiModel, setAiModel] = useState<string>('gemini-2.5-flash-image');
    const [resolution, setResolution] = useState<ImageQuality>(ImageQuality.Q_4K);
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>(AspectRatio.SQUARE);
    const [processingMode, setProcessingMode] = useState<string>('realistic');
    const [imageCount, setImageCount] = useState<number>(4);
    
    // API call state
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isDescribing, setIsDescribing] = useState<boolean>(false); // New state for description generation
    const [error, setError] = useState<string | null>(null);

    const handleBackgroundImageSelect = (file: File | null) => {
        setBackgroundImage(file);
        if (file) {
            setAdditionalPrompt(''); // Clear previous prompt
            handleApiCall(
                () => describeImage(file),
                setIsDescribing,
                setError, // Use the main error state for simplicity
                (description) => {
                    setAdditionalPrompt(description);
                }
            );
        } else {
            setAdditionalPrompt(''); // Clear if image is removed
        }
    };

    const handleGenerateClick = () => {
        if (!subjectImage) {
            setError("Vui lòng tải 'Ảnh Người Mẫu Gốc'.");
            return;
        }
        if (!backgroundImage) {
            setError("Vui lòng tải 'Ảnh Mẫu Bối Cảnh'.");
            return;
        }

        setGeneratedImages([]);
        setSelectedImage(null);

        const processingModeDescription = processingMode === 'stylized'
            ? "QUAN TRỌNG: Áp dụng TONE MÀU và PHONG CÁCH NGHỆ THUẬT (texture, lighting style) từ 'Ảnh Mẫu Bối Cảnh' lên toàn bộ ảnh kết quả, bao gồm cả nhân vật được ghép."
            : "QUAN TRỌNG: Giữ nguyên màu sắc và chi tiết gốc của nhân vật, chỉ điều chỉnh ánh sáng để hòa hợp.";
            
        const mainPrompt = `
Bạn là một chuyên gia thiết kế hình ảnh và ghép ảnh đỉnh cao. Nhiệm vụ của bạn là kết hợp một 'Ảnh Người Mẫu Gốc' (subject) và một 'Ảnh Mẫu Bối Cảnh' (background/template) để tạo ra một tác phẩm chân thực hoàn hảo.

**QUY TRÌNH THỰC HIỆN NGHIÊM NGẶT:**

1.  **Phân tích 'Ảnh Mẫu Bối Cảnh' (ảnh thứ hai - Background Image):**
    -   **HÀNH ĐỘNG BẮT BUỘC:** Xác định và **XÓA BỎ HOÀN TOÀN** nhân vật hoặc chủ thể chính trong ảnh này. Phục hồi lại phần nền bị che khuất một cách tự nhiên và liền mạch để tạo ra một 'sân khấu trống'.
    -   Giữ lại 100% hệ thống ánh sáng, bóng đổ, và bố cục của bối cảnh này.

2.  **Phân tích 'Ảnh Người Mẫu Gốc' (ảnh đầu tiên - Subject Image):**
    -   **HÀNH ĐỘNG BẮT BUỘC:** Tách nhân vật ra khỏi nền một cách sạch sẽ và hoàn hảo. Đảm bảo chỉ lấy DUY NHẤT phần nhân vật (bao gồm cả tóc, trang phục, và chi tiết nhỏ) và loại bỏ hoàn toàn background gốc.
    -   **QUY TẮC BẤT KHẢ XÂM PHẠM:** Giữ nguyên 100% khuôn mặt và mọi đặc điểm nhận dạng của nhân vật này. Không được thay đổi hay làm đẹp.

3.  **Ghép và Hoàn Thiện:**
    -   Đặt nhân vật đã được tách nền vào 'sân khấu trống'.
    -   **NĂNG LỰC CỐT LÕI:** Kể cả khi người cần ghép có kích thước và tỷ lệ khác nhau, bạn phải **TỰ ĐỘNG CÂN CHỈNH** tư thế, tỷ lệ và trang phục của nhân vật sao cho phù hợp với phối cảnh và hoạt động trong bối cảnh mới một cách chân thật và hoàn hảo nhất.
    -   ${processingModeDescription}
    ${additionalPrompt ? `- **Mô tả thêm từ người dùng:** "${additionalPrompt}"` : ""}

**YÊU CẦU ĐẦU RA (BẮT BUỘC):**
-   **Độ chân thực:** Ảnh cuối cùng phải nhìn chân thật tuyệt đối, không có cảm giác giả tạo.
-   **Chất lượng:** Phải có độ nét, độ chi tiết cao, và da người nhìn thật.
-   **Kỹ thuật:** Không có lỗi cắt ghép, ánh sáng và bóng đổ phải hòa hợp liền mạch.
-   **Thông số:** Chất lượng ${resolution}, Tỷ lệ khung hình ${aspectRatio}.
`;
        
        const options: MultiModalGenerationOptions = {
            images: [subjectImage, backgroundImage], // Order is important for the prompt!
            prompt: mainPrompt,
            imageCount: Math.max(1, imageCount),
            quality: resolution,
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

    return (
        <div className="flex-grow flex p-4 lg:p-6 gap-6">
            <aside className="w-[35%] lg:w-[30%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col space-y-4 overflow-y-auto">
                <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2">
                    Tạo ảnh theo mẫu
                </h2>

                <div className="flex gap-4">
                    <ImageUploader
                        label={"1. Ảnh Người Mẫu Gốc\n(Nhân vật bạn muốn ghép)"}
                        onFileSelect={setSubjectImage}
                        className="h-40 flex-1"
                    />
                    <ImageUploader
                        label={"2. Ảnh Mẫu Bối Cảnh\n(Bối cảnh, phong cách)"}
                        onFileSelect={handleBackgroundImageSelect}
                        className="h-40 flex-1"
                    />
                </div>
                
                <div>
                    <label className="text-sm font-medium text-slate-300 mb-1 block flex items-center gap-2">
                        Mô tả thêm (tùy chọn)
                        {isDescribing && (
                             <svg className="animate-spin h-4 w-4 text-sky-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                        )}
                    </label>
                    <textarea 
                        value={additionalPrompt} 
                        onChange={(e) => setAdditionalPrompt(e.target.value)}
                        placeholder={isDescribing ? "AI đang phân tích ảnh bối cảnh..." : "Mô tả sẽ tự động điền tại đây, hoặc bạn có thể tự nhập."}
                        className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white placeholder-slate-400"
                        rows={4}
                        disabled={isDescribing}
                    />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                    <Dropdown label="Model AI" options={TEMPLATE_AI_MODEL_OPTIONS} value={aiModel} onChange={setAiModel} disabled={true} />
                    <Dropdown label="Độ phân giải" options={TEMPLATE_RESOLUTION_OPTIONS} value={resolution} onChange={(v) => setResolution(v as ImageQuality)} />
                    <Dropdown label="Tỷ lệ khung hình" options={ASPECT_RATIO_OPTIONS} value={aspectRatio} onChange={(v) => setAspectRatio(v as AspectRatio)} />
                    <Dropdown label="Chế độ xử lý" options={TEMPLATE_PROCESSING_MODE_OPTIONS} value={processingMode} onChange={setProcessingMode} />
                </div>
                
                <div>
                    <label className="text-sm font-medium text-slate-300 mb-1 block">Số lượng ảnh tạo ra</label>
                    <input 
                        type="number"
                        value={imageCount}
                        onChange={(e) => setImageCount(parseInt(e.target.value, 10))}
                        min="1"
                        max="10"
                        className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white"
                    />
                </div>

                <div className="flex-grow"></div>

                <div className="mt-auto pt-2 flex gap-3">
                    <Button 
                        onClick={handleGenerateClick} 
                        isLoading={isLoading} 
                        disabled={!backgroundImage || !subjectImage}
                        className="w-full"
                    >
                        Tạo Ảnh Theo Mẫu
                    </Button>
                </div>
            </aside>

            <main className="w-[65%] lg:w-[70%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col">
                <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2 mb-4">Kết quả</h2>
                {renderResults(
                    isLoading,
                    error,
                    generatedImages,
                    "AI đang phân tích và ghép ảnh..."
                )}
            </main>
        </div>
    );
};

export default TemplateImageTab;
