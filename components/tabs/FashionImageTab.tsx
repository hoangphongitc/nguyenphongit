import React, { useState } from 'react';
import { MultiImageUploader } from '../MultiImageUploader';
import { Dropdown } from '../Dropdown';
import { Button } from '../Button';
import { generateImageFromMultipleInputs, describeCharacterAndOutfit } from '../../services/geminiService';
import { ImageQuality, AspectRatio, MultiModalGenerationOptions, ImageModel } from '../../types';
import { ADVANCED_STYLE_OPTIONS, MODEL_OPTIONS } from '../../constants';
import { StyleIcon } from '../icons/StyleIcon';
import { ModelIcon } from '../icons/ModelIcon';
import { CameraIcon } from '../icons/CameraIcon';
import { AspectRatioIcon } from '../icons/AspectRatioIcon';

interface TabProps {
    handleApiCall: (apiFunction: () => Promise<any>, setLoading: (loading: boolean) => void, setError: (error: string | null) => void, onSuccess: (result: any) => void) => Promise<void>;
    renderResults: (loading: boolean, err: string | null, images: string[], loadingMessage?: string) => React.ReactNode;
    setSelectedImage: (src: string | null) => void;
    setGeneratedImages: (images: string[]) => void;
    generatedImages: string[];
}

const QUALITY_OPTIONS_FASHION = [
    { value: ImageQuality.Q_2K, label: 'Standard' },
    { value: ImageQuality.Q_4K, label: '2K–4K (High)' },
    { value: ImageQuality.Q_8K, label: '8K (Ultra)' },
];

const ASPECT_RATIO_OPTIONS_FASHION = [
  { value: AspectRatio.PORTRAIT_9_16, label: '9:16 (Story)' },
  { value: AspectRatio.PORTRAIT_4_5, label: '4:5 (Post)' },
  { value: AspectRatio.SQUARE, label: '1:1 (Vuông)' },
  { value: AspectRatio.LANDSCAPE_16_9, label: '16:9 (Ngang)' },
];


