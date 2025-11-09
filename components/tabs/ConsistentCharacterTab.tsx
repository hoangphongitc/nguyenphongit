

import React, { useState } from 'react';
import { MultiImageUploader } from '../MultiImageUploader';
import { ImageUploader } from '../ImageUploader';
import { Dropdown } from '../Dropdown';
import { Button } from '../Button';
import { generateImageFromMultipleInputs } from '../../services/geminiService';
import { ImageQuality, AspectRatio, MultiModalGenerationOptions, ImageModel } from '../../types';
import { MODEL_OPTIONS, ADVANCED_STYLE_OPTIONS } from '../../constants';

// Icons
import { UsersIcon } from '../icons/UsersIcon';
import { PhotoIcon } from '../icons/PhotoIcon';
import { DocumentTextIcon } from '../icons/DocumentTextIcon';
import { StyleIcon } from '../icons/StyleIcon';
import { CameraIcon } from '../icons/CameraIcon';
import { AspectRatioIcon } from '../icons/AspectRatioIcon';
import { ListIcon } from '../icons/ListIcon';
import { SparklesIcon } from '../icons/SparklesIcon';

// Props interface
interface TabProps {
    handleApiCall: (apiFunction: () => Promise<any>, setLoading: (loading: boolean) => void, setError: (error: string | null) => void, onSuccess: (result: any) => void) => Promise<void>;
    renderResults: (loading: boolean, err: string | null, images: string[], loadingMessage?: string) => React.ReactNode;
    setSelectedImage: (src: string | null) => void;
    setGeneratedImages: (images: string[]) => void;
    generatedImages: string[];
}

const RESOLUTION_MAP: { [key: string]: ImageQuality } = {
    '2K': ImageQuality.Q_2K,
    '4K': ImageQuality.Q_4K,
    'Ultra HD': ImageQuality.Q_8K,
};

const RESOLUTION_OPTIONS = [
    { value: '2K', label: '2K' },
    { value: '4K', label: '4K' },
    { value: 'Ultra HD', label: 'Ultra HD (8K)' },
];

const ASPECT_RATIO_OPTIONS_NEW = [
    { value: '1:1 (vuông)', label: '1:1 (vuông)' },
    { value: '16:9 (Ngang)', label: '16:9 (Ngang)' },
    { value: '9:16 (Dọc)', label: '9:16 (Dọc)' },
];


