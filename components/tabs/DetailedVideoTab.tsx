import React, { useState } from 'react';
import { Accordion } from '../Accordion';
import { Button } from '../Button';
import { Dropdown } from '../Dropdown';
import { Spinner } from '../Spinner';
import { TrashIcon } from '../icons/TrashIcon';
import { PlusCircleIcon } from '../icons/PlusCircleIcon';
import { DetailedVideoPrompt, UnifiedVideoModel, AspectRatio, VideoTask, VideoInputType } from '../../types';
import { UNIFIED_VIDEO_MODEL_OPTIONS, ASPECT_RATIO_OPTIONS } from '../../constants';
import { generateVideoForTask } from '../../services/geminiService';
import { clearApiKey } from '../../services/apiKeyService';

interface TabProps {
    handleApiCall: (apiFunction: () => Promise<any>, setLoading: (loading: boolean) => void, setError: (error: string | null) => void, onSuccess: (result: any) => void) => Promise<void>;
}

const initialFormData: DetailedVideoPrompt = {
    task: "video_generation",
    model: UnifiedVideoModel.VEO_3_1_FAST,
    title: "Cuộc chiến giữa chó và mèo",
    description: "Một video hoạt hình 3D phong cách Pixar, mô tả trận chiến hài hước giữa chó Golden Retriever và mèo Xiêm trong phòng khách ấm cúng.",
    metadata: {
        duration: "00:00:15",
        aspect_ratio: AspectRatio.LANDSCAPE_16_9,
        resolution: "1080p",
        fps: 30,
        style: "Pixar-style cinematic",
        tone: "humorous, dynamic"
    },
    scene: {
        setting: {
            location: "Phòng khách có sofa, thảm lông, ánh sáng ban chiều chiếu qua cửa sổ.",
            lighting: "soft warm tone, volumetric sunlight",
            environment_sound: "tiếng gió nhẹ, tiếng đồ vật va chạm nhẹ"
        },
        characters: [
            { name: "Golden", species: "dog", appearance: "chó Golden Retriever, lông vàng óng, mắt to tròn", emotion: "thích thú, tinh nghịch", action: "đuổi theo quả bóng rơi xuống gầm ghế", voice: "giọng nam trẻ, tươi vui, sủa nhỏ" },
            { name: "Milo", species: "cat", appearance: "mèo Xiêm, lông ngắn, đôi mắt xanh", emotion: "tự mãn, trêu chọc", action: "leo lên kệ, nhìn xuống với vẻ khiêu khích", voice: "giọng nữ nhẹ, tinh nghịch, tiếng meo dài" }
        ],
        dialogues: [
            { speaker: "Golden", text: "Lần này mày không thoát được đâu!", emotion: "hào hứng", action: "chạy vòng quanh bàn" },
            { speaker: "Milo", text: "Cứ thử xem, đồ chân ngắn!", emotion: "tự tin, trêu ngươi", action: "nhảy lên ghế và đánh đu đuôi" }
        ],
        camera: [
            { type: "establishing", movement: "slow pan từ trái sang phải, giới thiệu căn phòng", focus: "cả hai nhân vật đang ở hai đầu phòng", duration: "3s", angle: "wide" }
        ],
        soundtrack: {
            music: "nhạc nền vui nhộn, nhịp nhanh, mang hơi hướng hoạt hình",
            fx: ["tiếng sủa nhẹ", "tiếng meo meo trêu chọc"]
        },
        output: {
            render_engine: "cinematic realistic",
            quality: "Ultra HD 4K",
            color_grading: "warm vibrant tones",
            style_reference: "Pixar short films"
        }
    }
};

const FormInput: React.FC<{label: string, value: string | number, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void, type?: string, rows?: number}> = ({label, value, onChange, type='text', rows}) => (
    <div>
        <label className="text-sm font-medium text-slate-300 mb-1 block">{label}</label>
        {type === 'textarea' ? (
             <textarea value={value as string} onChange={onChange} className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md text-white" rows={rows || 2} />
        ) : (
            <input type={type} value={value} onChange={onChange} className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md text-white" />
        )}
    </div>
);


