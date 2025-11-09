

import React, { useState } from 'react';
import { ImageModel, ImageQuality, AspectRatio, GenerationOptions } from '../../types';
import { MODEL_OPTIONS, QUALITY_OPTIONS, ASPECT_RATIO_OPTIONS, ADVANCED_STYLE_OPTIONS } from '../../constants';
import { ImageUploader } from '../ImageUploader';
import { Dropdown } from '../Dropdown';
import { Button } from '../Button';
import { Accordion } from '../Accordion';
import { DownloadIcon } from '../icons/DownloadIcon';
import { CopyIcon } from '../icons/CopyIcon';
import { generateAdImages, generateAdCopy } from '../../services/geminiService';

import { ModelIcon } from '../icons/ModelIcon';
import { CameraIcon } from '../icons/CameraIcon';
import { AspectRatioIcon } from '../icons/AspectRatioIcon';
import { ListIcon } from '../icons/ListIcon';
import { StyleIcon } from '../icons/StyleIcon';
import { XCircleIcon } from '../icons/XCircleIcon';

interface TabProps {
    handleApiCall: (apiFunction: () => Promise<any>, setLoading: (loading: boolean) => void, setError: (error: string | null) => void, onSuccess: (result: any) => void) => Promise<void>;
    // FIX: Changed JSX.Element to React.ReactNode to fix "Cannot find namespace 'JSX'" error.
    renderResults: (loading: boolean, err: string | null, images: string[], loadingMessage?: string) => React.ReactNode;
    setSelectedImage: (src: string | null) => void;
    setGeneratedImages: (images: string[]) => void;
    generatedImages: string[];
}

