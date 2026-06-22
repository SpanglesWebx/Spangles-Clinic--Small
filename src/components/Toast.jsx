import React, { useEffect, useState } from 'react';
import { HiCheck, HiX, HiExclamation, HiInformationCircle } from 'react-icons/hi';

const Toast = ({ type, message, onClose, duration = 1500 }) => {
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsClosing(true);
      setTimeout(() => onClose(), 300); // Wait for exit animation
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const variants = {
    success: {
      icon: <HiCheck size={20} className="text-white" />,
      bg: 'bg-[#2e37a4]',
      progressBg: 'bg-[#2e37a4]',
    },
    error: {
      icon: <HiX size={20} className="text-white" />,
      bg: 'bg-red-600',
      progressBg: 'bg-red-600',
    },
    invalid: {
      icon: <HiExclamation size={20} className="text-white" />,
      bg: 'bg-orange-500',
      progressBg: 'bg-orange-500',
    },
    info: {
      icon: <HiInformationCircle size={20} className="text-white" />,
      bg: 'bg-blue-400',
      progressBg: 'bg-blue-400',
    }
  };

  const currentVariant = variants[type] || variants.info;

  return (
    <div className={`fixed top-5 right-5 z-[9999] transition-all duration-300 ${isClosing ? 'opacity-0 translate-x-full' : 'animate-slide-in-right'}`}>
      <div className="bg-white rounded shadow-lg flex flex-col overflow-hidden min-w-[500px] border border-gray-100">
        <div className="flex items-center p-4 gap-4">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${currentVariant.bg}`}>
            {currentVariant.icon}
          </div>
          <div className="text-sm font-medium text-gray-800">
            {message}
          </div>
        </div>
        <div className="h-1 w-full bg-gray-100">
          <div 
            className={`h-full ${currentVariant.progressBg} animate-shrink-width`}
            style={{ animationDuration: `${duration}ms` }}
          ></div>
        </div>
      </div>
    </div>
  );
};

export default Toast;
