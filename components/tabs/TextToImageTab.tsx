

import React, { useState, useEffect } from 'react';
import { ImageModel, ImageQuality, AspectRatio, SimpleGenerationOptions, MultiModalGenerationOptions } from '../../types';
import { MODEL_OPTIONS, QUALITY_OPTIONS, ASPECT_RATIO_OPTIONS, ADVANCED_STYLE_OPTIONS } from '../../constants';
import { MultiImageUploader } from '../MultiImageUploader';
import { Dropdown } from '../Dropdown';
import { Button } from '../Button';
import { generateAndEditImages, generateImageFromMultipleInputs, refineMultiImagePrompt } from '../../services/geminiService';
import { ModelIcon } from '../icons/ModelIcon';
import { CameraIcon } from '../icons/CameraIcon';
import { AspectRatioIcon } from '../icons/AspectRatioIcon';
import { ListIcon } from '../icons/ListIcon';
import { StyleIcon } from '../icons/StyleIcon';
import { XCircleIcon } from '../icons/XCircleIcon';
import { SparklesIcon } from '../icons/SparklesIcon';

interface TabProps {
    handleApiCall: (apiFunction: () => Promise<any>, setLoading: (loading: boolean) => void, setError: (error: string | null) => void, onSuccess: (result: any) => void) => Promise<void>;
    // FIX: Changed JSX.Element to React.ReactNode to fix "Cannot find namespace 'JSX'" error.
    renderResults: (loading: boolean, err: string | null, images: string[], loadingMessage?: string) => React.ReactNode;
    setSelectedImage: (src: string | null) => void;
    setGeneratedImages: (images: string[]) => void;
    generatedImages: string[];
}