const DetailedVideoTab: React.FC<TabProps> = ({ handleApiCall }) => {
    const [formData, setFormData] = useState<DetailedVideoPrompt>(initialFormData);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [videoUrl, setVideoUrl] = useState<string | null>(null);
    const [status, setStatus] = useState('');

    const handleFormChange = (path: string, value: any) => {
        setFormData(prev => {
            const keys = path.split('.');
            let current: any = { ...prev };
            let objRef = current;

            for (let i = 0; i < keys.length - 1; i++) {
                const key = keys[i];
                const nextKey = keys[i+1];
                const isNextKeyIndex = !isNaN(parseInt(nextKey, 10));
                
                if (isNextKeyIndex) {
                    objRef[key] = [...(objRef[key] || [])];
                } else {
                    objRef[key] = { ...(objRef[key] || {}) };
                }
                objRef = objRef[key];
            }
            objRef[keys[keys.length - 1]] = value;
            return current;
        });
    };
    
    const handleArrayChange = (path: string, index: number, field: string, value: any) => {
        const fullPath = `${path}.${index}.${field}`;
        handleFormChange(fullPath, value);
    };

    const addArrayItem = (path: string, newItem: object) => {
         setFormData(prev => {
            const keys = path.split('.');
            let current = { ...prev };
            let objRef: any = current;
            for (let i = 0; i < keys.length; i++) {
                if (i === keys.length - 1) {
                     objRef[keys[i]] = [...(objRef[keys[i]] || []), newItem];
                } else {
                    objRef[keys[i]] = { ...(objRef[keys[i]] || {}) };
                    objRef = objRef[keys[i]];
                }
            }
            return current;
        });
    };
    
    const removeArrayItem = (path: string, index: number) => {
         setFormData(prev => {
            const keys = path.split('.');
            let current = { ...prev };
            let objRef: any = current;
            for (let i = 0; i < keys.length; i++) {
                 if (i === keys.length - 1) {
                    const currentArray = [...(objRef[keys[i]] || [])];
                    currentArray.splice(index, 1);
                    objRef[keys[i]] = currentArray;
                } else {
                    objRef[keys[i]] = { ...(objRef[keys[i]] || {}) };
                    objRef = objRef[keys[i]];
                }
            }
            return current;
        });
    }

    const handleGenerate = () => {
        setVideoUrl(null);
        setError(null);
        const prompt = JSON.stringify(formData, null, 2);
        
        const task: VideoTask = {
            id: Date.now(),
            name: formData.title || 'Video chi tiết',
            prompt: prompt,
            inputType: VideoInputType.TEXT,
            model: formData.model,
            aspectRatio: formData.metadata.aspect_ratio,
            outputCount: 1,
            videoStyle: formData.metadata.style,
            quality: formData.metadata.resolution === '1080p' || formData.metadata.resolution === '720p' ? formData.metadata.resolution : '1080p',
            imageFile: null,
            status: 'pending',
            startTime: null,
            endTime: null,
            videoUrls: [],
            error: null,
            progressMessage: 'Đang chờ'
        };

        const apiFunction = async () => {
            const videoUrls = await generateVideoForTask(task, setStatus);
            if (videoUrls.length > 0) {
                return videoUrls[0];
            }
            throw new Error("Không tạo được video.");
        };
        
         handleApiCall(
            apiFunction,
            setIsLoading,
            (err) => {
                 const errorMessage = err || 'Lỗi không xác định.';
                 const isApiKeyError = (
                    errorMessage.includes('API key not valid') ||
                    errorMessage.includes('API key is invalid')
                 );
                 if (isApiKeyError) {
                    clearApiKey('google');
                 }
                 setError(errorMessage);
            },
            (url) => setVideoUrl(url)
        );
    };

    return (
        <div className="flex-grow flex p-4 lg:p-6 gap-6">
            <aside className="w-[45%] lg:w-[40%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col space-y-4">
                <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2">Video Studio</h2>
                <div className="flex-grow overflow-y-auto pr-2 -mr-4 space-y-4">
                    <Accordion title="Thông tin chung">
                        <div className="space-y-3">
                            <FormInput label="Tiêu đề" value={formData.title} onChange={e => handleFormChange('title', e.target.value)} />
                            <FormInput label="Mô tả" value={formData.description} onChange={e => handleFormChange('description', e.target.value)} type="textarea" />
                            <Dropdown label="Model" options={UNIFIED_VIDEO_MODEL_OPTIONS} value={formData.model} onChange={v => handleFormChange('model', v)} />
                        </div>
                    </Accordion>
                    <Accordion title="Metadata">
                        <div className="grid grid-cols-2 gap-3">
                            <FormInput label="Thời lượng (VD: 00:00:15)" value={formData.metadata.duration} onChange={e => handleFormChange('metadata.duration', e.target.value)} />
                             <Dropdown label="Tỷ lệ khung hình" options={ASPECT_RATIO_OPTIONS} value={formData.metadata.aspect_ratio} onChange={v => handleFormChange('metadata.aspect_ratio', v)} />
                            <FormInput label="Độ phân giải (VD: 1080p)" value={formData.metadata.resolution} onChange={e => handleFormChange('metadata.resolution', e.target.value)} />
                            <FormInput label="FPS" type="number" value={formData.metadata.fps} onChange={e => handleFormChange('metadata.fps', parseInt(e.target.value))} />
                            <FormInput label="Phong cách" value={formData.metadata.style} onChange={e => handleFormChange('metadata.style', e.target.value)} />
                            <FormInput label="Tông màu" value={formData.metadata.tone} onChange={e => handleFormChange('metadata.tone', e.target.value)} />
                        </div>
                    </Accordion>
                     <Accordion title="Bối cảnh">
                        <div className="space-y-3">
                            <FormInput label="Địa điểm" value={formData.scene.setting.location} onChange={e => handleFormChange('scene.setting.location', e.target.value)} type="textarea" />
                            <FormInput label="Ánh sáng" value={formData.scene.setting.lighting} onChange={e => handleFormChange('scene.setting.lighting', e.target.value)} />
                             <FormInput label="Âm thanh môi trường" value={formData.scene.setting.environment_sound} onChange={e => handleFormChange('scene.setting.environment_sound', e.target.value)} />
                        </div>
                    </Accordion>
                    <Accordion title="Nhân vật">
                        {formData.scene.characters.map((char, index) => (
                            <div key={index} className="space-y-2 border-b border-slate-700 pb-3 mb-3">
                                <div className="flex justify-between items-center">
                                    <h4 className="font-semibold text-slate-300">Nhân vật {index + 1}</h4>
                                    <button onClick={() => removeArrayItem('scene.characters', index)}><TrashIcon className="w-5 h-5 text-red-500"/></button>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <FormInput label="Tên" value={char.name} onChange={e => handleArrayChange('scene.characters', index, 'name', e.target.value)} />
                                    <FormInput label="Loài" value={char.species} onChange={e => handleArrayChange('scene.characters', index, 'species', e.target.value)} />
                                    <FormInput label="Ngoại hình" value={char.appearance} onChange={e => handleArrayChange('scene.characters', index, 'appearance', e.target.value)} />
                                    <FormInput label="Cảm xúc" value={char.emotion} onChange={e => handleArrayChange('scene.characters', index, 'emotion', e.target.value)} />
                                    <FormInput label="Hành động" value={char.action} onChange={e => handleArrayChange('scene.characters', index, 'action', e.target.value)} />
                                    <FormInput label="Giọng nói" value={char.voice} onChange={e => handleArrayChange('scene.characters', index, 'voice', e.target.value)} />
                                </div>
                            </div>
                        ))}
                        <button onClick={() => addArrayItem('scene.characters', {name: '', species: '', appearance: '', emotion: '', action: '', voice: ''})} className="flex items-center gap-2 text-sky-400 mt-2"><PlusCircleIcon className="w-5 h-5"/>Thêm nhân vật</button>
                    </Accordion>
                    <Accordion title="Lời thoại">
                         {formData.scene.dialogues.map((dialogue, index) => (
                             <div key={index} className="space-y-2 border-b border-slate-700 pb-3 mb-3">
                                 <div className="flex justify-between items-center">
                                    <h4 className="font-semibold text-slate-300">Lời thoại {index + 1}</h4>
                                    <button onClick={() => removeArrayItem('scene.dialogues', index)}><TrashIcon className="w-5 h-5 text-red-500"/></button>
                                </div>
                                 <Dropdown label="Người nói" options={formData.scene.characters.map(c => ({value: c.name, label: c.name}))} value={dialogue.speaker} onChange={v => handleArrayChange('scene.dialogues', index, 'speaker', v)} />
                                 <FormInput label="Lời thoại" value={dialogue.text} onChange={e => handleArrayChange('scene.dialogues', index, 'text', e.target.value)} type="textarea" />
                             </div>
                         ))}
                        <button onClick={() => addArrayItem('scene.dialogues', {speaker: '', text: '', emotion: '', action: ''})} className="flex items-center gap-2 text-sky-400 mt-2"><PlusCircleIcon className="w-5 h-5"/>Thêm lời thoại</button>
                    </Accordion>

                </div>
                <Button onClick={handleGenerate} isLoading={isLoading}>Tạo Video</Button>
            </aside>
            <main className="w-[55%] lg:w-[60%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col">
                <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2 mb-4">Kết quả</h2>
                <div className="flex-grow flex items-center justify-center">
                    {isLoading ? <Spinner message={status || 'Đang tạo video...'} /> :
                     error ? <p className="text-red-400">{error}</p> :
                     videoUrl ? <video src={videoUrl} controls autoPlay loop className="max-w-full max-h-full rounded-lg" /> :
                     <div className="text-center text-slate-500">
                         <h3 className="text-2xl font-semibold mb-2">Sẵn sàng dựng phim!</h3>
                         <p>Điền kịch bản và nhấn "Tạo Video" để bắt đầu.</p>
                     </div>
                    }
                </div>
            </main>
        </div>
    );
};

export default DetailedVideoTab;