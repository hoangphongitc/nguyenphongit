

import React, { useState, useEffect } from 'react';
import { ImageUploader } from '../ImageUploader';
import { Dropdown } from '../Dropdown';
import { Button } from '../Button';
import { Spinner } from '../Spinner';
import { CopyIcon } from '../icons/CopyIcon';
import { generateVideoScript, generateImageFromPrompt, generateVideoForTask } from '../../services/geminiService';
import { VideoScriptResult, Scene, Character, CharacterImagePrompt, ImageQuality, AspectRatio, CharacterImageState, UnifiedVideoModel, VideoTask, VideoInputType } from '../../types';
import { UsersIcon } from '../icons/UsersIcon';
import { FilmIcon } from '../icons/FilmIcon';
import { DocumentTextIcon } from '../icons/DocumentTextIcon';
import { ClockIcon } from '../icons/ClockIcon';
import { PhotoIcon } from '../icons/PhotoIcon';
import { DownloadIcon } from '../icons/DownloadIcon';
import { downloadImage } from '../../utils/fileUtils';
import { UNIFIED_VIDEO_MODEL_OPTIONS, VIDEO_QUALITY_OPTIONS, ASPECT_RATIO_OPTIONS, SCRIPT_TARGET_MODEL_OPTIONS } from '../../constants';
import { VideoCameraIcon } from '../icons/VideoCameraIcon';
import { QueueListIcon } from '../icons/QueueListIcon';
import { ModelIcon } from '../icons/ModelIcon';

interface TabProps {
    handleApiCall: (apiFunction: () => Promise<any>, setLoading: (loading: boolean) => void, setError: (error: string | null) => void, onSuccess: (result: any) => void) => Promise<void>;
    videoScriptResult: VideoScriptResult | null;
    setVideoScriptResult: (result: VideoScriptResult | null) => void;
    characterImages: CharacterImageState;
    setCharacterImages: React.Dispatch<React.SetStateAction<CharacterImageState>>;
    setVideoTasks: React.Dispatch<React.SetStateAction<VideoTask[]>>;
}

const STYLE_OPTIONS = [
    { value: 'Hành động', label: 'Hành động (Action)' },
    { value: 'Hài kịch', label: 'Hài kịch (Comedy)' },
    { value: 'Chính kịch', label: 'Chính kịch (Drama)' },
    { value: 'Kinh dị', label: 'Kinh dị (Horror)' },
    { value: 'Lãng mạn', label: 'Lãng mạn (Romance)' },
    { value: 'Khoa học viễn tưởng', label: 'Khoa học viễn tưởng (Sci-Fi)' },
    { value: 'Quảng cáo sản phẩm', label: 'Quảng cáo sản phẩm (Commercial)' },
];


