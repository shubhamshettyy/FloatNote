import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { X, ChevronRight, StickyNote, Highlighter, Plus } from 'lucide-react';
import type { Note } from '../utils/storage';
import type { SerializedHighlight } from '../utils/dom';

interface SidebarProps {
  isOpen: boolean;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onClose: () => void;
  notes: Note[];
  highlights: SerializedHighlight[];
  onDeleteNote: (id: string) => void;
  onDeleteHighlight: (id: string) => void;
  onAddNote: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  isCollapsed,
  onToggleCollapse,
  onClose,
  notes,
  highlights,
  onDeleteNote,
  onDeleteHighlight,
  onAddNote
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'notes' | 'highlights'>('all');
  const isDraggingRef = useRef(false);
  const [pillY, setPillY] = useState(0);

  if (!isOpen) return null;

  // Collapsed State: Less Intrusive Floating Pill
  if (isCollapsed) {
    return (
      <motion.div 
        drag="y"
        dragMomentum={false}
        dragElastic={0.1}
        dragConstraints={{ top: -window.innerHeight / 2 + 50, bottom: window.innerHeight / 2 - 50 }}
        initial={{ y: pillY }}
        style={{ top: '50%', right: 0, position: 'fixed', transform: 'translateY(-50%)' }}
        className="z-[99999999] relative group" // Added 'relative' and 'group' here
        onDragStart={() => { isDraggingRef.current = true; }}
        onDragEnd={(_, info) => { 
            setPillY(prev => prev + info.offset.y);
            setTimeout(() => { isDraggingRef.current = false; }, 100); 
        }}
      >
        <button
          onClick={(e) => {
            if (isDraggingRef.current) {
                e.stopPropagation();
                return;
            }
            onToggleCollapse();
          }}
          // The button handles the click, but dragging happens on the parent motion.div
          className="bg-white/95 dark:bg-gray-800/90 backdrop-blur-md shadow-lg border border-gray-300 dark:border-gray-700 border-r-0 rounded-l-full p-2 pl-3 hover:bg-white dark:hover:bg-gray-800 hover:w-12 w-10 transition-all flex items-center gap-2 overflow-hidden cursor-move"
          title="Expand Sidebar"
        >
          <StickyNote size={20} className="text-gray-600 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white shrink-0" />
        </button>
        {/* Close Button on Pill (Top-Left) */}
        <div 
             role="button"
             tabIndex={0}
             onClick={(e) => {
                 e.stopPropagation();
                 onClose();
             }}
             className="absolute -top-2 -left-2 w-5 h-5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-400 hover:text-red-500 hover:scale-110 shadow-sm"
             title="Close Sidebar"
          >
              <X size={12} strokeWidth={2.5} />
        </div>
      </motion.div>
    );
  }

