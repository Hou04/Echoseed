
import React, { useState, useEffect } from 'react';
import { LabService } from '../services/collaboration/LabService';
import { Experiment, Annotation, WorldConfig } from '../types';
import { BookOpen, GitFork, GitCommit, FileText, Download, Plus, Search, User, Calendar, Quote, Hash } from 'lucide-react';
import { COLORS } from '../constants';

interface LabNotebookProps {
  labService: LabService;
  currentConfig: WorldConfig;
  currentTick: number;
  onLoadExperiment: (config: WorldConfig) => void;
  onClose: () => void;
}

const LabNotebook: React.FC<LabNotebookProps> = ({ labService, currentConfig, currentTick, onLoadExperiment, onClose }) => {
  const [activeTab, setActiveTab] = useState<'REPO' | 'LINEAGE' | 'NOTES' | 'PUBLISH'>('REPO');
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [selectedExpId, setSelectedExpId] = useState<string | null>(labService.getCurrentExperiment()?.id || null);
  
  // Inputs
  const [searchTerm, setSearchTerm] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newExpName, setNewExpName] = useState('');

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    setExperiments(labService.getAllExperiments());
    const current = labService.getCurrentExperiment();
    if (current) {
        setAnnotations(labService.getAnnotations(current.id));
        setSelectedExpId(current.id);
    }
  };

  const handleCreateExperiment = () => {
    if (!newExpName) return;
    const parentId = selectedExpId; // Current one becomes parent
    labService.forkExperiment(
        parentId || 'EXP-0000-GENESIS', // Fallback to root if null
        currentConfig,
        'User', // Hardcoded for demo
        'Manual Save'
    );
    // Or use createExperiment directly if it's a completely new root, but fork is safer for lineage.
    refreshData();
    setNewExpName('');
  };

  const handleAddNote = () => {
    if (!newNoteContent) return;
    labService.addAnnotation(currentTick, newNoteContent, 'User');
    setNewNoteContent('');
    refreshData();
  };

  const handleLoad = (exp: Experiment) => {
    labService.setCurrentExperiment(exp.id);
    onLoadExperiment(exp.config);
    refreshData();
  };

  const selectedExperiment = experiments.find(e => e.id === selectedExpId);

  return (
    <div className="absolute inset-0 bg-black/90 backdrop-blur-xl z-50 flex flex-col p-8 animate-in fade-in zoom-in-95 duration-200">
       
       {/* Header */}
       <div className="flex justify-between items-start mb-6 border-b border-white/10 pb-4">
           <div className="flex items-center gap-4">
               <div className="p-3 bg-[#B200FF]/20 rounded border border-[#B200FF] text-[#B200FF]">
                   <BookOpen size={24} />
               </div>
               <div>
                   <h2 className="text-2xl font-bold text-white tracking-[0.2em] flex items-center gap-2">
                       LABORATORY NOTEBOOK <span className="text-xs bg-[#B200FF] text-black px-2 py-0.5 rounded font-bold">v1.0</span>
                   </h2>
                   <p className="text-xs text-gray-500 mt-1">EXPERIMENT REPOSITORY & CITATION ENGINE</p>
               </div>
           </div>
           <button onClick={onClose} className="px-4 py-2 border border-white/20 rounded hover:bg-white/10 text-xs">CLOSE</button>
       </div>

       {/* Tabs */}
       <div className="flex gap-1 mb-6">
           {[
               { id: 'REPO', label: 'EXPERIMENTS', icon: Search },
               { id: 'LINEAGE', label: 'LINEAGE TREE', icon: GitFork },
               { id: 'NOTES', label: 'ANNOTATIONS', icon: FileText },
               { id: 'PUBLISH', label: 'PUBLISH / CITE', icon: Quote }
           ].map(tab => (
               <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-6 py-3 rounded-t border-t border-x flex items-center gap-2 text-xs font-bold tracking-widest transition-all ${
                      activeTab === tab.id 
                      ? 'bg-[#020304] border-white/20 text-[#00E6FF] translate-y-[1px] z-10' 
                      : 'bg-white/5 border-transparent text-gray-600 hover:text-gray-400'
                  }`}
               >
                   <tab.icon size={14} /> {tab.label}
               </button>
           ))}
       </div>

       {/* Content Area */}
       <div className="flex-1 bg-[#020304] border border-white/20 rounded-b rounded-tr p-6 overflow-hidden relative">
           
           {/* REPOSITORY TAB */}
           {activeTab === 'REPO' && (
               <div className="h-full flex flex-col gap-4">
                   <div className="flex gap-4 mb-4">
                       <div className="relative flex-1">
                           <Search className="absolute left-3 top-2.5 text-gray-600" size={16}/>
                           <input 
                              type="text" 
                              placeholder="Search experiments by ID, Author, or Tag..." 
                              value={searchTerm}
                              onChange={e => setSearchTerm(e.target.value)}
                              className="w-full bg-white/5 border border-white/10 rounded px-10 py-2 text-sm focus:border-[#00E6FF] outline-none"
                           />
                       </div>
                       <div className="flex gap-2">
                           <input 
                              type="text" 
                              placeholder="New Experiment Name" 
                              value={newExpName}
                              onChange={e => setNewExpName(e.target.value)}
                              className="bg-white/5 border border-white/10 rounded px-3 py-2 text-sm outline-none"
                           />
                           <button onClick={handleCreateExperiment} className="bg-[#00E6FF]/20 border border-[#00E6FF] text-[#00E6FF] px-4 rounded text-xs font-bold hover:bg-[#00E6FF]/30">SAVE CURRENT</button>
                       </div>
                   </div>

                   <div className="flex-1 overflow-y-auto space-y-2">
                       {experiments.filter(e => e.name.toLowerCase().includes(searchTerm.toLowerCase()) || e.id.includes(searchTerm)).map(exp => (
                           <div 
                              key={exp.id} 
                              onClick={() => setSelectedExpId(exp.id)}
                              className={`p-4 rounded border flex justify-between items-center cursor-pointer transition-all ${
                                  selectedExpId === exp.id 
                                  ? 'bg-[#00E6FF]/10 border-[#00E6FF]' 
                                  : 'bg-white/5 border-white/10 hover:border-white/30'
                              }`}
                           >
                               <div>
                                   <div className="flex items-center gap-3">
                                       <span className={`text-sm font-bold ${selectedExpId === exp.id ? 'text-[#00E6FF]' : 'text-white'}`}>{exp.name}</span>
                                       <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded text-gray-400 font-mono">{exp.id}</span>
                                       {exp.id === labService.getCurrentExperiment()?.id && <span className="text-[10px] bg-[#00FF88]/20 text-[#00FF88] px-2 py-0.5 rounded">ACTIVE</span>}
                                   </div>
                                   <div className="flex items-center gap-4 mt-2 text-[10px] text-gray-500">
                                       <span className="flex items-center gap-1"><User size={10}/> {exp.author}</span>
                                       <span className="flex items-center gap-1"><Calendar size={10}/> {new Date(exp.timestamp).toLocaleString()}</span>
                                       <span className="flex items-center gap-1"><Hash size={10}/> {exp.tags.join(', ')}</span>
                                   </div>
                               </div>
                               <div className="flex items-center gap-2">
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); handleLoad(exp); }}
                                        className="p-2 hover:bg-white/10 rounded text-gray-400 hover:text-white" title="Load Experiment"
                                    >
                                        <Download size={16}/>
                                    </button>
                               </div>
                           </div>
                       ))}
                   </div>
               </div>
           )}

           {/* LINEAGE TAB */}
           {activeTab === 'LINEAGE' && (
               <div className="h-full overflow-y-auto">
                   <div className="text-xs text-gray-500 mb-4 font-mono">
                       BRANCH HISTORY FOR: <span className="text-[#00E6FF]">{selectedExperiment?.name}</span>
                   </div>
                   <div className="space-y-1 ml-4 border-l border-dashed border-white/20 pl-4 relative">
                       {selectedExpId && labService.getLineage(selectedExpId).map((exp, i) => (
                           <div key={exp.id} className="relative group">
                               {/* Tree Node Dot */}
                               <div className="absolute -left-[21px] top-3 w-2.5 h-2.5 rounded-full bg-[#020304] border-2 border-[#00E6FF]"></div>
                               
                               <div className="bg-white/5 p-3 rounded border border-white/10 mb-2 flex justify-between items-center group-hover:border-[#00E6FF]/50 transition-colors">
                                   <div>
                                       <div className="text-sm font-bold text-white">{exp.name}</div>
                                       <div className="text-[10px] text-gray-500 font-mono">{exp.doi}</div>
                                   </div>
                                   <div className="text-[10px] text-gray-500">
                                       {new Date(exp.timestamp).toLocaleDateString()}
                                   </div>
                               </div>
                           </div>
                       ))}
                   </div>
               </div>
           )}

           {/* NOTES TAB */}
           {activeTab === 'NOTES' && (
               <div className="h-full flex flex-col gap-4">
                   <div className="flex gap-2">
                       <input 
                           type="text"
                           value={newNoteContent}
                           onChange={e => setNewNoteContent(e.target.value)}
                           placeholder={`Add observation for Tick ${currentTick}...`}
                           className="flex-1 bg-white/5 border border-white/10 rounded px-4 py-2 text-sm focus:border-[#00FF88] outline-none"
                           onKeyDown={e => e.key === 'Enter' && handleAddNote()}
                       />
                       <button onClick={handleAddNote} className="bg-[#00FF88]/20 border border-[#00FF88] text-[#00FF88] px-4 rounded text-xs font-bold hover:bg-[#00FF88]/30">ADD NOTE</button>
                   </div>
                   
                   <div className="flex-1 overflow-y-auto space-y-2">
                       {annotations.length === 0 ? (
                           <div className="text-center text-gray-600 mt-10 italic">No annotations recorded for this experiment.</div>
                       ) : (
                           annotations.map(note => (
                               <div key={note.id} className="p-3 bg-white/5 rounded border-l-2 border-[#00FF88] flex flex-col gap-1">
                                   <div className="flex justify-between items-center">
                                       <span className="text-[10px] font-bold text-[#00FF88] tracking-widest">TICK {note.tick}</span>
                                       <span className="text-[10px] text-gray-600">{new Date(note.timestamp).toLocaleTimeString()}</span>
                                   </div>
                                   <div className="text-sm text-gray-300">{note.content}</div>
                                   <div className="text-[10px] text-gray-500 mt-1 flex items-center gap-1"><User size={8}/> {note.author}</div>
                               </div>
                           ))
                       )}
                   </div>
               </div>
           )}

            {/* PUBLISH TAB */}
            {activeTab === 'PUBLISH' && selectedExperiment && (
                <div className="h-full flex flex-col gap-6 p-4">
                    <div className="glass-panel p-6 border-l-4 border-[#00E6FF]">
                        <h3 className="text-sm font-bold text-[#00E6FF] mb-2 flex items-center gap-2">
                            <Quote size={16}/> APA FORMAT
                        </h3>
                        <div className="font-mono text-xs text-gray-300 bg-black/50 p-4 rounded select-all">
                            {labService.generateCitation(selectedExperiment.id)?.apa}
                        </div>
                    </div>

                    <div className="glass-panel p-6 border-l-4 border-[#B200FF]">
                        <h3 className="text-sm font-bold text-[#B200FF] mb-2 flex items-center gap-2">
                            <Quote size={16}/> BIBTEX FORMAT
                        </h3>
                        <pre className="font-mono text-xs text-gray-300 bg-black/50 p-4 rounded whitespace-pre-wrap select-all">
                            {labService.generateCitation(selectedExperiment.id)?.bibtex}
                        </pre>
                    </div>
                </div>
            )}
       </div>
    </div>
  );
};

export default LabNotebook;
