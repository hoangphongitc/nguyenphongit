
import React, { useState } from 'react';
import { AiContentTopicResult } from '../../types';
import { AI_CONTENT_TOPICS } from '../../constants';
import { ImageUploader } from '../ImageUploader';
import { Button } from '../Button';
import { Spinner } from '../Spinner';
import { CopyIcon } from '../icons/CopyIcon';
import { generatePostsFromImage, generatePostsFromTopic } from '../../services/geminiService';

interface TabProps {
    handleApiCall: (apiFunction: () => Promise<any>, setLoading: (loading: boolean) => void, setError: (error: string | null) => void, onSuccess: (result: any) => void) => Promise<void>;
}

const AiContentTab: React.FC<TabProps> = ({ handleApiCall }) => {
    const [activeSubTab, setActiveSubTab] = useState<'from-image' | 'from-topic'>('from-topic');
    const [image, setImage] = useState<File | null>(null);
    const [topic, setTopic] = useState<string>('Tips làm đẹp mỗi ngày');
    const [genders, setGenders] = useState<string[]>(['Nữ']);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [result, setResult] = useState<any[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [copySuccess, setCopySuccess] = useState<string>('');

    const handleGenderChange = (gender: string) => {
        setGenders(prev =>
            prev.includes(gender)
                ? prev.filter(g => g !== gender)
                : [...prev, gender]
        );
    };

    const handleGenerate = () => {
        setResult([]);
        if (activeSubTab === 'from-image') {
            if (!image) {
                setError("Vui lòng tải lên một ảnh.");
                return;
            }
            handleApiCall(
                () => generatePostsFromImage(image),
                setIsLoading,
                setError,
                (results) => setResult(results)
            );
        } else { // from-topic
            handleApiCall(
                () => generatePostsFromTopic(topic, genders),
                setIsLoading,
                setError,
                (results) => setResult(results)
            );
        }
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

    const renderResults = (loading: boolean, err: string | null, results: any[]) => (
         <>
            {loading ? (
                <Spinner message="Đang tạo nội dung..." />
            ) : err ? (
                <div className="m-auto text-center">
                    <p className="text-red-400 font-semibold">{err}</p>
                </div>
            ) : results.length > 0 ? (
                <div className="flex-grow overflow-y-auto pr-2 -mr-2">
                    {typeof results[0] === 'string' ? (
                        <div className="bg-slate-700/50 p-4 rounded-lg">
                            <ul className="space-y-4">
                                {(results as string[]).map((post, index) => (
                                    <li key={index} className="border-b border-slate-600 pb-3 last:border-b-0 whitespace-pre-wrap">{post}</li>
                                ))}
                            </ul>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {(results as AiContentTopicResult[]).map((item, index) => (
                                <div key={index} className="bg-slate-700/50 p-4 rounded-lg">
                                    <p className="whitespace-pre-wrap mb-4 pb-4 border-b border-slate-600">{item.post}</p>
                                    <div className="bg-slate-900/50 p-3 rounded">
                                        <div className="flex justify-between items-center">
                                            <p className="text-sm font-semibold text-cyan-400">Prompt tạo ảnh (English):</p>
                                            <button onClick={() => handleCopy(item.prompt_en)} className="p-1 text-slate-400 hover:text-sky-400 transition" title="Sao chép"><CopyIcon className="w-4 h-4" /></button>
                                        </div>
                                        <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono mt-1 bg-black/20 p-2 rounded">{item.prompt_en}</pre>
                                        
                                        <div className="flex justify-between items-center mt-3">
                                            <p className="text-sm font-semibold text-cyan-400">Prompt tạo ảnh (Tiếng Việt):</p>
                                            <button onClick={() => handleCopy(item.prompt_vi)} className="p-1 text-slate-400 hover:text-sky-400 transition" title="Sao chép"><CopyIcon className="w-4 h-4" /></button>
                                        </div>
                                        <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono mt-1 bg-black/20 p-2 rounded">{item.prompt_vi}</pre>
                                    </div>
                                </div>
                            ))}
                            {copySuccess && <p className="text-xs text-green-400 text-center pt-2 fixed bottom-5 left-1/2 -translate-x-1/2 bg-slate-800 px-3 py-1 rounded-full">{copySuccess}</p>}
                        </div>
                    )}
                </div>
            ) : (
                <div className="m-auto text-center text-slate-500">
                    <h2 className="text-2xl font-semibold mb-2">Sẵn sàng viết nội dung!</h2>
                    <p>Chọn tuỳ chọn và nhấn nút để AI bắt đầu sáng tạo.</p>
                </div>
            )}
        </>
    );

    const subTabButtonClass = (tabName: string) => 
        `flex-1 py-2 px-4 text-sm font-semibold rounded-md focus:outline-none transition-colors ${
            activeSubTab === tabName 
            ? 'bg-sky-600 text-white shadow' 
            : 'text-slate-300 hover:bg-slate-600'
        }`;

    return (
        <div className="flex-grow flex p-4 lg:p-6 gap-6">
            <aside className="w-[35%] lg:w-[30%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col space-y-6 overflow-y-auto">
                <div className="flex bg-slate-700 rounded-lg p-1">
                    <button onClick={() => setActiveSubTab('from-topic')} className={subTabButtonClass('from-topic')}>Tạo từ chủ đề</button>
                    <button onClick={() => setActiveSubTab('from-image')} className={subTabButtonClass('from-image')}>Tạo từ ảnh có sẵn</button>
                </div>
                
                {activeSubTab === 'from-topic' && (
                    <div className="space-y-4 flex flex-col flex-grow">
                        <div>
                            <label htmlFor="topic-select" className="block text-base font-semibold text-slate-300 mb-2">Chọn chủ đề có sẵn</label>
                            <select
                                id="topic-select"
                                value={topic}
                                onChange={(e) => setTopic(e.target.value)}
                                className="w-full p-3 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white"
                            >
                                {AI_CONTENT_TOPICS.map(group => (
                                    <optgroup key={group.name} label={group.name}>
                                        {group.categories.map(category => 
                                            category.topics.map(topic => (
                                                <option key={topic} value={topic}>{topic}</option>
                                            ))
                                        )}
                                    </optgroup>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="custom-topic-input" className="block text-base font-semibold text-slate-300 mb-2">Hoặc nhập chủ đề của bạn</label>
                            <input
                                id="custom-topic-input"
                                type="text"
                                value={topic}
                                onChange={(e) => setTopic(e.target.value)}
                                placeholder="Ví dụ: Review quán cà phê mới mở"
                                className="w-full p-3 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 transition text-white placeholder:text-slate-400"
                            />
                        </div>
                        <div>
                            <label className="block text-base font-semibold text-slate-300 mb-2">Chọn nhân vật cho prompt ảnh</label>
                            <div className="flex items-center gap-6">
                                <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                                    <input type="checkbox" checked={genders.includes('Nam')} onChange={() => handleGenderChange('Nam')} className="h-4 w-4 rounded bg-slate-700 border-slate-500 text-sky-500 focus:ring-sky-500" />
                                    Nam
                                </label>
                                <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                                    <input type="checkbox" checked={genders.includes('Nữ')} onChange={() => handleGenderChange('Nữ')} className="h-4 w-4 rounded bg-slate-700 border-slate-500 text-sky-500 focus:ring-sky-500" />
                                    Nữ
                                </label>
                            </div>
                        </div>
                        <div className="flex-grow"></div>
                    </div>
                )}

                {activeSubTab === 'from-image' && (
                        <div className="space-y-4 flex flex-col flex-grow">
                        <p className="text-sm text-slate-400">Tải ảnh lên để AI viết 5 bài đăng Facebook theo phong cách thả thính, dễ thương.</p>
                        <ImageUploader
                            label="Tải ảnh để tạo nội dung"
                            onFileSelect={setImage}
                            className="h-[250px]"
                        />
                        <div className="flex-grow"></div>
                    </div>
                )}
                <Button onClick={handleGenerate} isLoading={isLoading}>Tạo bài viết</Button>
            </aside>
            <main className="w-[65%] lg:w-[70%] bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col">
                    <h2 className="text-xl font-bold text-sky-400 border-b-2 border-sky-400/30 pb-2 mb-4">Kết quả</h2>
                    {renderResults(isLoading, error, result)}
            </main>
        </div>
    );
};

export default AiContentTab;