const TextToImageTab: React.FC<TabProps> = ({ handleApiCall, renderResults, setSelectedImage, setGeneratedImages, generatedImages }) => {
    const [images, setImages] = useState<File[]>([]);
    const [model, setModel] = useState<ImageModel>(ImageModel.IMAGEN_4);
    const [quality, setQuality] = useState<ImageQuality>(ImageQuality.Q_2K);
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>(AspectRatio.SQUARE);
    const [imageStyle, setImageStyle] = useState<string>('ultra_hd_real');
    const [imageCount, setImageCount] = useState<number>(4);
    const [prompt, setPrompt] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isRefiningPrompt, setIsRefiningPrompt] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (images.length > 0) {
            setModel(ImageModel.GEMINI_FLASH_IMAGE);
        } else {
            setModel(ImageModel.IMAGEN_4);
        }
    }, [images]);

    const handleRefinePrompt = () => {
        if (!prompt.trim()) {
            setError("Vui lòng nhập mô tả để AI có thể hoàn thiện.");
            return;
        }
        handleApiCall(
            () => refineMultiImagePrompt(images, prompt),
            setIsRefiningPrompt,
            setError,
            (refinedText) => {
                setPrompt(refinedText);
            }
        );
    };

    const handleGenerateClick = () => {
        if (images.length === 0 && !prompt) {
            setError("Vui lòng tải lên ảnh hoặc nhập mô tả.");
            return;
        }
        setGeneratedImages([]);
        setSelectedImage(null);

        if (images.length > 0) {
            // Multi-modal generation
            const selectedStyle = ADVANCED_STYLE_OPTIONS
                .flatMap(group => group.options)
                .find(style => style.value === imageStyle);
            const styleLabel = selectedStyle ? selectedStyle.label : imageStyle;
            const styleDescription = selectedStyle ? selectedStyle.description : 'Phong cách do người dùng lựa chọn.';
            
            let finalPromptTemplate;
            if (prompt.trim()) {
                finalPromptTemplate = `**Nhiệm vụ: Chỉnh sửa và kết hợp ảnh theo yêu cầu.**
- **Mô tả yêu cầu:** "{USER_TEXT}"
- **Phong cách áp dụng:** ${styleLabel} (${styleDescription})
- **Quy tắc:** Kết hợp các chi tiết từ các ảnh đã tải lên một cách tự nhiên theo mô tả và phong cách trên. Luôn tuân thủ QUY TẮC CỐ ĐỊNH về bảo vệ khuôn mặt nếu có.`;
            } else {
                finalPromptTemplate = `Bạn là một chuyên gia thiết kế đồ họa và nghệ sĩ thị giác AI. Người dùng đã tải lên nhiều hình ảnh mà không cung cấp bất kỳ hướng dẫn cụ thể nào. Nhiệm vụ của bạn là phân tích sâu sắc từng hình ảnh và tự động tạo ra một tác phẩm hoàn chỉnh, hài hòa và chân thực nhất.

**QUY TRÌNH PHÂN TÍCH VÀ SÁNG TẠO:**

1.  **Phân tích Vai trò:**
    *   **Xác định Nhân vật Chính:** Tìm ảnh có chứa người hoặc đối tượng rõ ràng nhất. Đây sẽ là chủ thể chính.
    *   **Xác định Bối cảnh/Nền:** Tìm ảnh có phong cảnh, nội thất hoặc một background hấp dẫn. Đây sẽ là nền cho tác phẩm.
    *   **Xác định Yếu tố Bổ sung:** Tìm các ảnh chứa các vật thể, chi tiết, hoặc phụ kiện có thể ghép thêm vào.

2.  **Lập Kế hoạch Ghép ảnh:**
    *   Dựa trên phân tích, hãy tự quyết định phương án ghép tối ưu. Ví dụ: "Tách nhân vật từ ảnh A, đặt vào bối cảnh của ảnh B, thêm chi tiết từ ảnh C."

3.  **Thực thi Chuyên nghiệp:**
    *   **Tách nền hoàn hảo:** Khi tách đối tượng/nhân vật, hãy xử lý các chi tiết khó như tóc, vải mỏng một cách mượt mà.
    *   **Hòa trộn liền mạch:** Đảm bảo ánh sáng, bóng đổ, phối cảnh, và tông màu của đối tượng được ghép khớp hoàn toàn với môi trường nền mới.
    *   **Giữ gìn Tỷ lệ:** Điều chỉnh kích thước của các yếu tố để chúng có tỷ lệ hợp lý với nhau.
    *   **Chất lượng Tối cao:** Kết quả cuối cùng phải trông giống như một bức ảnh được chụp thật hoặc một tác phẩm nghệ thuật kỹ thuật số chuyên nghiệp, không có dấu vết của việc cắt ghép.
    
**YÊU CẦU PHONG CÁCH BẮT BUỘC:** Toàn bộ tác phẩm cuối cùng phải tuân thủ nghiêm ngặt phong cách **${styleLabel}** (${styleDescription}).

**Mục tiêu cuối cùng:** Tạo ra một hình ảnh duy nhất, tinh tế, và chân thực, thể hiện sự kết hợp thông minh và sáng tạo từ tất cả các hình ảnh được cung cấp, theo đúng phong cách đã chọn.`;
            }
            
            const options: MultiModalGenerationOptions = {
                images: images,
                prompt: finalPromptTemplate,
                userText: prompt,
                imageCount: Math.max(1, imageCount),
                quality: quality,
            };

            handleApiCall(
                () => generateImageFromMultipleInputs(options),
                setIsLoading,
                setError,
                (results) => setGeneratedImages(results)
            );
        } else {
            // Text-to-image only generation
            const options: SimpleGenerationOptions = {
                referenceImage: null,
                model: model,
                quality: quality,
                aspectRatio: aspectRatio,
                imageCount: Math.max(1, imageCount),
                prompt: prompt,
                imageStyle: imageStyle,
            };
            handleApiCall(
                () => generateAndEditImages(options),
                setIsLoading,
                setError,
                (results) => setGeneratedImages(results)
            );
        }
    };

    return (
        <div className="flex-grow flex p-4 lg:p-6 gap-6">
            <aside className="w-[35%] lg:w-[30%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col space-y-6 overflow-y-auto">
                <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2">Bảng điều khiển</h2>
                <div className="space-y-4">
                        <div>
                        <MultiImageUploader 
                            label="Kéo & thả hoặc chọn nhiều ảnh" 
                            onFilesSelect={setImages} 
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <Dropdown 
                            icon={<ModelIcon />} 
                            label="Mô hình tạo ảnh" 
                            options={MODEL_OPTIONS} 
                            value={model} 
                            onChange={(v) => setModel(v as ImageModel)}
                            disabled={images.length > 0}
                        />
                        <Dropdown 
                            icon={<CameraIcon />} 
                            label="Chất lượng ảnh" 
                            options={QUALITY_OPTIONS} 
                            value={quality} 
                            onChange={(v) => setQuality(v as ImageQuality)}
                        />
                        <Dropdown 
                            icon={<AspectRatioIcon />} 
                            label="Tỷ lệ khung hình" 
                            options={ASPECT_RATIO_OPTIONS} 
                            value={aspectRatio} 
                            onChange={(v) => setAspectRatio(v as AspectRatio)}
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
                        <Dropdown 
                        icon={<StyleIcon />}
                        label="Phong cách hình ảnh"
                        options={ADVANCED_STYLE_OPTIONS}
                        value={imageStyle}
                        onChange={(v) => setImageStyle(v)}
                    />
                </div>
                <div className="flex-grow flex flex-col space-y-2">
                    <div className="flex justify-between items-center">
                        <label className="text-base font-semibold text-slate-300">Mô tả (Prompt)</label>
                        <div className="flex items-center gap-2">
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
                                <button
                                onClick={handleRefinePrompt}
                                disabled={!prompt.trim() || isRefiningPrompt}
                                className="flex items-center gap-1.5 text-sm border border-cyan-500 text-cyan-400 px-3 py-1 rounded-lg hover:bg-cyan-500/10 disabled:border-slate-600 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
                            >
                                {isRefiningPrompt ? (
                                    <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                ) : (
                                    <SparklesIcon className="w-4 h-4" />
                                )}
                                Hoàn thiện Prompt
                            </button>
                        </div>
                    </div>
                    <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder={
                            images.length > 0
                                ? "Mô tả cách kết hợp hoặc chỉnh sửa các ảnh đã tải lên..."
                                : "VD: một chú mèo phi hành gia đang lướt ván trên dải ngân hà, phong cách nghệ thuật số..."
                        }
                        className="w-full flex-grow p-3 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition resize-none text-white placeholder:text-slate-400"
                        rows={8}
                    />
                </div>

                <Button onClick={handleGenerateClick} isLoading={isLoading} disabled={images.length === 0 && !prompt.trim()}>
                    {images.length > 0 ? 'GHÉP & CHỈNH SỬA' : 'TẠO ẢNH'}
                </Button>
            </aside>
            <main className="w-[65%] lg:w-[70%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col">
                <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2 mb-4">Kết quả</h2>
                {renderResults(isLoading, error, generatedImages)}
            </main>
        </div>
    );
};

export default TextToImageTab;