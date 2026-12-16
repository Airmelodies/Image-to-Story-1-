/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useRef } from 'react';
import { Hero } from './components/Hero';
import { InputArea } from './components/InputArea';
import { LivePreview } from './components/LivePreview';
import { CreationHistory, Creation } from './components/CreationHistory';
import { bringToLife, generatePosterArt } from './services/gemini';
import { ArrowUpTrayIcon } from '@heroicons/react/24/solid';

const App: React.FC = () => {
  const [activeCreation, setActiveCreation] = useState<Creation | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [history, setHistory] = useState<Creation[]>([]);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('cinescript_history_v6');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setHistory(parsed.map((item: any) => ({ ...item, timestamp: new Date(item.timestamp) })));
      } catch (e) { console.error(e); }
    }
  }, []);

  useEffect(() => {
    if (history.length > 0) {
      localStorage.setItem('cinescript_history_v6', JSON.stringify(history));
    }
  }, [history]);

  const handleUpdateCreation = (updated: Creation) => {
    setActiveCreation(updated);
    setHistory(h => [updated, ...h.filter(i => i.id !== updated.id)]);
  };

  const handleGenerate = async (promptText: string, file?: File, genres?: string[], enhanceNuance?: boolean) => {
    setIsGenerating(true);
    setActiveCreation(null);

    try {
      let imageBase64: string | undefined;
      let mimeType: string | undefined;

      if (file) {
        imageBase64 = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = () => resolve((reader.result as string).split(',')[1]);
        });
        mimeType = file.type.toLowerCase();
      }

      const project = await bringToLife(promptText, imageBase64, mimeType, genres, enhanceNuance);
      
      const newCreation: Creation = {
        id: crypto.randomUUID(),
        name: file ? file.name : project.posterMetadata.title,
        html: project.html,
        storyboard: project.storyboard,
        posterMetadata: { ...project.posterMetadata },
        posterImage: '', 
        originalImage: imageBase64 && mimeType ? `data:${mimeType};base64,${imageBase64}` : undefined,
        timestamp: new Date(),
      };

      setActiveCreation(newCreation);
      setIsGenerating(false);

      generatePosterArt(project.posterMetadata.visualPrompt).then(img => {
        setActiveCreation(prev => prev?.id === newCreation.id ? { ...prev, posterImage: img } : prev);
      }).catch(console.error);

      setHistory(prev => [newCreation, ...prev]);
    } catch (error) {
      alert("Analysis failed. Try supported formats (JPG/PNG/PDF).");
      setIsGenerating(false);
    }
  };

  return (
    <div className="h-[100dvh] bg-zinc-950 bg-dot-grid text-zinc-50 selection:bg-amber-500/30 overflow-y-auto overflow-x-hidden flex flex-col">
      <div className={`flex-1 flex flex-col w-full max-w-7xl mx-auto px-4 transition-all duration-700 ${activeCreation || isGenerating ? 'opacity-0 scale-95 blur-sm pointer-events-none hidden' : 'opacity-100 scale-100'}`}>
        <div className="flex-1 flex flex-col justify-center items-center py-20">
          <Hero />
          <InputArea onGenerate={handleGenerate} isGenerating={isGenerating} />
        </div>
        <div className="mt-auto pb-8 flex flex-col items-center gap-6">
            <CreationHistory history={history} onSelect={setActiveCreation} />
        </div>
      </div>
      <LivePreview creation={activeCreation} isLoading={isGenerating} isFocused={!!activeCreation || isGenerating} onReset={() => setActiveCreation(null)} onUpdate={handleUpdateCreation} />
    </div>
  );
};

export default App;
