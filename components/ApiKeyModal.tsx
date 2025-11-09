import React, { useState, useEffect } from 'react';
import { SparklesIcon } from './icons/SparklesIcon';
import { ExclamationCircleIcon } from './icons/ExclamationCircleIcon';
import { KeyIcon } from './icons/KeyIcon';
import { getAllApiKeys, setApiKey as saveApiKey } from '../services/apiKeyService';

interface ApiKeyModalProps {
  onClose: () => void;
  onSave: () => void;
  initialError?: string | null;
}

const providers = [
  { id: 'google', name: 'Google AI' },
  { id: 'openai', name: 'OpenAI' },
  { id: 'hailo', name: 'Hailuo AI' },
  { id: 'runway', name: 'Runway' },
  { id: 'kling', name: 'Kling AI' },
  { id: 'vidu', name: 'Vidu' },
];

const maskApiKey = (key: string) => {
    if (!key) return '';
    if (key.length <= 8) return '****';
    return `${key.slice(0, 4)}...${key.slice(-4)}`;
};

const ApiKeyInstructions: React.FC<{ providerId: string }> = ({ providerId }) => {
    const instructions = {
        google: {
            title: 'Cách lấy Google AI API Key',
            steps: [
                'Truy cập vào Google AI Studio.',
                'Nhấp vào "Get API key".',
                'Tạo một API key mới trong dự án Google Cloud của bạn.',
                'Sao chép key và dán vào ô bên trên.',
            ],
            link: 'https://aistudio.google.com/app/apikey',
            linkText: 'Lấy Google AI Key tại đây'
        },
        openai: {
            title: 'Cách lấy OpenAI API Key',
            steps: [
                'Đăng nhập vào tài khoản OpenAI của bạn.',
                'Đi đến trang quản lý API keys.',
                'Tạo một "secret key" mới.',
                'Sao chép key và dán vào ô bên trên.',
            ],
            link: 'https://platform.openai.com/api-keys',
            linkText: 'Lấy OpenAI Key tại đây'
        },
        hailo: {
            title: 'Cách lấy Hailuo AI API Key',
            steps: [
                'Truy cập vào cổng thông tin dành cho nhà phát triển của Hailuo AI.',
                'Đăng ký hoặc đăng nhập vào tài khoản.',
                'Điều hướng đến bảng điều khiển và tạo một key mới.',
                'Sao chép key và dán vào ô bên trên.',
            ],
            link: '#',
            linkText: 'Truy cập cổng Hailuo AI'
        },
        runway: {
            title: 'Cách lấy Runway API Key',
            steps: [
                'Đăng nhập vào tài khoản RunwayML của bạn.',
                'Đi đến trang "Account Settings".',
                'Tìm đến mục "API Keys" và tạo một key mới.',
                'Sao chép key và dán vào ô bên trên.',
            ],
            link: 'https://runwayml.com/settings',
            linkText: 'Lấy Runway Key tại đây'
        },
        kling: {
            title: 'Cách lấy Kling AI API Key',
            steps: [
                'Truy cập vào trang web của Kling AI.',
                'Đăng ký tài khoản dành cho nhà phát triển.',
                'Trong bảng điều khiển, điều hướng đến phần API.',
                'Tạo và sao chép API key mới của bạn.',
            ],
            link: '#',
            linkText: 'Truy cập Kling AI Developer Portal'
        },
        vidu: {
            title: 'Cách lấy Vidu API Key',
            steps: [
                'Đăng nhập vào nền tảng Vidu.',
                'Tìm mục "Developer" hoặc "API Access" trong cài đặt tài khoản.',
                'Tạo một token truy cập API mới.',
                'Sao chép token và dán vào ô bên trên.',
            ],
            link: '#',
            linkText: 'Truy cập Vidu'
        }
    };

    const currentInstruction = instructions[providerId as keyof typeof instructions];

    if (!currentInstruction) return null;

    return (
        <div className="mt-6 text-sm text-slate-400 border-t border-slate-700 pt-4">
            <h4 className="font-semibold text-slate-300 mb-2">{currentInstruction.title}</h4>
            <ol className="list-decimal list-inside space-y-1.5 pl-1">
                {currentInstruction.steps.map((step, index) => (
                    <li key={index}>{step}</li>
                ))}
            </ol>
            <a 
                href={currentInstruction.link} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="inline-block mt-3 text-sky-400 hover:text-sky-300 font-semibold hover:underline"
            >
                {currentInstruction.linkText} &rarr;
            </a>
        </div>
    );
};