const AdImageTab: React.FC<TabProps> = ({ handleApiCall, renderResults, setSelectedImage, setGeneratedImages, generatedImages }) => {
    const [referenceImage, setReferenceImage] = useState<File | null>(null);
    const [outfitImage, setOutfitImage] = useState<File | null>(null);
    const [accessoryImage, setAccessoryImage] = useState<File | null>(null);
    const [handheldProductImage, setHandheldProductImage] = useState<File | null>(null);
    const [styleTemplateImage, setStyleTemplateImage] = useState<File | null>(null);
    const [model, setModel] = useState<ImageModel>(ImageModel.IMAGEN_4);
    const [quality, setQuality] = useState<ImageQuality>(ImageQuality.Q_2K);
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>(AspectRatio.SQUARE);
    const [imageStyle, setImageStyle] = useState<string>('ultra_hd_real');
    const [imageCount, setImageCount] = useState<number>(4);
    const [prompt, setPrompt] = useState<string>('');
    const [productName, setProductName] = useState<string>('');
    const [productDescription, setProductDescription] = useState<string>('');
    const [isGeneratingCopy, setIsGeneratingCopy] = useState<boolean>(false);
    const [adCopySuggestions, setAdCopySuggestions] = useState<string[]>([]);
    const [copySuccess, setCopySuccess] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const handleAdReferenceImageSelect = (file: File | null) => {
        setReferenceImage(file);
        if (file) {
            setModel(ImageModel.GEMINI_FLASH_IMAGE);
        } else {
            setModel(ImageModel.IMAGEN_4);
        }
    };

    const handleGenerateAdCopy = () => {
        setAdCopySuggestions([]);
        handleApiCall(
            () => generateAdCopy(productName, productDescription),
            setIsGeneratingCopy,
            setError,
            (suggestions) => {
                setAdCopySuggestions(suggestions);
            }
        );
    };

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text).then(() => {
            setCopySuccess('Đã sao chép!');
            setTimeout(() => setCopySuccess(''), 2000);
        }, (err) => {
            console.error('Lỗi sao chép: ', err);
            setCopySuccess('Lỗi sao chép!');
             setTimeout(() => setCopySuccess(''), 2000);
        });
    };

    const handleGenerateClick = () => {
        setGeneratedImages([]);
        setSelectedImage(null);
        const options: GenerationOptions = {
            referenceImage, outfitImage, accessoryImage, handheldProductImage, styleTemplateImage,
            model, quality, aspectRatio, imageStyle,
            imageCount: Math.max(1, imageCount),
            prompt, productName, productDescription,
        };
        handleApiCall(
            () => generateAdImages(options),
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
                <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2">Bảng điều khiển</h2>
                <div className="space-y-4">
                    <div>
                        <h3 className="text-base font-semibold text-slate-300 mb-2">Ảnh gốc / Tham chiếu</h3>
                        <ImageUploader label="Ảnh tham chiếu" onFileSelect={handleAdReferenceImageSelect} className="h-[140px]"/>
                    </div>
                    <div>
                        <h3 className="text-base font-semibold text-slate-300 mb-2">Ảnh thành phần</h3>
                        <div className="grid grid-cols-4 gap-3">
                            <div className="flex flex-col items-center">
                                <ImageUploader label="" onFileSelect={setOutfitImage} className="w-full aspect-square" />
                                <span className="text-xs text-slate-400 mt-2">Trang phục</span>
                            </div>
                            <div className="flex flex-col items-center">
                                <ImageUploader label="" onFileSelect={setAccessoryImage} className="w-full aspect-square" />
                                <span className="text-xs text-slate-400 mt-2">Phụ kiện</span>
                            </div>
                            <div className="flex flex-col items-center">
                                <ImageUploader label="" onFileSelect={setHandheldProductImage} className="w-full aspect-square" />
                                <span className="text-xs text-slate-400 mt-2">Cầm tay</span>
                            </div>
                            <div className="flex flex-col items-center">
                                <ImageUploader label="" onFileSelect={setStyleTemplateImage} className="w-full aspect-square" />
                                <span className="text-xs text-slate-400 mt-2">Theo mẫu</span>
                            </div>
                        </div>
                    </div>
                </div>
                <Accordion title="Thông tin Sản phẩm & Nội dung QC">
                    <div className="space-y-4">
                        <div>
                            <label className="text-sm font-medium text-slate-300 mb-1 block">Tên sản phẩm</label>
                            <input type="text" value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="Ví dụ: Giày thể thao X-Runner" className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-slate-300 mb-1 block">Mô tả/Điểm nổi bật</label>
                            <textarea value={productDescription} onChange={(e) => setProductDescription(e.target.value)} placeholder="Ví dụ: Siêu nhẹ, thoáng khí, phù hợp chạy bộ" className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition resize-none text-white" rows={3} />
                        </div>
                        <Button onClick={handleGenerateAdCopy} isLoading={isGeneratingCopy}>Gợi ý Slogan/Content</Button>
                        {adCopySuggestions.length > 0 && (
                            <div className="space-y-2 pt-2">
                                <h4 className="text-sm font-semibold text-slate-300">Gợi ý:</h4>
                                <ul className="space-y-2">
                                    {adCopySuggestions.map((text, index) => (
                                        <li key={index} className="flex items-center justify-between bg-slate-700/50 p-2 rounded-md text-sm">
                                            <span className="flex-1 pr-2">{text}</span>
                                            <button onClick={() => handleCopy(text)} className="p-1 text-slate-400 hover:text-sky-400 transition" title="Sao chép"><CopyIcon className="w-4 h-4" /></button>
                                        </li>
                                    ))}
                                </ul>
                                {copySuccess && <p className="text-xs text-green-400 text-center pt-1">{copySuccess}</p>}
                            </div>
                        )}
                    </div>
                </Accordion>
                <div className="space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Dropdown icon={<ModelIcon />} label="Mô hình tạo ảnh" options={MODEL_OPTIONS} value={model} onChange={(v) => setModel(v as ImageModel)} disabled={!!referenceImage} />
                        <Dropdown icon={<CameraIcon />} label="Chất lượng ảnh" options={QUALITY_OPTIONS} value={quality} onChange={(v) => setQuality(v as ImageQuality)} />
                        <Dropdown icon={<AspectRatioIcon />} label="Tỷ lệ khung hình" options={ASPECT_RATIO_OPTIONS} value={aspectRatio} onChange={(v) => setAspectRatio(v as AspectRatio)} />
                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300"><ListIcon />Số lượng</label>
                            <input type="number" value={imageCount} onChange={(e) => setImageCount(parseInt(e.target.value, 10))} min="1" max="10" className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white" />
                        </div>
                    </div>
                        <Dropdown icon={<StyleIcon />} label="Phong cách hình ảnh" options={ADVANCED_STYLE_OPTIONS} value={imageStyle} onChange={(v) => setImageStyle(v)} />
                </div>
                <div className="flex-grow flex flex-col space-y-2">
                    <div className="flex justify-between items-center">
                        <label className="text-base font-semibold text-slate-300">Mô tả bối cảnh & Dáng điệu</label>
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
                    <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Bối cảnh, màu sắc, góc chụp, và tư thế mong muốn..." className="w-full flex-grow p-3 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition resize-none text-white placeholder:text-slate-400" rows={5} />
                </div>
                <Button onClick={handleGenerateClick} isLoading={isLoading}>TẠO ẢNH</Button>
            </aside>
            <main className="w-[65%] lg:w-[70%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col">
                    <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2 mb-4">Kết quả</h2>
                    {renderResults(isLoading, error, generatedImages)}
            </main>
        </div>
    );
};

export default AdImageTab;