import React from 'react';

interface FloatingAssistantButtonProps {
    onClick: () => void;
    glowEffect: boolean;
}

const FloatingAssistantButton: React.FC<FloatingAssistantButtonProps> = ({ onClick, glowEffect }) => {
    const buttonClasses = `fixed bottom-24 right-6 z-40 w-16 h-16 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full shadow-lg flex items-center justify-center text-white ${glowEffect ? 'neon-pulse-assistant' : ''}`;

    return (
        <button
            onClick={onClick}
            className={buttonClasses}
            aria-label="Open AI Assistant"
            title="Open AI Assistant"
        >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 20a10 10 0 100-20 10 10 0 000 20zM6 9a2 2 0 100-4 2 2 0 000 4zm8 0a2 2 0 100-4 2 2 0 000 4zm-4 7a4 4 0 003.464-6.004A2 2 0 0113 9h-2a1 1 0 00-1 1v1a1 1 0 102 0v-1h1a.5.5 0 01.5.5 2.5 2.5 0 01-5 0A.5.5 0 017 11h1v-1a1 1 0 10-2 0v1a1 1 0 001 1h2a2 2 0 01-1.936 2.496A4.002 4.002 0 006 13a4 4 0 004 4z" clipRule="evenodd" />
            </svg>
        </button>
    );
};

export default FloatingAssistantButton;