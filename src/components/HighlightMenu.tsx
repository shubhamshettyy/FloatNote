import React from 'react';
import { StickyNote } from 'lucide-react';

interface HighlightMenuProps {
  position: { x: number; y: number } | null;
  onHighlight: (color: string) => void;
  onAddNote: () => void;
  colors: string[]; // Receive custom colors
}

const HighlightMenu: React.FC<HighlightMenuProps> = ({ position, onHighlight, onAddNote, colors }) => {
  if (!position) return null;

  return (
    <div 
      className="absolute z-[9999999] flex items-center gap-2 bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl shadow-xl border border-white/40 dark:border-gray-700/50 rounded-full px-3 py-1.5 animate-in fade-in zoom-in duration-200 origin-center ring-1 ring-black/5 dark:ring-white/5"
      style={{ top: position.y - 50, left: position.x, transform: 'translateX(-50%)' }}
    >
      <div className="flex items-center gap-2 border-r border-gray-200 dark:border-gray-700 pr-3 mr-1">
        {colors && colors.slice(0, 5).map((color, index) => (
          <button
            key={index}
            onClick={() => onHighlight(color)}
            className="w-5 h-5 rounded-full hover:scale-110 transition-transform ring-1 ring-black/5 dark:ring-white/10 hover:ring-black/10 dark:hover:ring-white/20 shadow-sm"
            style={{ backgroundColor: color }}
            title="Highlight Selection"
          />
        ))}
      </div>
      <button 
        onClick={onAddNote}
        className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 px-3 py-1.5 rounded-full transition-colors"
        title="Create Note from Selection"
      >
        <StickyNote size={12} />
        <span>Note</span>
      </button>
    </div>
  );
};

export default HighlightMenu;
