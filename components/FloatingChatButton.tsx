import React from 'react';

interface FloatingChatButtonProps {
    onClick: () => void;
    glowEffect: boolean;
}

const FloatingChatButton: React.FC<FloatingChatButtonProps> = ({ onClick, glowEffect }) => {
    const buttonClasses = `fixed bottom-6 right-6 z-40 w-16 h-16 bg-gradient-to-br from-pink-500 to-purple-600 rounded-full shadow-lg flex items-center justify-center text-white ${glowEffect ? 'neon-pulse-chat' : ''}`;

    return (
        <button
            onClick={onClick}
            className={buttonClasses}
            aria-label="Open Chat Hub"
            title="Open Chat Hub"
        >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 5v8a2 2 0 01-2 2h-5l-5 4v-4H4a2 2 0 01-2-2V5a2 2 0 012-2h12a2 2 0 012 2zM7 8H5v2h2V8zm2 0h2v2H9V8zm6 0h-2v2h2V8z" clipRule="evenodd" />
            </svg>
        </button>
    );
};

export default FloatingChatButton;