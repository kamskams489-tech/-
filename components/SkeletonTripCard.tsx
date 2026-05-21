import React from 'react';

const SkeletonTripCard: React.FC = () => {
    return (
        <div className="bg-[var(--card-bg-color)] p-4 rounded-lg border border-black/10 pt-8 relative overflow-hidden">
            <div className="shimmer absolute inset-0"></div>
            <div className="relative z-10">
                <div className="absolute top-2 left-1/2 -translate-x-1/2 h-4 w-24 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
                <div className="absolute top-0 left-3 h-6 w-20 bg-gray-300 dark:bg-gray-600 rounded-b-lg"></div>
                
                <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                        <div className="h-6 w-16 bg-gray-400 dark:bg-gray-500 rounded"></div>
                        <div className="h-4 w-12 bg-gray-400 dark:bg-gray-500 rounded-full"></div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                        <div className="h-3 w-12 bg-gray-300 dark:bg-gray-600 rounded"></div>
                        <div className="h-4 w-16 bg-gray-400 dark:bg-gray-500 rounded"></div>
                    </div>
                </div>

                <div className="flex items-center justify-between mt-4">
                    <div className="flex flex-col items-center gap-1">
                        <div className="h-3 w-12 bg-gray-300 dark:bg-gray-600 rounded"></div>
                        <div className="h-6 w-20 bg-gray-400 dark:bg-gray-500 rounded"></div>
                    </div>
                    <div className="h-px w-full bg-gray-400 dark:bg-gray-500 mx-4"></div>
                    <div className="flex flex-col items-center gap-1">
                        <div className="h-3 w-12 bg-gray-300 dark:bg-gray-600 rounded"></div>
                        <div className="h-6 w-20 bg-gray-400 dark:bg-gray-500 rounded"></div>
                    </div>
                </div>

                <div className="h-3 w-48 bg-gray-300 dark:bg-gray-600 rounded mx-auto mt-4"></div>

                <div className="mt-4 pt-3 border-t border-black/10 dark:border-gray-600/50">
                    <div className="flex justify-between items-center h-[36px]">
                        <div className="h-4 w-32 bg-gray-300 dark:bg-gray-600 rounded"></div>
                        <div className="flex items-center gap-2">
                            <div className="h-8 w-8 bg-gray-300 dark:bg-gray-600 rounded-md"></div>
                            <div className="h-8 w-16 bg-gray-400 dark:bg-gray-500 rounded-md"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SkeletonTripCard;