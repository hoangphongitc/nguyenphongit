import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { UnifiedVideoModel, VideoTask, VideoInputType, AspectRatio } from '../../types';
import { UNIFIED_VIDEO_MODEL_OPTIONS, VIDEO_INPUT_TYPE_OPTIONS, VIDEO_STYLE_OPTIONS, VIDEO_QUALITY_OPTIONS, ASPECT_RATIO_OPTIONS } from '../../constants';
import { ImageUploader } from '../ImageUploader';
import { Dropdown } from '../Dropdown';
import { Button } from '../Button';
import { CogIcon } from '../icons/CogIcon';
import { TrashIcon } from '../icons/TrashIcon';
import { RetryIcon } from '../icons/RetryIcon';
import { DownloadIcon } from '../icons/DownloadIcon';
import { generateVideoForTask } from '../../services/geminiService';
// FIX: Import 'downloadImage' to resolve 'Cannot find name' error.
import { downloadAllVideos, downloadImage, getDownloadFilename } from '../../utils/fileUtils';
import { clearApiKey } from '../../services/apiKeyService';
import { ChevronDownIcon } from '../icons/ChevronDownIcon';

interface TabProps {
    handleApiCall: (apiFunction: () => Promise<any>, setLoading: (loading: boolean) => void, setError: (error: string | null) => void, onSuccess: (result: any) => void) => Promise<void>;
    tasks: VideoTask[];
    setTasks: React.Dispatch<React.SetStateAction<VideoTask[]>>;
}

