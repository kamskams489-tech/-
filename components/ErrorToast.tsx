import React, { useEffect } from 'react';

interface ErrorToastProps {
    message: string;
    onClose: () => void;
}

const ErrorToast: React.FC<ErrorToastProps> = ({ message, onClose }) => {
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose();
        }, 6000); // Close after 6 seconds

        return () => clearTimeout(timer);
    }, [onClose]);

    return (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] w-full max-w-md p-4">
            <div className='text-white rounded-lg shadow-lg flex items-center justify-between p-4 slide-in-bottom bg-red-600'>
                <div className="flex items-center gap-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-sm font-medium">{message}</p>
                </div>
                <button onClick={onClose} className="text-red-100 hover:text-white text-2xl leading-none font-bold flex-shrink-0 ml-4">&times;</button>
            </div>
        </div>
    );
};

export default ErrorToast;