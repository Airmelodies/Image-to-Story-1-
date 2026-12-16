/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
import { ClockIcon, ArrowRightIcon, DocumentIcon, PhotoIcon } from '@heroicons/react/24/outline';
import { StoryboardFrame } from '../services/gemini';

export interface Creation {
  id: string;
  name: string;
  html: string;
  originalImage?: string; 
  posterImage?: string;
  storyboard: StoryboardFrame[];
  posterMetadata: {
    title: string;
    tagline: string;
    genre: string;
    billingBlock: string;
    rating: string;
    visualPrompt: string;
    visualStyle: string;
    titleFontSize?: number;
    titleXOffset?: number;
    titleYOffset?: number;
  };
  timestamp: Date;
}

interface CreationHistoryProps {
  history: Creation[];
  onSelect: (creation: Creation) => void;
}

export const CreationHistory: React.FC<CreationHistoryProps> = ({ history, onSelect }) => {
  if (history.length === 0) return null;

  return (
    <div className="w-full animate-in fade-in slide-in-from-bottom-8 duration-700">
      <div className="flex items-center space-x-3 mb-3 px-2">
        <ClockIcon className="w-4 h-4 text-zinc-500" />
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">Archive</h2>
        <div className="h-px flex-1 bg-zinc-800"></div>
      </div>
      <div className="flex overflow-x-auto space-x-4 pb-2 px-2 scrollbar-hide">
        {history.map((item) => (
          <button key={item.id} onClick={() => onSelect(item)} className="group flex-shrink-0 relative flex flex-col text-left w-44 h-28 bg-zinc-900/50 hover:bg-zinc-800 border border-zinc-800 rounded-lg overflow-hidden transition-all">
            <div className="p-4 flex flex-col h-full">
              <div className="flex items-start justify-between mb-2">
                <div className="p-1.5 bg-zinc-800 rounded"><PhotoIcon className="w-4 h-4 text-zinc-400" /></div>
                <span className="text-[10px] font-mono text-zinc-600">{item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <div className="mt-auto">
                <h3 className="text-sm font-medium text-zinc-300 truncate">{item.posterMetadata?.title || item.name}</h3>
                <div className="flex items-center space-x-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="text-[10px] text-amber-500 font-bold uppercase tracking-widest">Restore</span>
                  <ArrowRightIcon className="w-3 h-3 text-amber-500" />
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