const VideoGenerationTab: React.FC<TabProps> = ({ handleApiCall, tasks, setTasks }) => {
    const [newPrompt, setNewPrompt] = useState<string>('');
    const [newInputType, setNewInputType] = useState<VideoInputType>(VideoInputType.TEXT);
    const [newModel, setNewModel] = useState<UnifiedVideoModel>(UnifiedVideoModel.VEO_3_1_FAST);
    const [newAspectRatio, setNewAspectRatio] = useState<AspectRatio>(AspectRatio.LANDSCAPE_16_9);
    const [newOutputCount, setNewOutputCount] = useState(1);
    const [newImageFile, setNewImageFile] = useState<File | null>(null);
    const [newStyle, setNewStyle] = useState('default');
    const [newQuality, setNewQuality] = useState<'720p' | '1080p'>('720p');
    const [isQueueRunning, setIsQueueRunning] = useState(false);
    const [batchError, setBatchError] = useState<string | null>(null);
    const [expandedPromptId, setExpandedPromptId] = useState<number | null>(null);
    
    // This state is just for the modal pop-up, actual key setting is handled in App.tsx
    const [apiKeyError, setApiKeyError] = useState<string | null>(null);
    
    const jobDispatchTimestamps = useRef<number[]>([]);

    useEffect(() => {
        if (newModel === UnifiedVideoModel.VEO_3_1_FAST) {
            setNewQuality('720p');
        }
    }, [newModel]);

    const handleAddTask = () => {
        if ((newInputType === 'image' || newInputType === 'frame') && !newImageFile) {
            setBatchError('Vui lòng tải lên tệp hình ảnh cho loại input đã chọn.');
            return;
        }
        
        const defaultPrompt = (newInputType === 'image' || newInputType === 'frame')
            ? 'Hãy tạo chuyển động tự nhiên và chân thật nhất cho ảnh'
            : 'Một ảnh hologram neon của một con mèo đang lái xe ô tô ở tốc độ tối đa';
        
        const finalNewVideoPrompt = newPrompt || defaultPrompt;

        // Generate a concise name instead of using the full prompt
        const inputTypeLabel = VIDEO_INPUT_TYPE_OPTIONS.find(o => o.value === newInputType)?.label || newInputType;
        const styleLabel = VIDEO_STYLE_OPTIONS.find(o => o.value === newStyle)?.label || newStyle;
        const taskName = `Video: ${inputTypeLabel} - ${styleLabel}`;

        const newTask: VideoTask = {
            id: Date.now() + Math.random(),
            name: taskName,
            prompt: finalNewVideoPrompt,
            inputType: newInputType,
            model: newModel,
            aspectRatio: newAspectRatio,
            outputCount: newOutputCount,
            videoStyle: newStyle,
            quality: newQuality,
            imageFile: newImageFile,
            imagePreview: newImageFile ? URL.createObjectURL(newImageFile) : undefined,
            status: 'pending',
            startTime: null,
            endTime: null,
            videoUrls: [],
            error: null,
            progressMessage: 'Đang chờ'
        };
        setTasks(prev => [...prev, newTask]);
        setBatchError(null);
        setNewPrompt('');
    };

    const handleRemoveTask = (taskId: number) => {
        setTasks(prev => prev.filter(task => {
            if (task.id === taskId && task.imagePreview) {
                URL.revokeObjectURL(task.imagePreview);
            }
            return task.id !== taskId;
        }));
    };

    const handleRetryTask = (taskId: number) => {
        setTasks(prev => prev.map(task => 
            task.id === taskId ? { ...task, status: 'pending', error: null, progressMessage: 'Sẵn sàng thử lại' } : task
        ));
    };

    const handleStartQueue = () => {
        setBatchError(null);
        setIsQueueRunning(true);
    };
    
    const handleCancelPendingJobs = () => {
        setTasks(prev => prev.filter(task => task.status !== 'pending'));
    };

    const handleDownloadAll = () => {
        const completedTasks = tasks.filter(task => task.status === 'done' && task.videoUrls.length > 0);
        if (completedTasks.length > 0) {
            downloadAllVideos(completedTasks);
        }
    };

    const updateTaskProgress = useCallback((taskId: number, progressMessage: string) => {
        setTasks(prev => prev.map(j => j.id === taskId ? { ...j, progressMessage } : j));
    }, [setTasks]);

    const updateTaskStatus = useCallback((taskId: number, status: VideoTask['status'], data: Partial<VideoTask>) => {
        setTasks(prev => prev.map(j => j.id === taskId ? { ...j, status, ...data, endTime: Date.now() } : j));
    }, [setTasks]);

    useEffect(() => {
        if (!isQueueRunning) return;

        const tasksToProcess = tasks.filter(j => j.status === 'pending');
        const currentlyProcessing = tasks.filter(j => j.status === 'processing').length;

        if (tasksToProcess.length === 0 && currentlyProcessing === 0) {
            setIsQueueRunning(false);
            return;
        }

        const availableSlots = 4 - currentlyProcessing;
        if (availableSlots <= 0) return;

        const now = Date.now();
        jobDispatchTimestamps.current = jobDispatchTimestamps.current.filter(ts => now - ts < 60000);
        const availableRateSlots = 4 - jobDispatchTimestamps.current.length;

        const tasksToStartCount = Math.min(tasksToProcess.length, availableSlots, availableRateSlots);

        if (tasksToStartCount > 0) {
            const tasksToStart = tasksToProcess.slice(0, tasksToStartCount);
            
            for (const task of tasksToStart) {
                jobDispatchTimestamps.current.push(Date.now());
                setTasks(prev => prev.map(j => j.id === task.id ? { ...j, status: 'processing', startTime: Date.now(), progressMessage: 'Bắt đầu...' } : j));

                generateVideoForTask(task, (progress) => updateTaskProgress(task.id, progress))
                    .then(videoUrls => {
                        updateTaskStatus(task.id, 'done', { videoUrls, progressMessage: 'Hoàn thành' });
                    })
                    .catch(err => {
                        const errorMessage = err.message || err.toString() || '';
                        let displayError = errorMessage;
                        
                        const isApiKeyError = (
                            errorMessage.includes('API key not valid') ||
                            errorMessage.includes('API key is invalid') ||
                            errorMessage.includes('permission to access') ||
                            errorMessage.includes('Requested entity was not found') ||
                            /\[400 Bad Request\]/.test(errorMessage) ||
                            errorMessage.includes('Chưa cung cấp Google AI API Key') ||
                            errorMessage.includes('Môi trường chưa được cấu hình API Key')
                        ) && !errorMessage.includes('billing enabled');
                        
                        const isQuotaError = (
                            errorMessage.includes('quota') ||
                            errorMessage.includes('429') ||
                            errorMessage.includes('RESOURCE_EXHAUSTED') ||
                            errorMessage.includes('billing enabled')
                        );

                        if (isApiKeyError || isQuotaError) {
                            // This will trigger the modal in App.tsx via the service,
                            // and the error will be handled globally.
                            // We stop the queue locally.
                            clearApiKey('google');
                            setIsQueueRunning(false);
                            setApiKeyError(isApiKeyError ? 'Yêu cầu API Key. Hàng đợi dừng.' : 'API Key hết hạn ngạch. Hàng đợi dừng.');
                            displayError = isApiKeyError ? 'Lỗi API Key. Hàng đợi đã dừng.' : 'Hết hạn ngạch. Hàng đợi đã dừng.';
                             // We don't need to call the global error handler here as it's part of the main app flow now
                        }
                        
                        updateTaskStatus(task.id, 'failed', { error: displayError, progressMessage: 'Thất bại' });
                    });
            }
        }

    }, [isQueueRunning, tasks, updateTaskProgress, updateTaskStatus, setTasks]);

    const sortedTasks = useMemo(() => {
        return [...tasks].sort((a, b) => {
            const aNum = a.sceneNumber ?? Number.MAX_SAFE_INTEGER;
            const bNum = b.sceneNumber ?? Number.MAX_SAFE_INTEGER;
    
            if (aNum !== bNum) {
                return aNum - bNum;
            }
            return a.id - b.id; // Fallback sort by creation time
        });
    }, [tasks]);

    const getStatusBadge = (status: VideoTask['status']) => {
        switch (status) {
            case 'pending': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
            case 'processing': return 'bg-blue-500/20 text-blue-400 border-blue-500/30 animate-pulse';
            case 'done': return 'bg-green-500/20 text-green-400 border-green-500/30';
            case 'failed': return 'bg-red-500/20 text-red-400 border-red-500/30';
            default: return 'bg-slate-600 text-slate-300';
        }
    };
    const formatDuration = (start: number | null, end: number | null) => {
        if (!start || !end) return '-';
        const duration = (end - start) / 1000;
        return `${duration.toFixed(1)}s`;
    };
    
    const completedTasksCount = tasks.filter(j => j.status === 'done').length;
    const failedTasksCount = tasks.filter(j => j.status === 'failed').length;
    const processingTasksCount = tasks.filter(j => j.status === 'processing').length;
    const pendingTasksCount = tasks.filter(j => j.status === 'pending').length;

    const StatBox = ({ title, value, colorClass }: {title: string, value: number, colorClass: string}) => (
        <div className={`p-3 rounded-lg text-white ${colorClass}`}>
            <div className="text-3xl font-bold">{value}</div>
            <div className="text-sm opacity-90">{title}</div>
        </div>
    );

    return (
        <div className="flex-grow flex p-4 lg:p-6 gap-6 max-h-[calc(100vh-200px)]">
            <aside className="w-[35%] lg:w-[30%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col overflow-y-auto">
                <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2 flex items-center gap-2">
                    <CogIcon className="w-6 h-6" />
                    Cấu hình Video hàng loạt
                </h2>
                
                <div className="space-y-4 mt-4 flex-grow flex flex-col">
                    <div>
                        <label className="text-sm font-medium text-slate-300 mb-2 block">Prompt (Nội dung mô tả)</label>
                        <textarea value={newPrompt} onChange={(e) => setNewPrompt(e.target.value)} placeholder="Một ảnh hologram neon của một con mèo đang lái xe ô tô ở tốc độ tối đa" className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white" rows={4} />
                    </div>
                    
                    {(newInputType === 'image' || newInputType === 'frame') && (
                        <ImageUploader label="Tải tệp hình ảnh" onFileSelect={setNewImageFile} className="h-32" />
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <Dropdown label="Loại đầu vào" options={VIDEO_INPUT_TYPE_OPTIONS} value={newInputType} onChange={v => setNewInputType(v as VideoInputType)} />
                        <Dropdown label="Phong cách video" options={VIDEO_STYLE_OPTIONS} value={newStyle} onChange={v => setNewStyle(v)} />
                        <Dropdown label="Mô hình" options={UNIFIED_VIDEO_MODEL_OPTIONS} value={newModel} onChange={v => setNewModel(v as UnifiedVideoModel)} />
                        <Dropdown label="Tỷ lệ khung hình" options={ASPECT_RATIO_OPTIONS} value={newAspectRatio} onChange={v => setNewAspectRatio(v as AspectRatio)} />
                        <div>
                            <label className="text-sm font-medium text-slate-300 mb-2 block">Số lượng đầu ra</label>
                            <input type="text" value={newOutputCount} onChange={e => setNewOutputCount(Math.max(1, Math.min(5, parseInt(e.target.value, 10) || 1)))} className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white" />
                        </div>
                        <div>
                                <label className="text-sm font-medium text-slate-300 mb-2 block">Chất lượng</label>
                                <select
                                value={newQuality}
                                onChange={(e) => setNewQuality(e.target.value as '720p' | '1080p')}
                                disabled={newModel === UnifiedVideoModel.VEO_3_1_FAST}
                                className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white disabled:bg-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed"
                            >
                                {VIDEO_QUALITY_OPTIONS.map(opt => (
                                    <option key={opt.value} value={opt.value} disabled={newModel === UnifiedVideoModel.VEO_3_1_FAST && opt.value === '1080p'}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                <div className="!mt-auto pt-4 space-y-3">
                    <button onClick={handleAddTask} disabled={isQueueRunning} className="w-full bg-gradient-to-r from-teal-500 to-cyan-600 text-white font-bold py-3 px-4 rounded-lg hover:from-teal-600 hover:to-cyan-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-cyan-500 transition-all duration-200 disabled:from-slate-500 disabled:to-slate-600 disabled:cursor-not-allowed flex items-center justify-center">
                        Thêm vào hàng đợi
                    </button>
                </div>
            </aside>

            <main className="w-[65%] lg:w-[70%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col">
                <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2 mb-4">
                    Hàng đợi & Kết quả hàng loạt
                </h2>
                
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                    <StatBox title="Tổng cộng" value={tasks.length} colorClass="bg-slate-600" />
                    <StatBox title="Đang chạy" value={processingTasksCount} colorClass="bg-blue-600" />
                    <StatBox title="Hoàn thành" value={completedTasksCount} colorClass="bg-green-600" />
                    <StatBox title="Thất bại" value={failedTasksCount} colorClass="bg-red-600" />
                </div>

                <div className="flex items-center gap-3 mb-4">
                    <Button onClick={handleStartQueue} disabled={isQueueRunning || pendingTasksCount === 0} className="flex-1">
                        Bắt đầu xử lý
                    </Button>
                    <Button onClick={handleDownloadAll} disabled={isQueueRunning || completedTasksCount === 0} className="!bg-slate-700 hover:!bg-slate-600 flex-1">
                        Tải xuống tất cả
                    </Button>
                    <Button onClick={handleCancelPendingJobs} disabled={isQueueRunning || pendingTasksCount === 0} className="!bg-slate-700 hover:!bg-slate-600 flex-1">
                        Hủy đang chờ
                    </Button>
                </div>

                <div className="flex-grow overflow-y-auto -mr-3 pr-3">
                    {tasks.length === 0 ? (
                        <div className="flex h-full items-center justify-center text-slate-500">
                            <p>Chưa có video nào trong hàng đợi.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {sortedTasks.map(task => (
                                <div key={task.id} className="bg-slate-900/70 p-3 rounded-lg border border-slate-700/50 flex gap-4 items-start">
                                    {task.sceneNumber ? (
                                        <button 
                                            onClick={() => setExpandedPromptId(expandedPromptId === task.id ? null : task.id)}
                                            className="flex-shrink-0 bg-slate-700/80 w-16 h-16 rounded-md flex flex-col items-center justify-center text-cyan-400 border border-slate-600 hover:bg-slate-700 transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500"
                                            aria-expanded={expandedPromptId === task.id}
                                            aria-controls={`prompt-${task.id}`}
                                            title="Xem/ẩn prompt chi tiết"
                                        >
                                            <span className="text-xs font-semibold leading-tight">CẢNH</span>
                                            <span className="text-2xl font-bold leading-tight">{task.sceneNumber}</span>
                                            <ChevronDownIcon className={`w-4 h-4 mt-0.5 text-slate-400 transition-transform duration-200 ${expandedPromptId === task.id ? 'rotate-180' : ''}`} />
                                        </button>
                                    ) : task.imagePreview ? (
                                        <div className="flex-shrink-0 w-16 h-16 rounded-md overflow-hidden border border-slate-600">
                                            <img src={task.imagePreview} alt="Task preview" className="w-full h-full object-cover" />
                                        </div>
                                    ) : (
                                         <button 
                                            onClick={() => setExpandedPromptId(expandedPromptId === task.id ? null : task.id)}
                                            className="flex-shrink-0 bg-slate-700/80 w-16 h-16 rounded-md flex flex-col items-center justify-center text-slate-400 border border-slate-600 hover:bg-slate-700 transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500"
                                            aria-expanded={expandedPromptId === task.id}
                                            aria-controls={`prompt-${task.id}`}
                                            title="Xem/ẩn prompt chi tiết"
                                        >
                                            <span className="text-xs font-semibold leading-tight">VĂN BẢN</span>
                                            <ChevronDownIcon className={`w-4 h-4 mt-1 text-slate-400 transition-transform duration-200 ${expandedPromptId === task.id ? 'rotate-180' : ''}`} />
                                        </button>
                                    )}

                                    <div className="flex-grow min-w-0">
                                        <div className="flex justify-between items-start gap-4">
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-semibold truncate text-slate-300" title={task.name}>{task.name}</p>
                                                <div className="flex items-center gap-2 text-xs text-slate-400 mt-1 flex-wrap">
                                                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusBadge(task.status)}`}>{task.status}</span>
                                                    <span>•</span>
                                                    <span>{UNIFIED_VIDEO_MODEL_OPTIONS.find(m => m.value === task.model)?.label}</span>
                                                    <span>•</span>
                                                    <span>{task.aspectRatio}</span>
                                                    <span>•</span>
                                                    <span>{formatDuration(task.startTime, task.endTime)}</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {task.status === 'failed' && <button onClick={() => handleRetryTask(task.id)} className="p-1.5 text-slate-400 hover:text-sky-400" title="Thử lại"><RetryIcon className="w-4 h-4" /></button>}
                                                <button onClick={() => handleRemoveTask(task.id)} className="p-1.5 text-slate-400 hover:text-red-400" title="Xóa"><TrashIcon className="w-4 h-4" /></button>
                                            </div>
                                        </div>
                                        <p className="text-xs text-cyan-400 mt-2 min-h-4">{task.progressMessage}</p>
                                        {task.error && <p className="text-xs text-red-400 mt-1">Lỗi: {task.error}</p>}
                                        
                                        <div id={`prompt-${task.id}`} className={`overflow-hidden transition-all duration-300 ease-in-out ${expandedPromptId === task.id ? 'max-h-96 mt-2' : 'max-h-0'}`}>
                                            <div className="bg-slate-800/60 p-3 rounded-md border border-slate-700">
                                                <h5 className="text-sm font-semibold text-slate-300 mb-2">Prompt chi tiết:</h5>
                                                {(() => {
                                                    try {
                                                        const parsed = JSON.parse(task.prompt);
                                                        const formatted = JSON.stringify(parsed, null, 2);
                                                        return (
                                                            <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono bg-black/20 p-2 rounded-md w-full overflow-x-auto">
                                                                <code>{formatted}</code>
                                                            </pre>
                                                        );
                                                    } catch (e) {
                                                        return (
                                                            <p className="text-xs text-slate-300 whitespace-pre-wrap bg-black/20 p-2 rounded-md w-full">{task.prompt}</p>
                                                        );
                                                    }
                                                })()}
                                            </div>
                                        </div>

                                        {task.status === 'done' && task.videoUrls.length > 0 && (
                                            <div className="mt-2 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                                                {task.videoUrls.map((url, index) => (
                                                    <div key={index} className="relative group">
                                                        <video src={url} controls loop className="w-full rounded" />
                                                        <button onClick={() => downloadImage(url, getDownloadFilename(task, index))} className="absolute top-1 right-1 bg-black/50 p-1.5 rounded-full text-white opacity-0 group-hover:opacity-100 transition" title="Tải video"><DownloadIcon className="w-4 h-4"/></button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default VideoGenerationTab;