const VideoScriptGeneratorTab: React.FC<TabProps> = ({ handleApiCall, videoScriptResult, setVideoScriptResult, characterImages, setCharacterImages, setVideoTasks }) => {
    const [idea, setIdea] = useState('');
    const [duration, setDuration] = useState('');
    const [style, setStyle] = useState(STYLE_OPTIONS[0].value);
    const [scriptTargetModel, setScriptTargetModel] = useState<string>(UnifiedVideoModel.VEO_3_1_FAST);
    const [referenceImage, setReferenceImage] = useState<File | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [copySuccess, setCopySuccess] = useState('');

    // State for video generation
    const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
    const [videoUrl, setVideoUrl] = useState<string | null>(null);
    const [videoError, setVideoError] = useState<string | null>(null);
    const [videoStatus, setVideoStatus] = useState('');
    const [videoModel, setVideoModel] = useState<UnifiedVideoModel>(UnifiedVideoModel.VEO_3_1_FAST);
    const [videoQuality, setVideoQuality] = useState<'720p' | '1080p'>('720p');
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>(AspectRatio.LANDSCAPE_16_9);
    
    useEffect(() => {
        if (videoModel === UnifiedVideoModel.VEO_3_1_FAST) {
            setVideoQuality('720p');
        }
    }, [videoModel]);


    const handleGenerateClick = () => {
        if (!idea.trim()) {
            setError("Vui lòng nhập ý tưởng nội dung.");
            return;
        }
        setVideoScriptResult(null);
        setCharacterImages({});
        setVideoUrl(null);
        setVideoError(null);
        handleApiCall(
            () => generateVideoScript(idea, duration, style, referenceImage, scriptTargetModel),
            setIsLoading,
            setError,
            (res) => {
                setVideoScriptResult(res);
            }
        );
    };
    
    const handleGenerateCharacterImage = (characterName: string, prompt: string) => {
        setCharacterImages(prev => ({ ...prev, [characterName]: { src: null, loading: true } }));
        handleApiCall(
            () => generateImageFromPrompt(prompt, ImageQuality.Q_4K, AspectRatio.SQUARE),
            () => {}, // Loading is managed locally by characterImages state
            (err) => {
                setError(err); 
                setCharacterImages(prev => ({ ...prev, [characterName]: { src: null, loading: false } }));
            },
            (imageUrl) => {
                setCharacterImages(prev => ({ ...prev, [characterName]: { src: imageUrl, loading: false } }));
            }
        );
    };
    
    const handleGenerateVideo = () => {
        if (!videoScriptResult) return;

        setVideoUrl(null);
        setVideoError(null);

        const task: VideoTask = {
            id: Date.now(),
            name: `[VIDEO TỔNG HỢP] ${videoScriptResult.title}`,
            prompt: videoScriptResult.final_video_prompt,
            inputType: VideoInputType.TEXT,
            model: videoModel,
            aspectRatio: aspectRatio,
            outputCount: 1,
            videoStyle: style,
            quality: videoQuality,
            imageFile: null,
            status: 'pending',
            startTime: null,
            endTime: null,
            videoUrls: [],
            error: null,
            progressMessage: 'Đang chờ'
        };
        
        const apiFunction = async () => {
            const videoUrls = await generateVideoForTask(task, setVideoStatus);
            if (videoUrls.length > 0) {
                return videoUrls[0];
            }
            throw new Error("Không tạo được video.");
        };

        handleApiCall(
            apiFunction,
            setIsGeneratingVideo,
            setVideoError,
            (url) => setVideoUrl(url)
        );
    };

    const handleCopy = (text: string, type: string) => {
        navigator.clipboard.writeText(text).then(() => {
            setCopySuccess(`Đã sao chép ${type}!`);
            setTimeout(() => setCopySuccess(''), 2000);
        }, (err) => {
            console.error('Lỗi sao chép: ', err);
            setCopySuccess('Lỗi sao chép!');
            setTimeout(() => setCopySuccess(''), 2000);
        });
    };

    const handleAddSceneToQueue = (scene: Scene) => {
        if (!scene.video_prompt) return;

        const newTask: VideoTask = {
            id: Date.now() + Math.random(),
            name: scene.setting,
            prompt: scene.video_prompt,
            sceneNumber: scene.scene_number,
            inputType: VideoInputType.TEXT,
            model: videoModel,
            aspectRatio: aspectRatio,
            outputCount: 1,
            videoStyle: style,
            quality: videoQuality,
            imageFile: null,
            status: 'pending',
            startTime: null,
            endTime: null,
            videoUrls: [],
            error: null,
            progressMessage: 'Đang chờ',
        };
        
        setVideoTasks(prev => [...prev, newTask]);

        setCopySuccess(`Cảnh ${scene.scene_number} đã được thêm vào hàng đợi!`);
        setTimeout(() => setCopySuccess(''), 3000);
    };

    const handleAddAllScenesToQueue = () => {
        if (!videoScriptResult) return;

        const newTasks: VideoTask[] = videoScriptResult.scenes
            .filter(scene => scene.video_prompt) // Make sure there is a prompt
            .map((scene, index) => ({
                id: Date.now() + Math.random() + index, // Ensure unique ID
                name: scene.setting,
                prompt: scene.video_prompt,
                sceneNumber: scene.scene_number,
                inputType: VideoInputType.TEXT,
                model: videoModel,
                aspectRatio: aspectRatio,
                outputCount: 1,
                videoStyle: style,
                quality: videoQuality,
                imageFile: null,
                status: 'pending',
                startTime: null,
                endTime: null,
                videoUrls: [],
                error: null,
                progressMessage: 'Đang chờ',
            }));

        if (newTasks.length > 0) {
            setVideoTasks(prev => [...prev, ...newTasks]);
            setCopySuccess(`Đã thêm ${newTasks.length} cảnh vào hàng đợi!`);
            setTimeout(() => setCopySuccess(''), 3000);
        } else {
            setCopySuccess(`Không có cảnh nào có prompt video để thêm vào hàng đợi.`);
            setTimeout(() => setCopySuccess(''), 3000);
        }
    };

    const formatScriptAsText = (script: VideoScriptResult): string => {
        let content = `TIÊU ĐỀ: ${script.title}\n`;
        content += `LOGLINE: ${script.logline}\n\n`;
        content += '--- NHÂN VẬT ---\n';
        script.characters.forEach(char => {
            content += `${char.name.toUpperCase()}: ${char.description}\n`;
        });
        content += '\n--- KỊCH BẢN ---\n\n';
    
        script.scenes.forEach(scene => {
            content += `PHÂN CẢNH ${scene.scene_number}. ${scene.setting.toUpperCase()}\n`;
            content += `(Thời lượng: ${scene.duration_seconds} giây)\n\n`;
            
            scene.action.forEach(act => {
                content += `${act}\n`;
            });
            content += '\n';
    
            if (scene.dialogue.length > 0) {
                scene.dialogue.forEach(d => {
                    content += `    ${d.character.toUpperCase()}\n`;
                    content += `    ${d.line}\n\n`;
                });
            }
            
            if (scene.camera_shots.length > 0) {
                content += `GÓC MÁY: ${scene.camera_shots.join(', ')}\n`;
            }
            if (scene.sound_effects.length > 0) {
                content += `ÂM THANH: ${scene.sound_effects.join(', ')}\n`;
            }
            content += '\n---\n\n';
        });
    
        return content;
    };
    
    const handleDownloadJson = () => {
        if (!videoScriptResult) return;
        const jsonString = JSON.stringify(videoScriptResult, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${videoScriptResult.title.replace(/\s+/g, '_')}_script.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };
    
    const handleDownloadScript = () => {
        if (!videoScriptResult) return;
        const scriptText = formatScriptAsText(videoScriptResult);
        const blob = new Blob([scriptText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${videoScriptResult.title.replace(/\s+/g, '_')}_script.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const JsonPromptDisplay: React.FC<{ prompt: string }> = ({ prompt }) => {
        let formattedPrompt = prompt;
        try {
            const parsed = JSON.parse(prompt);
            formattedPrompt = JSON.stringify(parsed, null, 2);
        } catch (e) {
            // Not a valid JSON string, display as is.
        }

        return (
            <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono bg-black/20 p-2 rounded">
                <code>{formattedPrompt}</code>
            </pre>
        );
    };
    
    const SceneCard: React.FC<{ scene: Scene }> = ({ scene }) => (
        <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700">
            <div className="flex justify-between items-center border-b border-slate-600 pb-2 mb-3">
                <h4 className="font-bold text-slate-200 text-base">
                    CẢNH {scene.scene_number}: {scene.setting.toUpperCase()}
                </h4>
                <div className="flex items-center gap-1.5 text-sm text-slate-400">
                    <ClockIcon className="w-4 h-4" />
                    <span>{scene.duration_seconds} giây</span>
                </div>
            </div>

            <div className="space-y-4 text-sm mb-4">
                {/* Top Row: Hành động, Góc máy */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-800/50 p-3 rounded-md">
                        <h5 className="font-semibold text-sky-400 mb-2">Hành động:</h5>
                        <div className="pl-4 text-slate-300 space-y-1">
                            {scene.action.map((act, i) => <p key={i}>{act}</p>)}
                        </div>
                    </div>
                    {scene.camera_shots.length > 0 && (
                        <div className="bg-slate-800/50 p-3 rounded-md">
                            <h5 className="font-semibold text-fuchsia-400 mb-2">Góc máy:</h5>
                            <p className="pl-4 text-slate-300 italic">{scene.camera_shots.join(', ')}</p>
                        </div>
                    )}
                </div>

                {/* Bottom Row: Lời thoại, Âm thanh */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     {scene.dialogue.length > 0 && (
                        <div className="bg-slate-800/50 p-3 rounded-md">
                            <h5 className="font-semibold text-amber-400 mb-2">Lời thoại:</h5>
                            <div className="pl-4 space-y-2">
                                {scene.dialogue.map((d, i) => (
                                    <div key={i}>
                                        <p className="font-bold text-slate-300">{d.character.toUpperCase()}</p>
                                        <p className="text-slate-300 pl-4">{d.line}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    {scene.sound_effects.length > 0 && (
                        <div className="bg-slate-800/50 p-3 rounded-md">
                            <h5 className="font-semibold text-teal-400 mb-2">Âm thanh:</h5>
                            <p className="pl-4 text-slate-300 italic">{scene.sound_effects.join(', ')}</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Prompts Section - Full Width */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                {scene.video_prompt && (
                    <div className="bg-slate-800/50 p-3 rounded-md">
                        <div className="flex justify-between items-center mb-2">
                             <h5 className="font-semibold text-cyan-400">Prompt tạo video</h5>
                             <div className="flex items-center gap-1">
                                <button onClick={() => handleAddSceneToQueue(scene)} className="p-1 text-slate-400 hover:text-green-400 transition" title="Thêm vào hàng đợi tạo video hàng loạt">
                                    <QueueListIcon className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleCopy(scene.video_prompt, `Prompt Video Cảnh ${scene.scene_number}`)} className="p-1 text-slate-400 hover:text-sky-400 transition" title="Sao chép prompt"><CopyIcon className="w-4 h-4" /></button>
                             </div>
                        </div>
                       <JsonPromptDisplay prompt={scene.video_prompt} />
                    </div>
                )}
                {scene.image_prompt && (
                    <div className="bg-slate-800/50 p-3 rounded-md">
                        <div className="flex justify-between items-center mb-2">
                             <h5 className="font-semibold text-lime-400">Prompt tạo ảnh</h5>
                             <button onClick={() => handleCopy(scene.image_prompt, `Prompt Cảnh ${scene.scene_number}`)} className="p-1 text-slate-400 hover:text-sky-400 transition" title="Sao chép prompt"><CopyIcon className="w-4 h-4" /></button>
                        </div>
                        <JsonPromptDisplay prompt={scene.image_prompt} />
                    </div>
                )}
            </div>
        </div>
    );
    
    const CharacterCard: React.FC<{ character: Character, characterPrompt: CharacterImagePrompt | undefined }> = ({ character, characterPrompt }) => {
        const charImageState = characterImages[character.name] || { src: null, loading: false };
        
        return (
            <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700 flex flex-col sm:flex-row gap-4">
                <div className="w-full sm:w-1/3">
                    <div className="aspect-square bg-slate-800 rounded-md flex items-center justify-center relative group">
                        {charImageState.loading && <Spinner message="Đang tạo..." />}
                        {charImageState.src && (
                            <>
                                <img src={charImageState.src} alt={`Reference for ${character.name}`} className="w-full h-full object-cover rounded-md" />
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        downloadImage(charImageState.src!, `${character.name.replace(/\s+/g, '_')}.png`);
                                    }}
                                    className="absolute top-1 right-1 bg-blue-600 text-white rounded-full h-7 w-7 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                                    aria-label="Tải ảnh"
                                    title="Tải ảnh"
                                >
                                    <DownloadIcon className="w-4 h-4" />
                                </button>
                            </>
                        )}
                        {!charImageState.loading && !charImageState.src && <PhotoIcon className="w-16 h-16 text-slate-600" />}
                    </div>
                </div>
                <div className="w-full sm:w-2/3 flex flex-col">
                    <p className="font-bold text-slate-200">{character.name}</p>
                    <p className="text-sm text-slate-400 mb-2 flex-grow">{character.description}</p>
                    {characterPrompt && (
                        <>
                            <div className="flex justify-between items-center mb-1">
                                 <h5 className="text-xs font-semibold text-lime-400">Câu lệnh Ảnh Nhân vật (Prompt):</h5>
                                 <button onClick={() => handleCopy(characterPrompt.prompt, `Prompt cho ${character.name}`)} className="p-1 text-slate-400 hover:text-sky-400 transition" title="Sao chép prompt"><CopyIcon className="w-4 h-4" /></button>
                            </div>
                             <div className="max-h-24 overflow-y-auto mb-3">
                                <JsonPromptDisplay prompt={characterPrompt.prompt} />
                            </div>
                            <Button
                                onClick={() => handleGenerateCharacterImage(character.name, characterPrompt.prompt)}
                                isLoading={charImageState.loading}
                                className="!py-2 !text-sm mt-auto"
                            >
                                Tạo ảnh tham chiếu
                            </Button>
                        </>
                    )}
                </div>
            </div>
        );
    };

    const PromptCard: React.FC<{ title: string, prompt: string, type: 'video' | 'image' }> = ({ title, prompt, type}) => (
        <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700">
            <div className="flex justify-between items-center mb-2">
                <h4 className={`font-semibold ${type === 'video' ? 'text-cyan-400' : 'text-lime-400'}`}>{title}</h4>
                <button onClick={() => handleCopy(prompt, title)} className="p-1 text-slate-400 hover:text-sky-400 transition" title="Sao chép"><CopyIcon className="w-4 h-4" /></button>
            </div>
            <pre className="w-full p-3 bg-slate-800 rounded-md text-xs text-slate-300 overflow-x-auto whitespace-pre-wrap font-mono">
                <code>{prompt}</code>
            </pre>
        </div>
    );

    const renderResults = () => {
        if (isLoading) {
            return <Spinner message="AI đang sáng tạo kịch bản..." />;
        }
        if (error && !videoScriptResult) {
            return <div className="m-auto text-center"><p className="text-red-400 font-semibold">{error}</p></div>;
        }
        if (videoScriptResult) {
            return (
                <div className="space-y-6 overflow-y-auto pr-2 -mr-2 flex-grow">
                    {/* Header */}
                    <div className="text-center border-b border-slate-700 pb-4">
                        <h2 className="text-2xl font-bold text-slate-100">{videoScriptResult.title}</h2>
                        <p className="text-slate-400 italic mt-1 max-w-xl mx-auto">"{videoScriptResult.logline}"</p>
                    </div>
                    
                    {/* Character Management */}
                    <div>
                        <h3 className="text-lg font-semibold text-slate-300 mb-3 flex items-center gap-2"><UsersIcon className="w-5 h-5" /> Bước 1: Quản lý nhân vật & Ảnh tham chiếu</h3>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                             {videoScriptResult.characters.map((char, i) => (
                                <CharacterCard 
                                    key={i} 
                                    character={char} 
                                    characterPrompt={videoScriptResult.character_image_prompts.find(p => p.character_name === char.name)}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Scenes */}
                    <div>
                        <h3 className="text-lg font-semibold text-slate-300 mb-3 flex items-center gap-2"><FilmIcon className="w-5 h-5" /> Bước 2: Kịch bản chi tiết</h3>
                        <div className="space-y-6">
                            {videoScriptResult.scenes.map(scene => <SceneCard key={scene.scene_number} scene={scene} />)}
                        </div>
                    </div>
                    
                    {/* Video Generation Section */}
                    <div className="mt-6 p-4 bg-slate-900 rounded-lg border border-sky-500/30">
                        <h3 className="text-lg font-semibold text-sky-400 mb-3 flex items-center gap-2">
                            <VideoCameraIcon className="w-5 h-5" />
                            Bước 3: Tạo Video từ Kịch bản
                        </h3>
                         <PromptCard title="Prompt Video Tổng hợp sẽ được sử dụng" prompt={videoScriptResult.final_video_prompt} type="video" />
                        <p className="text-sm text-slate-400 my-4">Sử dụng prompt tổng hợp ở trên để biến kịch bản thành video. Quá trình này có thể mất vài phút.</p>
                        
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                            <Dropdown label="Mô hình Video" options={UNIFIED_VIDEO_MODEL_OPTIONS} value={videoModel} onChange={v => setVideoModel(v as UnifiedVideoModel)} />
                            <Dropdown label="Tỷ lệ" options={ASPECT_RATIO_OPTIONS} value={aspectRatio} onChange={v => setAspectRatio(v as AspectRatio)} />
                            <div className="lg:col-span-1">
                                <label className="text-sm font-medium text-slate-300 mb-2 block">Chất lượng</label>
                                <select
                                    value={videoQuality}
                                    onChange={(e) => setVideoQuality(e.target.value as '720p' | '1080p')}
                                    disabled={videoModel === UnifiedVideoModel.VEO_3_1_FAST}
                                    className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white disabled:bg-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed"
                                >
                                    {VIDEO_QUALITY_OPTIONS.map(opt => (
                                        <option key={opt.value} value={opt.value} disabled={videoModel === UnifiedVideoModel.VEO_3_1_FAST && opt.value === '1080p'}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <Button onClick={handleGenerateVideo} isLoading={isGeneratingVideo}>Tạo Video</Button>

                        {(isGeneratingVideo || videoUrl || videoError) && (
                            <div className="mt-4 text-center">
                                {isGeneratingVideo && <Spinner message={videoStatus || 'Đang tạo video...'} />}
                                {videoError && <p className="text-red-400 font-semibold">{videoError}</p>}
                                {videoUrl && (
                                    <div>
                                        <h4 className="text-md font-semibold mb-2 text-green-400">Video đã tạo thành công!</h4>
                                        <video src={videoUrl} controls autoPlay loop className="w-full mx-auto rounded-lg shadow-lg" />
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            );
        }
        return (
            <div className="m-auto text-center text-slate-500">
                <h2 className="text-2xl font-semibold mb-2">Sẵn sàng sáng tạo!</h2>
                <p>Nhập ý tưởng và nhấn nút để AI bắt đầu.</p>
            </div>
        );
    };

    return (
        <div className="flex-grow flex p-4 lg:p-6 gap-6">
            <aside className="w-[40%] lg:w-[35%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col space-y-6 overflow-y-auto">
                <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2">Bước 1: Lên ý tưởng</h2>

                <div className="flex-grow flex flex-col space-y-4">
                     <div>
                        <label className="text-sm font-medium text-slate-300 mb-1 block">Nhập ý tưởng nội dung / chủ đề</label>
                        <textarea
                            value={idea}
                            onChange={(e) => setIdea(e.target.value)}
                            placeholder="Ví dụ: Một chú chó và một chú mèo hợp tác để tìm đường về nhà."
                            className="w-full p-3 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition resize-none text-white placeholder:text-slate-400"
                            rows={5}
                        />
                    </div>
                    
                     <div>
                        <label className="text-sm font-medium text-slate-300 mb-1 block">Thời lượng video (tùy chọn)</label>
                        <input
                            type="text"
                            value={duration}
                            onChange={(e) => setDuration(e.target.value)}
                            placeholder="Ví dụ: 2 phút, 30 giây"
                            className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <Dropdown
                            label="Phong cách / Thể loại"
                            options={STYLE_OPTIONS}
                            value={style}
                            onChange={setStyle}
                        />
                        <Dropdown
                            label="Model Video Mục Tiêu"
                            options={SCRIPT_TARGET_MODEL_OPTIONS}
                            value={scriptTargetModel}
                            onChange={(v) => setScriptTargetModel(v)}
                            icon={<ModelIcon />}
                        />
                    </div>

                    <ImageUploader
                        label="Tải ảnh tham chiếu nhân vật (nếu có)"
                        onFileSelect={setReferenceImage}
                        className="h-[150px]"
                    />
                </div>
                
                <Button onClick={handleGenerateClick} isLoading={isLoading} disabled={!idea.trim()}>
                    Viết kịch bản
                </Button>
            </aside>
            <main className="w-[60%] lg:w-[65%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col">
                <div className="flex justify-between items-center border-b-2 border-sky-400/30 pb-2 mb-4">
                    <h2 className="text-xl font-bold text-sky-400">Kết quả Kịch bản</h2>
                    {videoScriptResult && (
                        <div className="flex items-center gap-2">
                            <button onClick={handleAddAllScenesToQueue} className="flex items-center gap-2 text-xs bg-green-600 hover:bg-green-700 text-white font-semibold py-1.5 px-3 rounded-md transition">
                                <QueueListIcon className="w-4 h-4" /> Thêm tất cả vào hàng đợi
                            </button>
                            <button onClick={handleDownloadJson} className="flex items-center gap-2 text-xs bg-slate-700 hover:bg-slate-600 text-slate-200 font-semibold py-1.5 px-3 rounded-md transition">
                                <DownloadIcon className="w-4 h-4" /> Tải JSON
                            </button>
                            <button onClick={handleDownloadScript} className="flex items-center gap-2 text-xs bg-slate-700 hover:bg-slate-600 text-slate-200 font-semibold py-1.5 px-3 rounded-md transition">
                                <DocumentTextIcon className="w-4 h-4" /> Tải Kịch bản
                            </button>
                        </div>
                    )}
                </div>
                {renderResults()}
                {copySuccess && <p className="text-xs text-green-400 text-center pt-2 fixed bottom-5 left-1/2 -translate-x-1/2 bg-slate-900 px-3 py-1 rounded-full z-20">{copySuccess}</p>}
            </main>
        </div>
    );
};

export default VideoScriptGeneratorTab;