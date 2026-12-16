/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useEffect, useState, useRef } from 'react';
import { 
  TicketIcon, SparklesIcon, DocumentTextIcon, 
  ArrowPathIcon, PrinterIcon, CheckIcon, 
  Squares2X2Icon, PhotoIcon, FilmIcon
} from '@heroicons/react/24/outline';
import { Creation } from './CreationHistory';
import { generatePosterArt, generateStoryboardFrame } from '../services/gemini';

interface LivePreviewProps {
  creation: Creation | null;
  isLoading: boolean;
  isFocused: boolean;
  onReset: () => void;
  onUpdate: (updated: Creation) => void;
}

const LoadingStep = ({ text, active, completed }: { text: string, active: boolean, completed: boolean }) => (
    <div className={`flex items-center space-x-3 transition-all duration-500 ${active || completed ? 'opacity-100 translate-x-0' : 'opacity-30 translate-x-4'}`}>
        <div className={`w-4 h-4 flex items-center justify-center ${completed ? 'text-amber-400' : active ? 'text-amber-500' : 'text-zinc-700'}`}>
            {completed ? <CheckIcon className="w-4 h-4" /> : active ? <div className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse"></div> : <div className="w-1.5 h-1.5 bg-zinc-700 rounded-full"></div>}
        </div>
        <span className={`font-mono text-[10px] tracking-wide uppercase ${active ? 'text-zinc-200' : completed ? 'text-zinc-400 line-through' : 'text-zinc-600'}`}>{text}</span>
    </div>
);

export const LivePreview: React.FC<LivePreviewProps> = ({ creation, isLoading, isFocused, onReset, onUpdate }) => {
    const [viewMode, setViewMode] = useState<'pitch' | 'poster' | 'storyboard'>('pitch');
    const [loadingStep, setLoadingStep] = useState(0);
    const [renderingActs, setRenderingActs] = useState<Set<number>>(new Set());

    const iframeRef = useRef<HTMLIFrameElement>(null);

    useEffect(() => {
        if (creation && !isLoading) {
            // Default to pitch view for new creations
            if (viewMode !== 'storyboard' && viewMode !== 'poster') {
              setViewMode('pitch');
            }
        }
    }, [creation, isLoading]);

    useEffect(() => {
        if (isLoading) {
            setLoadingStep(0);
            const interval = setInterval(() => setLoadingStep(p => (p < 3 ? p + 1 : p)), 1800); 
            return () => clearInterval(interval);
        }
    }, [isLoading]);

    const handleGenerateStoryboard = async (index: number) => {
      if (!creation || !creation.storyboard || creation.storyboard[index].imageUrl || renderingActs.has(index)) return;
      
      setRenderingActs(prev => new Set(prev).add(index));
      const frame = creation.storyboard[index];
      
      try {
        const url = await generateStoryboardFrame(
          frame.visualPrompt, 
          creation.posterMetadata.visualStyle,
          creation.originalImage
        );
        const newStoryboard = [...creation.storyboard];
        newStoryboard[index] = { ...frame, imageUrl: url };
        onUpdate({ ...creation, storyboard: newStoryboard });
      } catch (e) {
        console.error("Storyboard generation failed for act", index + 1, e);
      } finally {
        setRenderingActs(prev => {
          const next = new Set(prev);
          next.delete(index);
          return next;
        });
      }
    };

    const handleGenerateAllStoryboard = async () => {
      if (!creation?.storyboard) return;
      // We do this in sequence or small batches to avoid hitting rate limits too hard
      for (let i = 0; i < creation.storyboard.length; i++) {
        if (!creation.storyboard[i].imageUrl) {
          await handleGenerateStoryboard(i);
        }
      }
    };

    if (!isFocused && !isLoading) return null;

  return (
    <div className={`fixed z-40 flex flex-col rounded-lg overflow-hidden border border-zinc-800 bg-[#0E0E10] shadow-2xl transition-all duration-700 ${isFocused ? 'inset-2 md:inset-4 opacity-100 scale-100' : 'top-1/2 left-1/2 w-0 h-0 opacity-0 pointer-events-none'}`}>
      
      {/* Dynamic Header */}
      <div className="bg-[#121214] px-4 py-3 flex items-center justify-between border-b border-zinc-800 shrink-0">
        <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 pr-4 border-r border-zinc-800 mr-2">
               <FilmIcon className="w-4 h-4 text-amber-500" />
               <span className="text-[10px] font-black uppercase tracking-widest text-zinc-100 truncate max-w-[120px]">
                  {creation?.posterMetadata?.title || "Project Architect"}
               </span>
            </div>
            <nav className="flex space-x-1 bg-black/40 p-1 rounded-lg border border-zinc-800">
                <button onClick={() => setViewMode('pitch')} className={`flex items-center space-x-2 px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all ${viewMode === 'pitch' ? 'bg-amber-500 text-black' : 'text-zinc-500 hover:text-zinc-300'}`}>
                    <DocumentTextIcon className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Pitch Deck</span><span className="sm:hidden">Deck</span>
                </button>
                <button onClick={() => setViewMode('storyboard')} className={`flex items-center space-x-2 px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all ${viewMode === 'storyboard' ? 'bg-amber-500 text-black' : 'text-zinc-500 hover:text-zinc-300'}`}>
                    <Squares2X2Icon className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Visual Treatment</span><span className="sm:hidden">Storyboard</span>
                </button>
                <button onClick={() => setViewMode('poster')} className={`flex items-center space-x-2 px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all ${viewMode === 'poster' ? 'bg-amber-500 text-black' : 'text-zinc-500 hover:text-zinc-300'}`}>
                    <SparklesIcon className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Key Art</span><span className="sm:hidden">Poster</span>
                </button>
            </nav>
        </div>
        <div className="flex items-center space-x-3">
            {viewMode === 'pitch' && <button onClick={() => iframeRef.current?.contentWindow?.print()} className="p-2 text-zinc-500 hover:text-amber-500 transition-colors"><PrinterIcon className="w-5 h-5"/></button>}
            <button onClick={onReset} className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-bold px-4 py-2 rounded-md uppercase tracking-widest transition-colors">Close</button>
        </div>
      </div>

      <div className="relative w-full flex-1 bg-[#09090b] flex overflow-hidden">
        {isLoading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8 bg-[#09090b] z-50">
             <div className="w-full max-w-sm space-y-8 text-center animate-in fade-in duration-500">
                <div className="relative mx-auto">
                    <TicketIcon className="w-16 h-16 mx-auto text-amber-500 animate-pulse" />
                    <div className="absolute inset-0 bg-amber-500/20 blur-2xl rounded-full animate-pulse" />
                </div>
                <div className="space-y-2">
                    <h3 className="text-zinc-100 font-mono text-xs uppercase tracking-[0.3em]">Architecting Narrative DNA</h3>
                    <p className="text-zinc-500 text-[10px] uppercase tracking-widest">Building your cinematic production bible</p>
                </div>
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 space-y-4 text-left shadow-2xl">
                     <LoadingStep text="Analyzing aesthetic signals" active={loadingStep === 0} completed={loadingStep > 0} />
                     <LoadingStep text="Building 10-Act structural arc" active={loadingStep === 1} completed={loadingStep > 1} />
                     <LoadingStep text="Drafting visual treatment" active={loadingStep === 2} completed={loadingStep > 2} />
                     <LoadingStep text="Finalizing technical deck" active={loadingStep === 3} completed={loadingStep > 3} />
                 </div>
             </div>
          </div>
        ) : creation ? (
          <div className="w-full h-full flex flex-col overflow-hidden">
            {viewMode === 'pitch' && (
              <div className="flex-1 overflow-hidden relative animate-in fade-in duration-700">
                <iframe ref={iframeRef} srcDoc={creation.html} className="w-full h-full bg-[#09090b]" title="Pitch Deck" />
              </div>
            )}

            {viewMode === 'storyboard' && (
              <div className="flex-1 overflow-y-auto bg-[#09090b] animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="max-w-7xl mx-auto p-6 md:p-12">
                    <div className="flex flex-col md:flex-row items-start md:items-end justify-between mb-12 gap-6 border-b border-zinc-800 pb-8">
                        <div>
                            <span className="text-amber-500 text-[10px] font-black uppercase tracking-[0.4em] block mb-2">Visual Treatment Suite</span>
                            <h2 className="text-4xl md:text-6xl font-black uppercase tracking-tighter text-white leading-none">The Storyboard</h2>
                            <p className="text-zinc-500 text-xs font-bold uppercase tracking-[0.2em] mt-4 flex items-center gap-2">
                                <span className="w-8 h-px bg-zinc-800"></span> 10 Structural Acts Defined & Visualized
                            </p>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="hidden lg:block text-right">
                                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Visual Style Anchor</p>
                                <p className="text-[10px] italic text-zinc-400 max-w-[200px] truncate">{creation.posterMetadata.visualStyle}</p>
                            </div>
                            <button 
                                onClick={handleGenerateAllStoryboard}
                                className="group flex items-center gap-3 bg-white text-black hover:bg-amber-500 px-6 py-3 rounded-full text-[11px] font-black uppercase tracking-widest transition-all shadow-xl active:scale-95"
                            >
                                <FilmIcon className="w-4 h-4" />
                                Render Full Sequence
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-16">
                        {creation.storyboard?.map((frame, i) => (
                            <div key={i} className="group flex flex-col space-y-6">
                                <div className="relative aspect-[16/9] bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden shadow-2xl transition-all duration-500 group-hover:border-amber-500/40 group-hover:shadow-amber-500/5">
                                    {frame.imageUrl ? (
                                        <img src={frame.imageUrl} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt={`Act ${i+1}`} />
                                    ) : (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/50 backdrop-blur-sm">
                                            {renderingActs.has(i) ? (
                                                <div className="flex flex-col items-center space-y-4">
                                                    <ArrowPathIcon className="w-10 h-10 text-amber-500 animate-spin" />
                                                    <span className="text-[10px] font-black text-amber-500 uppercase tracking-widest animate-pulse">Developing Frame...</span>
                                                </div>
                                            ) : (
                                                <button 
                                                    onClick={() => handleGenerateStoryboard(i)}
                                                    className="flex flex-col items-center space-y-4 text-zinc-600 hover:text-white transition-all group/btn"
                                                >
                                                    <div className="p-4 rounded-full border border-zinc-800 bg-zinc-900 group-hover/btn:bg-zinc-800 group-hover/btn:border-amber-500/50 transition-all">
                                                        <PhotoIcon className="w-8 h-8" />
                                                    </div>
                                                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">Render Visual for Act {frame.act}</span>
                                                </button>
                                            )}
                                        </div>
                                    )}
                                    <div className="absolute top-4 left-4 flex items-center gap-2">
                                        <div className="bg-black/80 backdrop-blur-md border border-zinc-700 px-3 py-1 rounded text-[10px] font-black text-white uppercase tracking-widest">
                                            Act {frame.act}
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="space-y-3 px-1">
                                    <h4 className="text-xl font-bold text-zinc-100 tracking-tight uppercase group-hover:text-amber-500 transition-colors">{frame.title}</h4>
                                    <p className="text-zinc-400 text-sm leading-relaxed font-light font-mono italic">
                                        {frame.description}
                                    </p>
                                    <div className="pt-2 flex items-center gap-4 border-t border-zinc-800/50">
                                        <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest">Visual Prompt:</span>
                                        <span className="text-[9px] text-zinc-500 truncate italic">{frame.visualPrompt}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    
                    <div className="mt-20 pt-10 border-t border-zinc-800 text-center">
                         <p className="text-zinc-600 text-[10px] uppercase tracking-[0.5em] font-bold">End of Visual Treatment Sequence</p>
                    </div>
                </div>
              </div>
            )}

            {viewMode === 'poster' && (
              <div className="flex-1 flex flex-col items-center justify-center bg-black p-8 overflow-auto animate-in zoom-in-95 duration-700">
                  <div className="relative aspect-[2/3] w-full max-w-[500px] bg-zinc-900 shadow-[0_0_80px_rgba(0,0,0,0.8)] rounded-sm overflow-hidden group/poster border border-zinc-800">
                      {creation.posterImage ? (
                          <img src={creation.posterImage} className="w-full h-full object-cover transition-transform duration-[20s] linear group-hover/poster:scale-110" />
                      ) : (
                          <div className="w-full h-full flex items-center justify-center bg-zinc-950">
                              <ArrowPathIcon className="w-12 h-12 animate-spin text-zinc-800"/>
                          </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/30 pointer-events-none" />
                      <div className="absolute inset-0 flex flex-col justify-end p-10 text-center pointer-events-none transition-all duration-1000">
                          <h1 className="font-black italic text-white uppercase text-5xl md:text-6xl mb-3 tracking-tighter" style={{ fontFamily: 'Cinzel', textShadow: '0 4px 20px rgba(0,0,0,0.9)' }}>
                              {creation.posterMetadata?.title}
                          </h1>
                          <p className="text-amber-500 text-sm font-black tracking-[0.5em] uppercase mb-12 drop-shadow-lg">
                              {creation.posterMetadata?.tagline}
                          </p>
                          <div className="flex flex-wrap justify-center gap-4 text-[9px] font-bold text-zinc-400 uppercase tracking-widest">
                              <span>{creation.posterMetadata?.genre}</span>
                              <span className="w-1 h-1 bg-zinc-700 rounded-full my-auto"></span>
                              <span>{creation.posterMetadata?.rating}</span>
                          </div>
                          <div className="mt-8 text-[8px] text-zinc-500 font-mono leading-tight opacity-80 uppercase tracking-tight line-clamp-3">
                              {creation.posterMetadata?.billingBlock}
                          </div>
                      </div>
                  </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};
