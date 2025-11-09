import React, { useState, useEffect, useCallback } from 'react';
import { clearApiKey, hasApiKey, getApiKey, setApiKey } from './services/apiKeyService';

import { Header } from './components/Header';
import { ImageModal } from './components/ImageModal';
import { ApiKeyModal } from './components/ApiKeyModal';
import { Spinner } from './components/Spinner';
import { ApiKeyManager } from './components/ApiKeyManager';
import { UpdateNotification } from './components/UpdateNotification';

import { DownloadIcon } from './components/icons/DownloadIcon';
import { PencilIcon } from './components/icons/PencilIcon';
import { FilmIcon } from './components/icons/FilmIcon';
import { XCircleIcon } from './components/icons/XCircleIcon';
// FIX: Import SparklesIcon to resolve 'Cannot find name' error.
import { SparklesIcon } from './components/icons/SparklesIcon';

import { editImageWithBase64, generateVideoFromImage, generateImageFromMultipleInputs } from './services/geminiService';
import { downloadImage, downloadAllImages, dataUrlToFile } from './utils/fileUtils';
import { ImageQuality, UnifiedVideoModel, MultiModalGenerationOptions, UploadedImage, VideoScriptResult, CharacterImageState, VideoTask } from './types';
import { UNIFIED_VIDEO_MODEL_OPTIONS, SCRIPT_TARGET_MODEL_OPTIONS, PREVIOUS_APP_VIDEO_MODELS, MODEL_OPTIONS, PREVIOUS_APP_IMAGE_MODELS } from './constants';
import { Dropdown } from './components/Dropdown';
import { Button } from './components/Button';
import { MultiImageUploader } from './components/MultiImageUploader';

// Import Tab Components
import AdImageTab from './components/tabs/AdImageTab';
import TextToImageTab from './components/tabs/TextToImageTab';
import ProfilePhotoTab from './components/tabs/ProfilePhotoTab';
import TemplateImageTab from './components/tabs/TemplateImageTab';
import IdPhotoTab from './components/tabs/IdPhotoTab';
import EnhanceDetailTab from './components/tabs/EnhanceDetailTab';
import ChangeOutfitTab from './components/tabs/ChangeOutfitTab';
import ConsistentCharacterTab from './components/tabs/ConsistentCharacterTab';
import VideoStudioTab from './components/tabs/VideoScriptGeneratorTab'; // Renamed conceptually to VideoStudioTab
import VideoGenerationTab from './components/tabs/VideoGenerationTab';
import AiContentTab from './components/tabs/AiContentTab';
import FashionImageTab from './components/tabs/FashionImageTab';


