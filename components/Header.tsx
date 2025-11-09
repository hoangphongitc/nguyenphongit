



import React from 'react';
import { PencilSquareIcon } from './icons/PencilSquareIcon';
import { MegaphoneIcon } from './icons/MegaphoneIcon';
import { UserCircleIcon } from './icons/UserCircleIcon';
import { PhotoIcon } from './icons/PhotoIcon';
import { IdentificationIcon } from './icons/IdentificationIcon';
import { MagnifyingGlassPlusIcon } from './icons/MagnifyingGlassPlusIcon';
import { ShoppingBagIcon } from './icons/ShoppingBagIcon';
import { UsersIcon } from './icons/UsersIcon';
import { FilmIcon } from './icons/FilmIcon';
import { DocumentTextIcon } from './icons/DocumentTextIcon';
import { VideoCameraIcon } from './icons/VideoCameraIcon';
import { SwatchIcon } from './icons/SwatchIcon';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const menuItems = [
  { id: 'text-to-image', main: 'Tạo & Chỉnh ảnh', icon: <PencilSquareIcon className="w-4 h-4" /> },
  { id: 'ad-image', main: 'Ảnh quảng cáo', icon: <MegaphoneIcon className="w-4 h-4" /> },
  { id: 'fashion-image', main: 'Ảnh thời trang', icon: <SwatchIcon className="w-4 h-4" /> },
  { id: 'profile-photo', main: 'Ảnh profile', icon: <UserCircleIcon className="w-4 h-4" /> },
  { id: 'template-image', main: 'Ảnh theo mẫu', icon: <PhotoIcon className="w-4 h-4" /> },
  { id: 'id-photo', main: 'Ảnh thẻ', icon: <IdentificationIcon className="w-4 h-4" /> },
  { id: 'enhance-detail', main: 'Tăng chi tiết', icon: <MagnifyingGlassPlusIcon className="w-4 h-4" /> },
  { id: 'change-outfit', main: 'Thay trang phục', icon: <ShoppingBagIcon className="w-4 h-4" /> },
  { id: 'consistent-character', main: 'Tạo ảnh đồng nhất nhân vật', icon: <UsersIcon className="w-4 h-4" /> },
  { id: 'video-studio', main: 'Video Studio', icon: <VideoCameraIcon className="w-4 h-4" />, isNew: true },
  { id: 'video-generation', main: 'Tạo video hàng loạt', icon: <FilmIcon className="w-4 h-4" />, isNew: true },
  { id: 'ai-content', main: 'Tạo content', icon: <DocumentTextIcon className="w-4 h-4" />, isNew: true },
];

const NewBadge = () => (
    <span className="absolute -top-1.5 -right-1.5 bg-gradient-to-r from-sky-400 to-cyan-400 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
      Mới
    </span>
);

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab }) => {
  return (
    <div className="w-full bg-slate-900/70 backdrop-blur-sm py-3 flex justify-center sticky top-0 z-20 shadow-lg">
      <div className="flex items-center justify-center space-x-2 px-4 overflow-x-auto">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`relative flex items-center justify-center gap-2 flex-shrink-0 px-4 py-2 rounded-full text-center text-xs font-medium transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-blue-500 ${
              activeTab === item.id
                ? 'bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-700'
            }`}
          >
            {item.icon}
            {item.main}
            {item.isNew && <NewBadge />}
          </button>
        ))}
      </div>
    </div>
  );
};