const ConsistentCharacterTab: React.FC<TabProps> = ({ handleApiCall, renderResults, setSelectedImage, setGeneratedImages, generatedImages }) => {
    // State for inputs
    const [characterImages, setCharacterImages] = useState<File[]>([]);
    const [backgroundImage, setBackgroundImage] = useState<File | null>(null);
    const [sceneDescription, setSceneDescription] = useState<string>('');
    const [imageStyle, setImageStyle] = useState<string>('ultra_hd_real');
    const [modelVersion, setModelVersion] = useState<string>(ImageModel.GEMINI_FLASH_IMAGE);
    const [resolution, setResolution] = useState<string>(RESOLUTION_OPTIONS[0].value);
    const [aspectRatio, setAspectRatio] = useState<string>(ASPECT_RATIO_OPTIONS_NEW[0].value);
    const [imageCount, setImageCount] = useState<number>(4);

    // API State
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    
    const handleGenerateClick = () => {
        if (modelVersion !== 'gemini-2.5-flash-image' && modelVersion !== 'nano-banana') {
            setError("Chức năng này yêu cầu mô hình 'Gemini 2.5 Flash Image' hoặc 'Nano Banana' để đảm bảo tính đồng nhất của nhân vật. Vui lòng chọn lại mô hình.");
            return;
        }

        if (characterImages.length === 0) {
            setError("Vui lòng tải ít nhất một ảnh nhân vật.");
            return;
        }

        setGeneratedImages([]);
        setSelectedImage(null);

        const selectedStyle = ADVANCED_STYLE_OPTIONS
            .flatMap(group => group.options)
            .find(s => s.value === imageStyle);

        const styleLabel = selectedStyle ? selectedStyle.label : imageStyle;
        const styleDescription = selectedStyle ? selectedStyle.description : 'Phong cách do người dùng lựa chọn.';

        const promptTemplate = `**Nhiệm vụ: Tạo ảnh đồng nhất nhân vật bằng cách ghép chuyên nghiệp vào bối cảnh.**

**QUY TRÌNH THỰC HIỆN NGHIÊM NGẶT:**

**BƯỚC 1: PHÂN TÍCH VÀ CHUẨN BỊ NGUỒN LỰC**

1.  **Phân tích nhân vật (Character Images):**
    -   Phân tích sâu TẤT CẢ các ảnh nhân vật được cung cấp (ảnh đầu tiên, thứ hai, etc.).
    -   Mục tiêu: Hiểu rõ 100% đặc điểm khuôn mặt, vóc dáng, và nhận dạng của nhân vật từ nhiều góc độ để tạo ra một phiên bản nhân vật nhất quán.

2.  **Phân tích và DỌN DẸP Bối cảnh (Background Image - nếu có):**
    -   **YÊU CẦU QUAN TRỌNG NHẤT:** Xác định và **XÓA BỎ VĨNH VIỄN** bất kỳ người hoặc nhân vật nào có trong ảnh bối cảnh.
    -   **BẮT BUỘC:** Phục hồi lại phần nền bị che khuất một cách tự nhiên và liền mạch.
    -   **KẾT QUẢ PHẢI LÀ:** Một "SÂN KHẤU TRỐNG" (an empty stage), chỉ chứa phông nền, không còn bất kỳ dấu vết nào của nhân vật cũ. **TUYỆT ĐỐI KHÔNG GHI NHỚ VÀ KHÔNG TÁI TẠO LẠI NHÂN VẬT ĐÃ XÓA.**
    -   Giữ lại 100% ánh sáng, bóng đổ, và phong cách của bối cảnh gốc.

**BƯỚC 2: HÀNH ĐỘNG NHƯ MỘT CHUYÊN GIA GHÉP ẢNH**

1.  **Tạo nhân vật đồng nhất:**
    -   Dựa trên phân tích ở Bước 1, tạo ra một nhân vật duy nhất, đồng nhất.
    -   **QUY TẮC BẤT KHẢ XÂM PHẠM:** Khuôn mặt và các đặc điểm nhận dạng PHẢI TRÙNG KHỚP 100% với các ảnh tham chiếu.

2.  **Ghép và Dựng cảnh thông minh:**
    -   Đặt nhân vật đồng nhất đã tạo vào "sân khấu trống".
    -   **NĂNG LỰC CỐT LÕI:**
        -   **Nếu người dùng không nhập mô tả (prompt):** Bạn phải tự động hành động như một chuyên gia thiết kế hình ảnh đỉnh cao. Hãy xác định vị trí hợp lý nhất trong bối cảnh và điều chỉnh tư thế của nhân vật sao cho tự nhiên và phù hợp nhất với không gian đó, tạo cảm giác chân thật nhất.
        -   **Nếu người dùng có nhập mô tả:** Thực hiện theo mô tả đó.
    -   **ĐIỀU CHỈNH TỶ LỆ:** Tự động điều chỉnh kích thước của nhân vật để phù hợp hoàn hảo với phối cảnh của bối cảnh, tạo cảm giác chân thật về khoảng cách và chiều sâu.
    -   **KHÔNG THÊM YẾU TỐ LẠ:** Chỉ ghép nhân vật đã cho vào bối cảnh đã cho. Không thêm bất kỳ đối tượng, người, hay chi tiết nào khác không được yêu cầu.

3.  **Hoàn thiện và Xuất ảnh:**
    -   Hòa trộn liền mạch ánh sáng, bóng đổ, và tông màu của nhân vật với môi trường.
    -   Áp dụng nghiêm ngặt phong cách đã chọn lên toàn bộ hình ảnh.

**YÊU CẦU ĐẦU RA (BẮT BUỘC):**
*   **Phong cách:** ${styleLabel} (${styleDescription})
*   **Chất lượng:** ${resolution}
*   **Tỷ lệ:** ${aspectRatio}
*   **Mô tả thêm từ người dùng:** ${sceneDescription.trim() ? sceneDescription.trim() : "Không có. AI tự động bố cục một cách chuyên nghiệp."}

Kết quả cuối cùng phải là một bức ảnh chân thực, sắc nét, có bố cục chuyên nghiệp và nhân vật được giữ đồng nhất tuyệt đối.`;

        const allImages: File[] = [...characterImages];
        if (backgroundImage) {
            allImages.push(backgroundImage);
        }

        const options: MultiModalGenerationOptions = {
            images: allImages,
            prompt: promptTemplate,
            imageCount: Math.max(1, imageCount),
            quality: RESOLUTION_MAP[resolution],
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
                    Tạo Ảnh Đồng Nhất Nhân Vật
                </h2>

                <div className="space-y-4">
                     <div>
                        <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2">
                            <UsersIcon className="w-5 h-5" /> Tải ảnh nhân vật (góc/tham chiếu)
                        </label>
                        <MultiImageUploader 
                            label="Kéo thả hoặc chọn nhiều ảnh nhân vật" 
                            onFilesSelect={setCharacterImages} 
                        />
                    </div>
                    <div>
                        <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2">
                            <PhotoIcon className="w-5 h-5" /> Bối cảnh tham chiếu (tuỳ chọn)
                        </label>
                        <ImageUploader 
                            label="Tải ảnh nền/bối cảnh" 
                            onFileSelect={setBackgroundImage} 
                            className="h-32"
                        />
                    </div>

                    <div>
                        <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2">
                            <DocumentTextIcon className="w-5 h-5" /> Prompt chi tiết
                        </label>
                        <textarea 
                            value={sceneDescription}
                            onChange={(e) => setSceneDescription(e.target.value)}
                            placeholder="VD: Nhân vật đang chạy trên bãi biển buổi hoàng hôn, ánh sáng vàng dịu..."
                            className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white placeholder:text-slate-400"
                            rows={4}
                        />
                    </div>
                    
                    {/* New controls layout */}
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <Dropdown
                                icon={<SparklesIcon className="w-5 h-5" />}
                                label="Mô hình tạo ảnh"
                                options={MODEL_OPTIONS}
                                value={modelVersion}
                                onChange={(v) => setModelVersion(v)}
                            />
                            <Dropdown
                                icon={<CameraIcon />}
                                label="Chất lượng ảnh"
                                options={RESOLUTION_OPTIONS}
                                value={resolution}
                                onChange={(v) => setResolution(v)}
                            />
                            <Dropdown
                                icon={<AspectRatioIcon />}
                                label="Tỷ lệ khung hình"
                                options={ASPECT_RATIO_OPTIONS_NEW}
                                value={aspectRatio}
                                onChange={(v) => setAspectRatio(v)}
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

                <div className="flex-grow"></div>
                
                <div className="mt-auto pt-2 flex gap-3">
                    <Button 
                        onClick={handleGenerateClick} 
                        isLoading={isLoading} 
                        disabled={characterImages.length === 0}
                        className="w-full"
                    >
                        Tạo Ảnh
                    </Button>
                </div>

            </aside>
            <main className="w-[65%] lg:w-[70%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col">
                 <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2 mb-4">Kết quả</h2>
                 {renderResults(
                    isLoading,
                    error,
                    generatedImages,
                    "AI đang phân tích và tạo ảnh đồng nhất..."
                )}
            </main>
        </div>
    );
};

export default ConsistentCharacterTab;