/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useCallback, useState, useEffect } from 'react';
import { ArrowUpTrayIcon, SparklesIcon, FilmIcon, BeakerIcon, AdjustmentsHorizontalIcon, FireIcon, SwatchIcon } from '@heroicons/react/24/outline';

interface InputAreaProps {
  onGenerate: (prompt: string, file?: File, genres?: string[], enhanceNuance?: boolean) => void;
  isGenerating: boolean;
  disabled?: boolean;
}

const NARRATIVE_DATA = {
  genres: {
    "Action": ["Superhero", "Martial Arts", "Spy / Espionage", "War Action", "Disaster", "Heist", "Survival Action"],
    "Comedy": ["Romantic Comedy", "Dark Comedy", "Satire", "Slapstick", "Parody", "Workplace Comedy", "Coming-of-Age Comedy"],
    "Drama": ["Crime Drama", "Legal Drama", "Family Drama", "Historical Drama", "Melodrama", "Social Drama", "Sports Drama"],
    "Horror": ["Psychological Horror", "Supernatural Horror", "Slasher", "Creature Feature", "Found Footage", "Folk Horror", "Body Horror"],
    "Romance": ["Romantic Drama", "Romantic Fantasy", "Teen Romance", "Period Romance", "Tragic Romance"],
    "Sci-Fi": ["Cyberpunk", "Space Opera", "Time Travel", "Dystopian", "Alien Invasion", "Tech Sci-Fi", "Bio-Sci-Fi"],
    "Thriller": ["Psychological Thriller", "Crime Thriller", "Tech Thriller", "Political Thriller", "Mystery Thriller", "Survival Thriller"],
    "Fantasy": ["High Fantasy", "Urban Fantasy", "Dark Fantasy", "Mythic Fantasy", "Sword & Sorcery"],
    "Mystery": ["Detective Mystery", "Whodunit", "Noir", "Neo-Noir", "Supernatural Mystery"],
    "Crime": ["Gangster", "Heist", "Police Procedural", "Courtroom Crime"],
    "Adventure": ["Epic Adventure", "Treasure Hunt", "Expedition", "Swashbuckler"],
    "Animation": ["2D Animation", "3D Animation", "Stop-Motion", "Anime"],
    "Documentary": ["Biographical", "Investigative", "Nature", "Historical", "True Crime"]
  },
  hybridGenres: [
    "Action-Comedy", "Sci-Fi Horror", "Fantasy Adventure", "Horror Comedy", "Romantic Thriller", "Tech Noir", "Post-Apocalyptic", "Supernatural Thriller", "Sci-Fi Mystery", "Dark Fantasy Horror", "Crime Drama Thriller", "Sci-Fi Romance", "Dystopian Thriller"
  ],
  toneModifiers: [
    "Gritty", "Lighthearted", "Dark", "Whimsical", "Epic", "Minimalist", "Atmospheric", "High-Concept", "Realistic", "Stylized"
  ]
};

const CyclingText = () => {
    const words = ["a moody noir photo", "a concept art sketch", "a vintage postcard", "a cinematic frame", "a mysterious doodle", "an architectural plan"];
    const [index, setIndex] = useState(0);
    const [fade, setFade] = useState(true);

    useEffect(() => {
        const interval = setInterval(() => {
            setFade(false); 
            setTimeout(() => {
                setIndex(prev => (prev + 1) % words.length);
                setFade(true); 
            }, 500); 
        }, 3000); 
        return () => clearInterval(interval);
    }, [words.length]);

    return (
        <span className={`inline-block whitespace-nowrap transition-all duration-500 transform ${fade ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'} text-white font-medium pb-1 border-b-2 border-amber-500/50`}>
            {words[index]}
        </span>
    );
};