const App: React.FC = () => {
    const [activeTab, setActiveTab] = useState<string>('text-to-image');

    // Shared state for post-generation editing/video creation
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [editImages, setEditImages] = useState<File[]>([]);
    const [editPrompt, setEditPrompt] = useState<string>('');
    const [isEditingImage, setIsEditingImage] = useState<boolean>(false);
    const [videoPrompt, setVideoPrompt] = useState<string>('');
    const [selectedVideoModel, setSelectedVideoModel] = useState<UnifiedVideoModel>(UNIFIED_VIDEO_MODEL_OPTIONS[0].value as UnifiedVideoModel);
    const [isGeneratingVideo, setIsGeneratingVideo] = useState<boolean>(false);
    const [videoGenerationStatus, setVideoGenerationStatus] = useState<string>('');
    const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
    const [postGenerationError, setPostGenerationError] = useState<string | null>(null);
    const [modalImageSrc, setModalImageSrc] = useState<string | null>(null);

    // API Key State
    const [isGoogleKeySet, setIsGoogleKeySet] = useState(false);
    const [isCheckingApiKey, setIsCheckingApiKey] = useState(true);
    const [apiKeyError, setApiKeyError] = useState<string | null>(null);
    const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);

    // Store all generated images from all tabs to allow cross-tab editing
    const [allGeneratedImages, setAllGeneratedImages] = useState<Record<string, string[]>>({});

    // Shared state for the video generation queue
    const [videoTasks, setVideoTasks] = useState<VideoTask[]>([]);

    // Store the generated video script to persist it across tab switches
    const [videoScriptResult, setVideoScriptResult] = useState<VideoScriptResult | null>(null);
    const [characterImages, setCharacterImages] = useState<CharacterImageState>({});

    // Update Notification State
    const [newAvailableModels, setNewAvailableModels] = useState<{ value: string; label: string; }[]>([]);
    const [showUpdateBanner, setShowUpdateBanner] = useState(false);

    useEffect(() => {
        setIsCheckingApiKey(true);
        setIsGoogleKeySet(hasApiKey('google'));
        setIsCheckingApiKey(false);

        // Check for new video models
        const LATEST_VIDEO_MODELS = [...UNIFIED_VIDEO_MODEL_OPTIONS, ...SCRIPT_TARGET_MODEL_OPTIONS];
        const PREVIOUS_VIDEO_MODELS_SET = new Set(PREVIOUS_APP_VIDEO_MODELS);
        const uniqueLatestVideoModels = Array.from(new Map(LATEST_VIDEO_MODELS.map(item => [item.value, item])).values());
        const foundNewVideoModels = uniqueLatestVideoModels.filter(model => !PREVIOUS_VIDEO_MODELS_SET.has(model.value));

        // Check for new image models
        const LATEST_IMAGE_MODELS = MODEL_OPTIONS;
        const PREVIOUS_IMAGE_MODELS_SET = new Set(PREVIOUS_APP_IMAGE_MODELS);
        const foundNewImageModels = LATEST_IMAGE_MODELS.filter(model => !PREVIOUS_IMAGE_MODELS_SET.has(model.value));

        // Combine all new models
        const allNewModels = [...foundNewVideoModels, ...foundNewImageModels];

        if (allNewModels.length > 0) {
            const dismissedKey = 'dismissed-models-' + allNewModels.map(m => m.value).join(',');
            if (localStorage.getItem(dismissedKey) !== 'true') {
                setNewAvailableModels(allNewModels);
                setShowUpdateBanner(true);
            }
        }
    }, []);
    
    const handleDismissUpdateBanner = () => {
        setShowUpdateBanner(false);
        const dismissedKey = 'dismissed-models-' + newAvailableModels.map(m => m.value).join(',');
        localStorage.setItem(dismissedKey, 'true');
    };

    const handleApiCall = useCallback(async <T,>(
        apiFunction: () => Promise<T>,
        setLoading: (loading: boolean) => void,
        setError: (error: string | null) => void,
        onSuccess: (result: T) => void
    ) => {
        setLoading(true);
        setError(null);
        try {
            const result = await apiFunction();
            onSuccess(result);
        } catch (e: any) {
            console.error("API Call failed:", e);
            const errorMessage = e.message || e.toString() || '';
            if (
                (
                    errorMessage.includes('API key not valid') ||
                    errorMessage.includes('API key is invalid') ||
                    errorMessage.includes('permission to access') ||
                    /\[400 Bad Request\]/.test(errorMessage) ||
                    errorMessage.includes('Invalid API key')
                ) && !errorMessage.includes('billing enabled')
            ) {
                clearApiKey('google');
                setApiKeyError('API Key không hợp lệ hoặc đã hết hạn. Vui lòng nhập lại.');
                setIsGoogleKeySet(false);
                setError(null);
                setIsApiKeyModalOpen(true); // Open modal on error
            } else if (
                errorMessage.includes('quota') ||
                errorMessage.includes('429') ||
                errorMessage.includes('RESOURCE_EXHAUSTED') ||
                errorMessage.includes('billing enabled')
            ) {
                clearApiKey('google');
                setApiKeyError('API Key của bạn đã hết hạn ngạch (quota) hoặc dự án chưa bật thanh toán. Vui lòng nhập một API Key khác hoặc bật thanh toán cho dự án của bạn để tiếp tục.');
                setIsGoogleKeySet(false);
                setError(null);
                setIsApiKeyModalOpen(true); // Open modal on error
            } else {
                setError(errorMessage || 'Đã có lỗi xảy ra. Vui lòng thử lại.');
            }
        } finally {
            setLoading(false);
        }
    }, []);

    const handleSaveApiKey = () => {
        setIsApiKeyModalOpen(false);
        const googleKeyExists = hasApiKey('google');
        setIsGoogleKeySet(googleKeyExists);
        if (googleKeyExists) {
            setApiKeyError(null);
        }
    };

    const handleSelectImage = (src: string) => {
        setSelectedImage(src);
        setEditImages([]);
        setGeneratedVideoUrl(null);
        setPostGenerationError(null);
        setEditPrompt('');
        setVideoPrompt('');
    };
    
    const handleSetGeneratedImages = (tabId: string, images: string[]) => {
        setAllGeneratedImages(prev => ({...prev, [tabId]: images}));
    };

    const handleEditImage = async () => {
        if (!selectedImage || (!editPrompt && editImages.length === 0)) return;

        const updateAllLists = (oldSrc: string, newSrc: string) => {
            const updatedAllImages = { ...allGeneratedImages };
            for(const tabId in updatedAllImages) {
                updatedAllImages[tabId] = updatedAllImages[tabId].map(img => img === oldSrc ? newSrc : img);
            }
            setAllGeneratedImages(updatedAllImages);
        };

        if (editImages.length > 0) {
            // Multi-modal edit
            handleApiCall(
                async () => {
                    const baseImageFile = await dataUrlToFile(selectedImage, 'base-image.png', 'image/png');
                    const allImages = [baseImageFile, ...editImages];

                    const basePrompt = `Nhiệm vụ: Ghép ảnh.
- Ảnh đầu tiên là ảnh nền chính.
- Lấy các đối tượng/chi tiết từ các ảnh còn lại và ghép chúng vào ảnh nền một cách tự nhiên và hợp lý.
- Giữ nguyên phong cách và không khí của ảnh nền.`;
                    
                    const userPromptPart = editPrompt ? `\n- Yêu cầu thêm từ người dùng: "{USER_TEXT}"` : '';
                    const finalPromptTemplate = basePrompt + userPromptPart;

                    const options: MultiModalGenerationOptions = {
                        images: allImages,
                        prompt: finalPromptTemplate,
                        userText: editPrompt,
                        imageCount: 1,
                        quality: ImageQuality.Q_4K,
                    };
                    const results = await generateImageFromMultipleInputs(options);
                    if (results.length > 0) {
                        return results[0];
                    }
                    throw new Error('Chỉnh sửa không tạo ra được ảnh nào.');
                },
                setIsEditingImage,
                setPostGenerationError,
                (newImageSrc) => {
                    const oldImageSrc = selectedImage;
                    setSelectedImage(newImageSrc);
                    updateAllLists(oldImageSrc, newImageSrc);
                    setEditImages([]);
                    setEditPrompt('');
                }
            );
        } else {
            // Text-only edit
            handleApiCall(
                () => editImageWithBase64(selectedImage, editPrompt, ImageQuality.Q_4K),
                setIsEditingImage,
                setPostGenerationError,
                (newImageSrc) => {
                    const oldImageSrc = selectedImage;
                    setSelectedImage(newImageSrc);
                    updateAllLists(oldImageSrc, newImageSrc);
                }
            );
        }
    };
    
    const handleGenerateVideo = async () => {
        if (!selectedImage) return;
        
        setIsGeneratingVideo(true);
        setGeneratedVideoUrl(null);
        setPostGenerationError(null);

        const finalVideoPrompt = videoPrompt || 'Hãy tạo chuyển động tự nhiên và chân thật nhất cho ảnh';
        
        try {
            const videoUrl = await generateVideoFromImage(
                selectedImage,
                finalVideoPrompt,
                selectedVideoModel,
                (status) => setVideoGenerationStatus(status)
            );
            setGeneratedVideoUrl(videoUrl);
        } catch (e: any) {
             const errorMessage = e.message || e.toString() || '';
             if (
                (
                    errorMessage.includes('API key not valid') ||
                    errorMessage.includes('API key is invalid') ||
                    errorMessage.includes('permission to access') ||
                    errorMessage.includes('Requested entity was not found') ||
                    /\[400 Bad Request\]/.test(errorMessage) ||
                    errorMessage.includes('Chưa cung cấp Google AI API Key')
                ) && !errorMessage.includes('billing enabled')
             ) {
                 clearApiKey('google');
                 setApiKeyError('Yêu cầu API Key để tạo video. Vui lòng nhập Key hợp lệ và thử lại.');
                 setIsGoogleKeySet(false);
                 setPostGenerationError(null);
                 setIsApiKeyModalOpen(true);
             } else if (
                (
                    errorMessage.includes('quota') ||
                    errorMessage.includes('429') ||
                    errorMessage.includes('RESOURCE_EXHAUSTED') ||
                    errorMessage.includes('billing enabled')
                )
             ) {
                clearApiKey('google');
                setApiKeyError('API Key của bạn đã hết hạn ngạch (quota) để tạo video hoặc dự án chưa bật thanh toán. Vui lòng nhập một API Key khác hoặc bật thanh toán cho dự án của bạn để tiếp tục.');
                setIsGoogleKeySet(false);
                setPostGenerationError(null);
                setIsApiKeyModalOpen(true);
             } else {
                setPostGenerationError(errorMessage || 'Lỗi khi tạo video.');
             }
        } finally {
            setIsGeneratingVideo(false);
        }
    };

    const renderSmartGrid = (images: string[]) => {
        const renderImageCell = (src: string, index: number, className: string = '') => (
            <div key={index} className={className}>
                <div
                    className={`group relative rounded-lg overflow-hidden shadow-lg h-full w-full bg-slate-700 cursor-zoom-in transition-all ${selectedImage === src ? 'border-2 border-sky-500' : 'border-2 border-transparent'}`}
                    onClick={() => handleSelectImage(src)}
                    onDoubleClick={() => setModalImageSrc(src)}
                >
                    <img src={src} alt={`Generated result ${index + 1}`} className="w-full h-full object-cover"/>
                    <div className="absolute inset-0 bg-black bg-opacity-0 transition-all duration-300 flex items-end justify-end p-2">
                         <button
                            onClick={(e) => { e.stopPropagation(); downloadImage(src, `generated-image-${index + 1}.png`)}}
                            className="opacity-0 group-hover:opacity-100 transform group-hover:scale-100 scale-90 transition-all duration-300 flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white w-10 h-10 rounded-full shadow-xl"
                            aria-label="Tải ảnh"
                            title="Tải ảnh"
                        >
                           <DownloadIcon className="w-5 h-5"/>
                        </button>
                    </div>
                </div>
            </div>
        );

        const count = images.length;

        switch (count) {
            case 1:
                return (
                    <div className="flex justify-center items-center h-full p-4">
                        <div
                            className={`group relative rounded-lg shadow-lg cursor-zoom-in transition-all max-w-full max-h-full ${selectedImage === images[0] ? 'border-2 border-sky-500' : 'border-2 border-transparent'}`}
                            onClick={() => handleSelectImage(images[0])}
                            onDoubleClick={() => setModalImageSrc(images[0])}
                        >
                            <img src={images[0]} alt="Generated result 1" className="block rounded-lg max-w-full max-h-full object-contain"/>
                            <div className="absolute inset-0 bg-black bg-opacity-0 transition-all duration-300 flex items-end justify-end p-2">
                                <button
                                    onClick={(e) => { e.stopPropagation(); downloadImage(images[0], `generated-image-1.png`)}}
                                    className="opacity-0 group-hover:opacity-100 transform group-hover:scale-100 scale-90 transition-all duration-300 flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white w-10 h-10 rounded-full shadow-xl"
                                    aria-label="Tải ảnh"
                                    title="Tải ảnh"
                                >
                                <DownloadIcon className="w-5 h-5"/>
                                </button>
                            </div>
                        </div>
                    </div>
                );
            case 2:
                return (
                    <div className="grid grid-cols-2 gap-4">
                        {images.map((src, i) => renderImageCell(src, i))}
                    </div>
                );
            case 3:
                return (
                    <div className="grid grid-cols-3 grid-rows-2 gap-4">
                        {renderImageCell(images[0], 0, 'col-span-2 row-span-2')}
                        {renderImageCell(images[1], 1, 'col-span-1 row-span-1')}
                        {renderImageCell(images[2], 2, 'col-span-1 row-span-1')}
                    </div>
                );
            case 4:
                return (
                    <div className="grid grid-cols-2 grid-rows-2 gap-4">
                        {images.map((src, i) => renderImageCell(src, i))}
                    </div>
                );
            case 5:
                 return (
                    <div className="grid grid-cols-6 grid-rows-2 gap-4">
                        {renderImageCell(images[0], 0, 'col-span-3 row-span-1')}
                        {renderImageCell(images[1], 1, 'col-span-3 row-span-1')}
                        {renderImageCell(images[2], 2, 'col-span-2 row-span-1')}
                        {renderImageCell(images[3], 3, 'col-span-2 row-span-1')}
                        {renderImageCell(images[4], 4, 'col-span-2 row-span-1')}
                    </div>
                );
            case 6:
                return (
                    <div className="grid grid-cols-3 grid-rows-2 gap-4">
                        {images.map((src, i) => renderImageCell(src, i))}
                    </div>
                );
            case 7:
                 return (
                    <div className="grid grid-cols-12 grid-rows-2 gap-4">
                        {renderImageCell(images[0], 0, 'col-span-4 row-span-1')}
                        {renderImageCell(images[1], 1, 'col-span-4 row-span-1')}
                        {renderImageCell(images[2], 2, 'col-span-4 row-span-1')}
                        {renderImageCell(images[3], 3, 'col-span-3 row-span-1')}
                        {renderImageCell(images[4], 4, 'col-span-3 row-span-1')}
                        {renderImageCell(images[5], 5, 'col-span-3 row-span-1')}
                        {renderImageCell(images[6], 6, 'col-span-3 row-span-1')}
                    </div>
                );
            case 8:
                return (
                    <div className="grid grid-cols-4 grid-rows-2 gap-4">
                        {images.map((src, i) => renderImageCell(src, i))}
                    </div>
                );
            default: // for 9+ images
                return (
                    <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
                        {images.map((src, i) => <div className="aspect-square">{renderImageCell(src, i)}</div>)}
                    </div>
                );
        }
    }

    const renderResults = (loading: boolean, err: string | null, images: string[], loadingMessage?: string) => (
        <>
            {loading ? (
                <Spinner message={loadingMessage} />
            ) : err ? (
                <div className="m-auto text-center">
                    <p className="text-red-400 font-semibold">{err}</p>
                </div>
            ) : images.length > 0 ? (
               <div className="flex flex-col h-full">
                   <div className="flex justify-between items-center mb-4">
                       <p className="text-sm text-slate-400">Chọn một ảnh để chỉnh sửa hoặc tạo video.</p>
                       <button
                           onClick={() => downloadAllImages(images)}
                           className="flex items-center gap-2 bg-slate-700 text-slate-200 font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-slate-600 transition"
                       >
                           <DownloadIcon className="w-5 h-5" />
                           Tải tất cả ({images.length})
                       </button>
                   </div>
                   <div className="flex-grow overflow-y-auto pr-2 -mr-2">
                        {renderSmartGrid(images)}
                   </div>
               </div>
            ) : (
                <div className="m-auto text-center text-slate-500">
                    <h2 className="text-2xl font-semibold mb-2">Sẵn sàng sáng tạo!</h2>
                    <p>Điền các tuỳ chọn và nhấn nút để bắt đầu.</p>
                </div>
            )}
        </>
    );

    if (isCheckingApiKey) {
        return (
            <div className="bg-slate-900 min-h-screen flex items-center justify-center">
                <Spinner message="Đang tải ứng dụng..." />
            </div>
        );
    }
    
    if (!isGoogleKeySet && !isApiKeyModalOpen) {
        return <ApiKeyModal onSave={handleSaveApiKey} initialError={apiKeyError} onClose={() => {}} />;
    }

    const commonTabProps = {
        handleApiCall,
        setSelectedImage,
        setModalImageSrc,
        renderResults,
        setGeneratedImages: (images: string[]) => handleSetGeneratedImages(activeTab, images),
        generatedImages: allGeneratedImages[activeTab] || [],
    };

    return (
        <div className="bg-slate-900 min-h-screen font-sans text-slate-200 flex flex-col">
            <header className="relative text-center pt-6 pb-2">
                <h1 className="text-4xl font-bold flex items-center justify-center gap-3 bg-gradient-to-r from-cyan-400 to-fuchsia-500 text-transparent bg-clip-text">
                    <SparklesIcon className="w-8 h-8 text-cyan-400" />
                    NGUYỄN PHONG AI
                </h1>
                <p className="text-slate-400 mt-2">Tạo ảnh quảng cáo & poster chuyên nghiệp với AI</p>
                {!isCheckingApiKey && (
                    <ApiKeyManager isConnected={isGoogleKeySet} onOpen={() => setIsApiKeyModalOpen(true)} />
                )}
            </header>
            
            {showUpdateBanner && (
                <UpdateNotification
                    newModels={newAvailableModels}
                    onDismiss={handleDismissUpdateBanner}
                />
            )}
            
            <Header activeTab={activeTab} setActiveTab={setActiveTab} />
            
            <main className="flex-grow">
                {(() => {
                    switch (activeTab) {
                        case 'ad-image':
                            return <AdImageTab {...commonTabProps} />;
                        case 'text-to-image':
                            return <TextToImageTab {...commonTabProps} />;
                        case 'fashion-image':
                            return <FashionImageTab {...commonTabProps} />;
                        case 'profile-photo':
                            return <ProfilePhotoTab {...commonTabProps} />;
                        case 'template-image':
                             return <TemplateImageTab {...commonTabProps} />;
                        case 'id-photo':
                            return <IdPhotoTab {...commonTabProps} />;
                        case 'enhance-detail':
                            return <EnhanceDetailTab {...commonTabProps} />;
                        case 'change-outfit':
                            return <ChangeOutfitTab {...commonTabProps} />;
                        case 'consistent-character':
                            return <ConsistentCharacterTab {...commonTabProps} />;
                        case 'video-studio':
                            return <VideoStudioTab 
                                handleApiCall={handleApiCall} 
                                videoScriptResult={videoScriptResult}
                                setVideoScriptResult={setVideoScriptResult}
                                characterImages={characterImages}
                                setCharacterImages={setCharacterImages}
                                setVideoTasks={setVideoTasks}
                            />;
                        case 'video-generation':
                            return <VideoGenerationTab 
                                handleApiCall={handleApiCall} 
                                tasks={videoTasks}
                                setTasks={setVideoTasks}
                            />;
                        case 'ai-content':
                            return <AiContentTab handleApiCall={handleApiCall} />;
                        default:
                            return <div className="p-6 text-center text-slate-500">Chọn một chức năng để bắt đầu.</div>;
                    }
                })()}
            </main>
            
            {selectedImage && (
                <footer className="p-4 lg:p-6 bg-slate-800 rounded-lg shadow-2xl mt-6 mx-4 lg:mx-6">
                    <div className="flex justify-between items-center border-b-2 border-sky-400/30 pb-2 mb-4">
                        <h2 className="text-xl font-bold text-sky-400">Chỉnh sửa & Tạo Video</h2>
                        <button onClick={() => setSelectedImage(null)} className="text-slate-400 hover:text-white text-2xl font-bold" aria-label="Đóng">&times;</button>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-1">
                            <img src={selectedImage} alt="Selected for editing" className="rounded-lg w-full object-contain bg-slate-900/50" />
                        </div>
                        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="bg-slate-900/50 p-4 rounded-lg flex flex-col">
                                <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                                    <PencilIcon className="w-5 h-5" />
                                    Chỉnh sửa ảnh
                                </h3>
                                <div className="mb-3">
                                    <MultiImageUploader
                                        label="Tải ảnh để ghép hoặc dán ảnh vào đây"
                                        onFilesSelect={setEditImages}
                                        key={selectedImage}
                                    />
                                </div>
                                <div className="flex-grow flex flex-col space-y-2">
                                    <div className="flex justify-between items-center">
                                        <label className="text-sm font-medium text-slate-300">Mô tả chỉnh sửa</label>
                                        {editPrompt.trim() && (
                                            <button
                                                onClick={() => setEditPrompt('')}
                                                className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-red-400 transition-colors"
                                                title="Xóa prompt"
                                            >
                                                <XCircleIcon className="w-4 h-4" />
                                                Xóa
                                            </button>
                                        )}
                                    </div>
                                    <textarea value={editPrompt} onChange={(e) => setEditPrompt(e.target.value)} placeholder="Mô tả cách chỉnh sửa hoặc ghép các ảnh..." className="w-full flex-grow p-3 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition resize-none text-white placeholder:text-slate-400" rows={2} />
                                </div>
                                <div className="flex items-center gap-4 mt-auto pt-4">
                                    <Button onClick={handleEditImage} isLoading={isEditingImage} disabled={!editPrompt && editImages.length === 0} className="flex-grow">Áp dụng chỉnh sửa</Button>
                                    <button onClick={() => downloadImage(selectedImage, 'image.png')} className="p-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition" aria-label="Tải ảnh">
                                        <DownloadIcon className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                            <div className="bg-slate-900/50 p-4 rounded-lg flex flex-col">
                                <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                                    <FilmIcon className="w-5 h-5 text-amber-400"/>
                                    Mới: Tạo Video từ ảnh
                                </h3>
                                <p className="text-xs text-slate-400 mb-2">Tạo một video ngắn dựa trên hình ảnh đã chọn và mô tả của bạn. (Lưu ý: Quá trình này có thể mất vài phút)</p>
                                <div className="flex-grow flex flex-col space-y-2">
                                    <div className="flex justify-between items-center">
                                        <label className="text-sm font-medium text-slate-300">Mô tả video</label>
                                        {videoPrompt.trim() && (
                                            <button
                                                onClick={() => setVideoPrompt('')}
                                                className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-red-400 transition-colors"
                                                title="Xóa prompt"
                                            >
                                                <XCircleIcon className="w-4 h-4" />
                                                Xóa
                                            </button>
                                        )}
                                    </div>
                                    <textarea value={videoPrompt} onChange={(e) => setVideoPrompt(e.target.value)} placeholder="VD: Chú mèo di chuyển mắt và vẫy đuôi nhẹ nhàng, có tuyết rơi xung quanh..." className="w-full flex-grow p-3 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition resize-none text-white placeholder:text-slate-400" rows={2} />
                                </div>
                                <div className="mt-2">
                                    <Dropdown label="Mô hình Video" options={UNIFIED_VIDEO_MODEL_OPTIONS} value={selectedVideoModel} onChange={(v) => setSelectedVideoModel(v as UnifiedVideoModel)} />
                                </div>
                                <div className="mt-auto pt-4">
                                    <div className="flex items-center gap-4">
                                        <Button
                                            onClick={handleGenerateVideo}
                                            isLoading={isGeneratingVideo}
                                            className="flex-1"
                                        >
                                            Tạo Video
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                     {(isGeneratingVideo || generatedVideoUrl || postGenerationError) && (
                        <div className="mt-6 text-center p-4 bg-slate-900/50 rounded-lg">
                            {isGeneratingVideo && <Spinner message={videoGenerationStatus} />}
                            {postGenerationError && <p className="text-red-400 font-semibold">{postGenerationError}</p>}
                            {generatedVideoUrl && (
                                <div>
                                     <h3 className="text-lg font-semibold mb-4 text-green-400">Video của bạn đã sẵn sàng!</h3>
                                     <video src={generatedVideoUrl} controls autoPlay loop className="max-w-2xl w-full mx-auto rounded-lg shadow-lg" />
                                </div>
                            )}
                        </div>
                    )}
                </footer>
             )}
             {modalImageSrc && <ImageModal src={modalImageSrc} onClose={() => setModalImageSrc(null)} />}
             {isApiKeyModalOpen && <ApiKeyModal onClose={() => setIsApiKeyModalOpen(false)} onSave={handleSaveApiKey} initialError={apiKeyError} />}
        </div>
    );
};

export default App;