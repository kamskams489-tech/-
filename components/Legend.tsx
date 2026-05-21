

import React from 'react';
import { t, Language } from '../services/i18n';

interface LegendProps {
    language: Language;
}

const Legend: React.FC<LegendProps> = ({ language }) => {
  const legendItems = [
    { note: '[*]', description: t('legendEveryDay', language), classes: 'bg-blue-600 text-blue-100' },
    { note: '[1]', description: t('legendNoFriday', language), classes: 'bg-yellow-600 text-yellow-100' },
    { note: '[2]', description: t('legendFridayOnly', language), classes: 'bg-green-600 text-green-100' },
  ];

  return (
    <div className="mt-4 p-3 bg-black/5 dark:bg-gray-700/50 rounded-lg">
      <h4 className="text-md font-bold mb-2 text-gray-700 dark:text-gray-300">{t('legend', language)}</h4>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        {legendItems.map((item) => (
          <div key={item.note} className="flex items-center gap-2">
            <span className={`text-xs px-2 py-0.5 rounded-full inline-block ${item.classes}`}>{item.note}</span>
            <span className="text-sm text-gray-600 dark:text-gray-400">{item.description}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Legend;