const FashionImageTab: React.FC<TabProps> = ({ handleApiCall, renderResults, setSelectedImage, setGeneratedImages, generatedImages }) => {
    const [referenceImages, setReferenceImages] = useState<File[]>([]);
    const [characterDescription, setCharacterDescription] = useState<string>('');
    const [poseDescription, setPoseDescription] = useState<string>('');
    const [quality, setQuality] = useState<ImageQuality>(ImageQuality.Q_4K);
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>(AspectRatio.PORTRAIT_9_16);
    const [imageCount, setImageCount] = useState<number>(4);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [isDescribing, setIsDescribing] = useState<boolean>(false);
    const [removeBackground, setRemoveBackground] = useState<boolean>(false);
    const [influenceLevel, setInfluenceLevel] = useState<number>(100);
    const [imageStyle, setImageStyle] = useState<string>('fashion_editorial');
    const [modelVersion, setModelVersion] = useState<string>(ImageModel.GEMINI_FLASH_IMAGE);

    const handleReferenceImagesSelect = (files: File[]) => {
        setReferenceImages(files);
        if (files.length > 0) {
            handleApiCall(
                () => describeCharacterAndOutfit(files),
                setIsDescribing,
                setError,
                (description) => {
                    setCharacterDescription(description);
                }
            );
        } else {
            setCharacterDescription('');
        }
    };
    
    const handleGenerateClick = () => {
        if (modelVersion !== 'gemini-2.5-flash-image' && modelVersion !== 'nano-banana') {
            setError("Chức năng này yêu cầu mô hình 'Gemini 2.5 Flash Image' hoặc 'Nano Banana' để đảm bảo tính đồng nhất của nhân vật. Vui lòng chọn lại mô hình.");
            return;
        }
        if (referenceImages.length === 0) {
            setError("Vui lòng tải lên ít nhất một ảnh tham khảo.");
            return;
        }
        if (!characterDescription.trim() && !poseDescription.trim()) {
            setError("Vui lòng nhập mô tả nhân vật hoặc dáng điệu.");
            return;
        }

        setGeneratedImages([]);
        setSelectedImage(null);

        const selectedStyle = ADVANCED_STYLE_OPTIONS
            .flatMap(group => group.options)
            .find(s => s.value === imageStyle);

        const styleLabel = selectedStyle ? selectedStyle.label : imageStyle;
        const styleDescription = selectedStyle ? selectedStyle.description : 'Phong cách do người dùng lựa chọn.';

        const promptTemplate = `**Nhiệm vụ: Tạo ảnh thời trang chuyên nghiệp dựa trên ảnh tham khảo và mô tả.**

**QUY TRÌNH THỰC HIỆN NGHIÊM NGẶT:**

**BƯỚC 1: PHÂN TÍCH VÀ XỬ LÝ ẢNH THAM KHẢO**
1.  **Phân tích Nhân vật:** Phân tích sâu TẤT CẢ các ảnh tham khảo để hiểu rõ 100% đặc điểm khuôn mặt, vóc dáng, và nhận dạng của nhân vật.
${removeBackground ? `2.  **Xóa Nền (YÊU CẦU BẮT BUỘC):** Tách nền hoàn toàn khỏi các ảnh tham khảo, chỉ giữ lại nhân vật.` : ''}

**BƯỚC 2: DỰNG CẢNH VÀ TẠO HÌNH**
1.  **Tạo Nhân vật Đồng nhất:**
    -   **QUY TẮC BẤT KHẢ XÂM PHẠM:** Tạo ra một nhân vật đồng nhất với khuôn mặt và các đặc điểm nhận dạng PHẢI TRÙNG KHỚP 100% với các ảnh tham khảo.
    -   **Mức độ ảnh hưởng từ ảnh gốc là ${influenceLevel}%.** Một mức độ cao hơn có nghĩa là phải giữ lại nhiều chi tiết hơn từ trang phục và vóc dáng gốc, trong khi mức độ thấp hơn cho phép sáng tạo nhiều hơn dựa trên mô tả văn bản.
2.  **Dựng cảnh:**
    -   Sử dụng mô tả sau để tạo ra trang phục, hành động và bối cảnh cho nhân vật:
        -   **Nhân vật và Trang phục:** "${characterDescription}"
        -   **Hành động và Dáng điệu:** "${poseDescription}"
    -   Đặt nhân vật đồng nhất đã tạo vào một bối cảnh phù hợp với mô tả. Bối cảnh phải có ánh sáng studio hoặc ánh sáng tự nhiên chuyên nghiệp.

**BƯỚC 3: HOÀN THIỆN VÀ XUẤT ẢNH**
-   Áp dụng phong cách ảnh đã chọn: **${styleLabel} (${styleDescription})**.
-   Hòa trộn liền mạch ánh sáng, bóng đổ, và tông màu.

**YÊU CẦU ĐẦU RA (BẮT BUỘC):**
*   **Chất lượng:** ${quality}
*   **Tỷ lệ:** ${aspectRatio}

Kết quả cuối cùng phải là một bộ ảnh thời trang chuyên nghiệp, sắc nét, có bố cục đẹp và nhân vật được giữ đồng nhất tuyệt đối.`;

        const options: MultiModalGenerationOptions = {
            images: referenceImages,
            prompt: promptTemplate,
            imageCount: Math.max(1, imageCount),
            quality: quality,
            model: modelVersion as ImageModel,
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
                    1. Tải lên ảnh tham khảo
                </h2>

                <div className="space-y-4 flex-grow flex flex-col">
                    <MultiImageUploader 
                        label="Nhấn để tải ảnh lên" 
                        onFilesSelect={handleReferenceImagesSelect} 
                    />
                    
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <div>
                                <label htmlFor="remove-bg-toggle" className="font-semibold text-slate-200 cursor-pointer">Xóa nền</label>
                                <p className="text-xs text-slate-400">Xóa nền khỏi ảnh tham khảo trước khi tạo.</p>
                            </div>
                            <label htmlFor="remove-bg-toggle" className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" id="remove-bg-toggle" className="sr-only peer" checked={removeBackground} onChange={() => setRemoveBackground(!removeBackground)} />
                                <div className="w-11 h-6 bg-slate-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-600"></div>
                            </label>
                        </div>

                        <div className="border-t border-slate-700 pt-4">
                             <div className="flex justify-between items-center mb-2">
                                <label htmlFor="influence-slider" className="font-semibold text-slate-200">Mức độ ảnh hưởng</label>
                                <span className="text-xs font-bold bg-blue-600 text-white px-2 py-0.5 rounded-full">BẬT</span>
                             </div>
                             <div className="flex items-center gap-3">
                                 <input
                                     id="influence-slider"
                                     type="range"
                                     min="0"
                                     max="100"
                                     value={influenceLevel}
                                     onChange={(e) => setInfluenceLevel(Number(e.target.value))}
                                     className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer range-thumb"
                                 />
                             </div>
                             <div className="text-right text-sm text-slate-400 mt-1">Độ mạnh: {influenceLevel}%</div>
                        </div>
                    </div>


                    <div>
                        <label className="text-sm font-medium text-slate-300 mb-2 block flex items-center gap-2">
                            2. Mô tả nhân vật và trang phục
                            {isDescribing && (
                                 <svg className="animate-spin h-4 w-4 text-sky-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            )}
                        </label>
                        <textarea 
                            value={characterDescription}
                            onChange={(e) => setCharacterDescription(e.target.value)}
                            placeholder={isDescribing ? "AI đang phân tích ảnh để tạo mô tả..." : "VD: Cô gái mặc một chiếc váy lụa màu đỏ, tóc búi cao, trang điểm sắc sảo."}
                            className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white placeholder:text-slate-400"
                            rows={4}
                            disabled={isDescribing}
                        />
                    </div>
                    
                    <div>
                        <label className="text-sm font-medium text-slate-300 mb-2 block">
                           3. Mô tả hành động và dáng điệu
                        </label>
                        <textarea 
                            value={poseDescription}
                            onChange={(e) => setPoseDescription(e.target.value)}
                            placeholder="VD: Đứng dựa vào một bức tường gạch cổ, nhìn xa xăm, một tay đặt nhẹ lên hông."
                            className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white placeholder:text-slate-400"
                            rows={3}
                        />
                    </div>

                    <div className="space-y-4 pt-4 border-t border-slate-700">
                        <div className="grid grid-cols-2 gap-4">
                            <Dropdown
                                icon={<ModelIcon />}
                                label="Mô hình tạo ảnh"
                                options={MODEL_OPTIONS}
                                value={modelVersion}
                                onChange={setModelVersion}
                            />
                            <Dropdown
                                icon={<CameraIcon />}
                                label="Chất lượng đầu ra"
                                options={QUALITY_OPTIONS_FASHION}
                                value={quality}
                                onChange={(v) => setQuality(v as ImageQuality)}
                            />
                            <Dropdown
                                icon={<AspectRatioIcon />}
                                label="Tỷ lệ khung hình"
                                options={ASPECT_RATIO_OPTIONS_FASHION}
                                value={aspectRatio}
                                onChange={(v) => setAspectRatio(v as AspectRatio)}
                            />
                            <div>
                                <label className="text-sm font-medium text-slate-300 mb-2 block">
                                    Số lượng ảnh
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
                        <Dropdown
                            icon={<StyleIcon />}
                            label="Phong cách hình ảnh"
                            options={ADVANCED_STYLE_OPTIONS}
                            value={imageStyle}
                            onChange={(v) => setImageStyle(v)}
                        />
                    </div>
                </div>

                <div className="mt-auto pt-2 flex gap-3">
                    <Button 
                        onClick={handleGenerateClick} 
                        isLoading={isLoading} 
                        disabled={referenceImages.length === 0}
                        className="w-full"
                    >
                        Tạo ảnh
                    </Button>
                </div>
            </aside>
            <main className="w-[65%] lg:w-[70%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col">
                 <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2 mb-4">Kết quả tạo ảnh</h2>
                 {renderResults(
                    isLoading,
                    error,
                    generatedImages,
                    "AI đang tạo ảnh thời trang..."
                )}
            </main>
        </div>
    );
};

export default FashionImageTab;