  // Expanded State: Modern Floating Panel
  return (
    <div className="fixed top-4 right-4 bottom-4 w-80 bg-white/95 dark:bg-gray-900/95 backdrop-blur-2xl border border-gray-200 dark:border-gray-700/50 shadow-2xl rounded-2xl z-[99999999] flex flex-col transition-all duration-300 animate-in slide-in-from-right overflow-hidden ring-1 ring-black/5 dark:ring-white/10 text-gray-900 dark:text-gray-100 font-sans">
      
      {/* Header */}
      <div className="h-16 flex items-center justify-between px-5 bg-gradient-to-b from-white to-gray-50/50 dark:from-gray-900 dark:to-gray-800/50 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <div className="font-bold text-lg text-gray-900 dark:text-gray-100">
            Overview
          </div>
          <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full ring-1 ring-gray-200/50 dark:ring-gray-700/50">
            {notes.length + highlights.length}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onToggleCollapse}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            title="Minimize"
          >
            <ChevronRight size={18} />
          </button>
          <button
            onClick={onClose}
            className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 rounded-lg text-gray-400 dark:text-gray-500 transition-colors"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Tabs / Filter */}
      <div className="p-3 pb-0">
        <div className="flex p-1 gap-1 bg-gray-100/80 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700/50">
            {(['all', 'notes', 'highlights'] as const).map(tab => (
                <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all capitalize ${
                        activeTab === tab 
                        ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm ring-1 ring-black/5 dark:ring-white/5' 
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                >
                    {tab}
                </button>
            ))}
        </div>
      </div>

      {/* Content List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
        {notes.length === 0 && highlights.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 dark:text-gray-500 text-center space-y-3 opacity-60">
                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-full">
                    <StickyNote size={32} className="text-gray-300 dark:text-gray-600" />
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-200">It's quiet here</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Add notes or highlight text to start</p>
                </div>
            </div>
        )}

        {/* Notes Section */}
        {(activeTab === 'all' || activeTab === 'notes') && notes.length > 0 && (
            <div className="space-y-2">
                {activeTab === 'all' && (
                    <div className="flex items-center gap-2 px-2 py-1">
                        <StickyNote size={12} className="text-gray-400 dark:text-gray-500" />
                        <h3 className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Notes</h3>
                    </div>
                )}
                {notes.map(note => (
                    <div 
                        key={note.id} 
                        className="group bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-3 shadow-sm hover:shadow-md hover:border-gray-200 dark:hover:border-gray-600 transition-all cursor-pointer relative"
                        onClick={() => window.scrollTo({ top: note.y - 100, behavior: 'smooth' })}
                    >
                        <div className="flex justify-between items-start gap-3">
                             <div className="min-w-0 flex-1">
                                <p className="text-xs text-gray-700 dark:text-gray-300 line-clamp-2 font-medium leading-relaxed">
                                    {note.content || <span className="italic text-gray-400 dark:text-gray-600">Empty note...</span>}
                                </p>
                             </div>
                             <div 
                                className="w-2 h-2 rounded-full flex-shrink-0 mt-1.5 ring-1 ring-black/5 dark:ring-white/10" 
                                style={{ backgroundColor: note.color }}
                             />
                        </div>
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onDeleteNote(note.id);
                            }}
                            className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all z-10 hover:bg-red-600 hover:scale-110"
                            title="Delete Note"
                        >
                            <X size={10} strokeWidth={3} />
                        </button>
                    </div>
                ))}
            </div>
        )}

        {/* Highlights Section */}
        {(activeTab === 'all' || activeTab === 'highlights') && highlights.length > 0 && (
            <div className="space-y-2">
                 {activeTab === 'all' && (
                    <div className="flex items-center gap-2 px-2 py-1 mt-4">
                        <Highlighter size={12} className="text-gray-400 dark:text-gray-500" />
                        <h3 className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Highlights</h3>
                    </div>
                 )}
                 {highlights.map(highlight => (
                    <div 
                        key={highlight.id}
                        className="group bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-3 shadow-sm hover:shadow-md hover:border-gray-200 dark:hover:border-gray-600 transition-all cursor-pointer relative"
                        onClick={() => {
                            const el = document.querySelector(`span[data-highlight-id="${highlight.id}"]`);
                            el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }}
                    >
                         <div className="flex gap-3">
                            <div 
                                className="w-1 self-stretch rounded-full opacity-50" 
                                style={{ backgroundColor: highlight.color }} 
                            />
                            <div className="flex-1 min-w-0">
                                <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-3 leading-relaxed font-serif italic">
                                    "{highlight.text}"
                                </p>
                            </div>
                         </div>
                         <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onDeleteHighlight(highlight.id);
                            }}
                            className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all z-10 hover:bg-red-600 hover:scale-110"
                            title="Delete Highlight"
                        >
                            <X size={10} strokeWidth={3} />
                        </button>
                    </div>
                 ))}
            </div>
        )}
      </div>

      {/* Footer / Add Action */}
      <div className="p-3 border-t border-gray-50 dark:border-gray-800 bg-gray-50/30 dark:bg-gray-800/30">
        <button
          onClick={onAddNote}
          className="w-full flex items-center justify-center gap-2 bg-gray-900 dark:bg-white hover:bg-black dark:hover:bg-gray-100 text-white dark:text-gray-900 py-2 rounded-xl text-xs font-semibold shadow-lg shadow-gray-200 dark:shadow-gray-900/50 transition-all hover:scale-[1.02] active:scale-95"
        >
          <Plus size={14} />
          <span>New Note</span>
        </button>
      </div>

    </div>
  );
};

export default Sidebar;
