import React from 'react';
import { AlertCircle, HelpCircle, X } from 'lucide-react';

export default function ConfirmModal({ 
  isOpen, 
  title = 'Xác nhận', 
  message, 
  onConfirm, 
  onCancel, 
  confirmText = 'Xác nhận', 
  cancelText = 'Hủy',
  type = 'danger' // 'danger' | 'warning' | 'info'
}) {
  if (!isOpen) return null;

  const typeConfig = {
    danger: {
      icon: <AlertCircle className="w-12 h-12 text-red-500 mb-4" />,
      confirmBtn: 'bg-red-600 hover:bg-red-700 focus:ring-red-500',
      titleColor: 'text-red-900'
    },
    warning: {
      icon: <HelpCircle className="w-12 h-12 text-orange-500 mb-4" />,
      confirmBtn: 'bg-orange-600 hover:bg-orange-700 focus:ring-orange-500',
      titleColor: 'text-orange-900'
    },
    info: {
      icon: <HelpCircle className="w-12 h-12 text-blue-500 mb-4" />,
      confirmBtn: 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500',
      titleColor: 'text-blue-900'
    }
  };

  const config = typeConfig[type] || typeConfig.danger;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop with blur */}
      <div 
        className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300"
        onClick={onCancel}
      />
      
      {/* Modal Content */}
      <div className="relative bg-white/90 backdrop-blur-md rounded-2xl shadow-2xl w-full max-w-md transform transition-all duration-300 border border-white/20 animate-in fade-in zoom-in duration-300">
        <button 
          onClick={onCancel}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors"
        >
          <X size={20} />
        </button>

        <div className="p-8 flex flex-col items-center text-center">
          {config.icon}
          
          <h3 className={`text-xl font-bold mb-2 ${config.titleColor}`}>
            {title}
          </h3>
          
          <p className="text-gray-600 mb-8 whitespace-pre-wrap leading-relaxed">
            {message}
          </p>
          
          <div className="flex gap-3 w-full">
            <button
              onClick={onCancel}
              className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 font-semibold rounded-xl hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-300 transition-all active:scale-95"
            >
              {cancelText}
            </button>
            <button
              onClick={onConfirm}
              className={`flex-1 px-6 py-3 text-white font-semibold rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all active:scale-95 ${config.confirmBtn}`}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