export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ onClose, onSave, initialError }) => {
  const [apiKeys, setApiKeys] = useState(getAllApiKeys());
  const [selectedProvider, setSelectedProvider] = useState('google');
  const [keyInput, setKeyInput] = useState('');

  useEffect(() => {
    setKeyInput(apiKeys[selectedProvider] || '');
  }, [selectedProvider, apiKeys]);

  const handleSave = () => {
    saveApiKey(selectedProvider, keyInput.trim());
    setApiKeys(prev => ({ ...prev, [selectedProvider]: keyInput.trim() }));
    onSave();
  };
  
  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      handleSave();
    }
  };

  const currentProvider = providers.find(p => p.id === selectedProvider);

  return (
    <div className="fixed inset-0 bg-slate-900 bg-opacity-95 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={onClose}>
      <div 
        className="bg-slate-800 border border-slate-700 rounded-xl shadow-2xl max-w-2xl w-full text-slate-200 animate-fade-in-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-slate-700">
            <h1 className="text-2xl font-bold flex items-center gap-3">
              <KeyIcon className="w-7 h-7 text-sky-400" />
              Quản lý API Keys
            </h1>
            <p className="text-slate-400 mt-1">Kết nối với các nhà cung cấp AI của bạn.</p>
        </div>

        <div className="flex">
            {/* Left Pane: Provider List */}
            <div className="w-1/3 border-r border-slate-700 bg-slate-900/50">
                <nav className="p-4 space-y-2">
                    {providers.map(provider => (
                        <button
                            key={provider.id}
                            onClick={() => setSelectedProvider(provider.id)}
                            className={`w-full text-left px-4 py-2.5 rounded-md text-sm font-semibold transition-colors flex items-center justify-between ${
                                selectedProvider === provider.id
                                ? 'bg-sky-600 text-white'
                                : 'text-slate-300 hover:bg-slate-700'
                            }`}
                        >
                            {provider.name}
                             {apiKeys[provider.id] && <span className="w-2 h-2 bg-green-400 rounded-full"></span>}
                        </button>
                    ))}
                </nav>
            </div>

            {/* Right Pane: Key Input */}
            <div className="w-2/3 p-6 flex flex-col">
                <h2 className="text-xl font-semibold mb-3">Kết nối với {currentProvider?.name}</h2>
                {initialError && selectedProvider === 'google' && (
                    <div className="bg-red-900/30 border border-red-500/30 text-red-300 text-sm p-3 rounded-md mb-4 flex items-start gap-2">
                        <ExclamationCircleIcon className="w-5 h-5 mt-0.5 flex-shrink-0" />
                        <span>{initialError}</span>
                    </div>
                )}
                 <p className="text-slate-400 text-sm mb-1">
                    API Key hiện tại: {maskApiKey(apiKeys[selectedProvider] || '') || 'Chưa có'}
                </p>
                <input
                    type="password"
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={`Nhập API Key ${currentProvider?.name} của bạn`}
                    className="w-full p-3 bg-slate-700 border border-slate-600 rounded-md shadow-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition text-white placeholder-slate-500"
                    aria-label={`${currentProvider?.name} API Key`}
                />

                <ApiKeyInstructions providerId={selectedProvider} />
                
                <div className="mt-auto pt-6 flex justify-end gap-3">
                    <button 
                        onClick={onClose}
                        className="bg-slate-600 hover:bg-slate-500 text-white font-bold py-2 px-5 rounded-md transition-colors"
                    >
                        Đóng
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={!keyInput.trim()}
                        className="bg-sky-600 text-white font-bold py-2 px-5 rounded-md hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-sky-500 transition-colors duration-200 disabled:bg-slate-600 disabled:cursor-not-allowed"
                    >
                        Lưu Key
                    </button>
                </div>
            </div>
        </div>
      </div>
      <style>{`
        @keyframes fade-in-up {
            from { opacity: 0; transform: translateY(20px) scale(0.98); }
            to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .animate-fade-in-up {
            animation: fade-in-up 0.4s ease-out forwards;
        }
      `}</style>
    </div>
  );
};