export const InputArea: React.FC<InputAreaProps> = ({ onGenerate, isGenerating, disabled = false }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedMain, setSelectedMain] = useState<string | null>(null);
  const [selectedSub, setSelectedSub] = useState<string[]>([]);
  const [selectedHybrids, setSelectedHybrids] = useState<string[]>([]);
  const [selectedTones, setSelectedTones] = useState<string[]>([]);
  const [enhanceNuance, setEnhanceNuance] = useState(true);

  const toggleItem = (item: string, list: string[], setter: (v: string[]) => void) => {
    setter(list.includes(item) ? list.filter(i => i !== item) : [...list, item]);
  };

  const handleFile = (file: File) => {
    const combined = [
      ...(selectedMain ? [selectedMain] : []),
      ...selectedSub,
      ...selectedHybrids,
      ...selectedTones
    ];
    onGenerate("", file, combined, enhanceNuance);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
  };

  const handleDrop = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault(); e.stopPropagation(); setIsDragging(false);
    if (disabled || isGenerating) return;
    if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  }, [disabled, isGenerating, selectedMain, selectedSub, selectedHybrids, selectedTones, enhanceNuance]);

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 px-4">
      {/* Narrative Matrix UI */}
      <div className="w-full bg-zinc-900/60 backdrop-blur-2xl rounded-2xl border border-zinc-800 p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-500">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 border-b border-zinc-800 pb-4">
              <div className="flex items-center space-x-3">
                  <div className="p-2 bg-amber-500/10 rounded-xl border border-amber-500/20 shadow-inner">
                      <AdjustmentsHorizontalIcon className="w-5 h-5 text-amber-500" />
                  </div>
                  <div>
                    <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-zinc-100">Film Architecture Matrix</h4>
                    <p className="text-[9px] font-medium text-zinc-500 uppercase tracking-widest mt-0.5">Define your project's aesthetic DNA</p>
                  </div>
              </div>
              
              <button 
                  onClick={() => setEnhanceNuance(!enhanceNuance)}
                  className={`group flex items-center space-x-3 px-4 py-2 rounded-lg border transition-all ${enhanceNuance ? 'bg-amber-500/5 border-amber-500/30 text-amber-500' : 'bg-zinc-800/50 border-zinc-700 text-zinc-500'}`}
              >
                  <BeakerIcon className={`w-4 h-4 ${enhanceNuance ? 'animate-pulse' : ''}`} />
                  <span className="text-[10px] font-bold uppercase tracking-widest">{enhanceNuance ? 'Genre Nuance On' : 'Standard Stylization'}</span>
              </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Column 1: Core Genre & Sub-Genres */}
            <div className="lg:col-span-5 space-y-6">
                <div>
                    <label className="block text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] mb-3 flex items-center gap-2">
                        <FilmIcon className="w-3 h-3" /> Core Genre
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                        {Object.keys(NARRATIVE_DATA.genres).map(g => (
                            <button key={g} onClick={() => { setSelectedMain(g === selectedMain ? null : g); setSelectedSub([]); }}
                                className={`px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider border transition-all ${selectedMain === g ? 'bg-white text-black border-white' : 'bg-zinc-800/30 text-zinc-400 border-zinc-800 hover:border-zinc-600'}`}>
                                {g}
                            </button>
                        ))}
                    </div>
                </div>

                {selectedMain && (
                    <div className="animate-in slide-in-from-left-2 duration-300">
                        <label className="block text-[9px] font-black text-amber-500 uppercase tracking-[0.2em] mb-3">Sub-Genres: {selectedMain}</label>
                        <div className="flex flex-wrap gap-1.5">
                            {NARRATIVE_DATA.genres[selectedMain as keyof typeof NARRATIVE_DATA.genres].map(s => (
                                <button key={s} onClick={() => toggleItem(s, selectedSub, setSelectedSub)}
                                    className={`px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider border transition-all ${selectedSub.includes(s) ? 'bg-amber-500/20 text-amber-400 border-amber-500/40' : 'bg-zinc-800/10 text-zinc-500 border-zinc-800 hover:text-zinc-300'}`}>
                                    {s}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Column 2: Hybrids */}
            <div className="lg:col-span-4 border-l-0 lg:border-l border-zinc-800 lg:pl-8">
                <label className="block text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] mb-3 flex items-center gap-2">
                    <FireIcon className="w-3 h-3" /> Hybrid Structure
                </label>
                <div className="flex flex-wrap gap-1.5">
                    {NARRATIVE_DATA.hybridGenres.map(h => (
                        <button key={h} onClick={() => toggleItem(h, selectedHybrids, setSelectedHybrids)}
                            className={`px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider border transition-all ${selectedHybrids.includes(h) ? 'bg-amber-500/20 text-amber-400 border-amber-500/40' : 'bg-zinc-800/10 text-zinc-500 border-zinc-800 hover:text-zinc-300'}`}>
                            {h}
                        </button>
                    ))}
                </div>
            </div>

            {/* Column 3: Tone Modifiers */}
            <div className="lg:col-span-3 border-l-0 lg:border-l border-zinc-800 lg:pl-8">
                <label className="block text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] mb-3 flex items-center gap-2">
                    <SwatchIcon className="w-3 h-3" /> Tone / Stylization
                </label>
                <div className="flex flex-wrap gap-1.5">
                    {NARRATIVE_DATA.toneModifiers.map(t => (
                        <button key={t} onClick={() => toggleItem(t, selectedTones, setSelectedTones)}
                            className={`px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider border transition-all ${selectedTones.includes(t) ? 'bg-zinc-200 text-black border-zinc-200' : 'bg-zinc-800/10 text-zinc-500 border-zinc-800 hover:text-zinc-300'}`}>
                            {t}
                        </button>
                    ))}
                </div>
            </div>
          </div>
      </div>

      <div className={`relative group transition-all duration-300 ${isDragging ? 'scale-[1.01]' : ''}`}>
        <label
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`relative flex flex-col items-center justify-center h-64 md:h-[20rem] bg-zinc-900/30 backdrop-blur-sm rounded-xl border border-dashed cursor-pointer transition-all duration-300 ${isDragging ? 'border-amber-500 bg-amber-900/10 shadow-[inset_0_0_20px_rgba(245,158,11,0.2)]' : 'border-zinc-700 hover:border-zinc-500'}`}
        >
            <div className="relative z-10 flex flex-col items-center text-center p-8 w-full space-y-8">
                <div className={`relative w-20 h-20 rounded-2xl bg-zinc-800 border border-zinc-700 shadow-xl flex items-center justify-center transition-all ${isGenerating ? 'animate-pulse' : 'group-hover:-translate-y-1'}`}>
                    {isGenerating ? <FilmIcon className="w-10 h-10 text-amber-400" /> : <ArrowUpTrayIcon className={`w-10 h-10 text-zinc-300 ${isDragging ? 'text-amber-400' : ''}`} />}
                </div>

                <div className="space-y-4">
                    <h3 className="flex flex-col md:flex-row items-center justify-center text-3xl md:text-5xl text-zinc-100 font-bold tracking-tighter gap-3">
                        <span>Architect</span> <CyclingText /> <span>into a script</span>
                    </h3>
                    <div className="flex flex-wrap justify-center gap-2">
                        {selectedMain && <span className="bg-white text-black text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-widest">{selectedMain}</span>}
                        {selectedSub.map(s => <span key={s} className="bg-amber-500 text-black text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-widest">{s}</span>)}
                        {(selectedHybrids.length + selectedTones.length) > 0 && <span className="bg-zinc-700 text-zinc-300 text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-widest">+{selectedHybrids.length + selectedTones.length} MODIFIERS</span>}
                        {!selectedMain && <span className="text-zinc-500 text-xs font-light tracking-widest uppercase">Select narrative lens above</span>}
                    </div>
                </div>
            </div>
            <input type="file" accept="image/*,application/pdf" className="hidden" onChange={handleFileChange} disabled={isGenerating || disabled} />
        </label>
      </div>
    </div>
  );
};
