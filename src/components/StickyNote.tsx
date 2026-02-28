import React, { useRef, useEffect, useState } from 'react';
import { X, Minus, GripHorizontal, StickyNote as StickyNoteIcon, Palette } from 'lucide-react';
import type { Note } from '../utils/storage';
import { motion, useDragControls } from 'framer-motion';

interface StickyNoteProps {
  note: Note;
  onUpdate: (id: string, updates: Partial<Note>) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
  onToggleMinimize: (id: string, isMinimized: boolean) => void;
  colors: string[];
}

const StickyNote: React.FC<StickyNoteProps> = ({ note, onUpdate, onDelete, onMove, onToggleMinimize, colors }) => {
  const dragControls = useDragControls();
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const isDraggingRef = useRef(false);
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);
  
  // Resizing State
  const [size, setSize] = useState({ width: note.width || 256, height: note.height || 256 });
  const isResizingRef = useRef(false);

  // Focus textarea when expanded if empty
  useEffect(() => {
    if (!note.isMinimized && !note.content && noteRef.current) {
      noteRef.current.focus();
    }
  }, [note.isMinimized]);

  // Update local size if prop changes (e.g. from storage sync)
  useEffect(() => {
    // Only update if NOT resizing to prevent fighting/jitter
    if (!isResizingRef.current && note.width && note.height) {
        // Also check if current size is significantly different to avoid unnecessary renders
        if (Math.abs(size.width - note.width) > 1 || Math.abs(size.height - note.height) > 1) {
             setSize({ width: note.width, height: note.height });
        }
    }
  }, [note.width, note.height]);

  // Handle Resize
  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    isResizingRef.current = true;
    
    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = size.width;
    const startHeight = size.height;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isResizingRef.current) return;
      const newWidth = Math.max(200, startWidth + (moveEvent.clientX - startX));
      const newHeight = Math.max(200, startHeight + (moveEvent.clientY - startY));
      setSize({ width: newWidth, height: newHeight }); // Local state update for smooth resizing
    };

    const handleMouseUp = (upEvent: MouseEvent) => {
      isResizingRef.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      
      // Calculate final size based on the drag
      const finalWidth = Math.max(200, startWidth + (upEvent.clientX - startX));
      const finalHeight = Math.max(200, startHeight + (upEvent.clientY - startY));
      
      // Update parent state
      onUpdate(note.id, { width: finalWidth, height: finalHeight });
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };
  
  if (note.isMinimized) {
    return (
      <motion.div 
        drag
        dragMomentum={false}
        dragElastic={0}
        onDragStart={() => { isDraggingRef.current = true; }}
        onDragEnd={(_, info) => {
          onMove(note.id, note.x + info.offset.x, note.y + info.offset.y);
          setTimeout(() => { isDraggingRef.current = false; }, 100);
        }}
        initial={{ x: note.x, y: note.y }}
        className="absolute z-[999999] cursor-move group"
        style={{ top: 0, left: 0 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <div className="relative group">
          <div 
            className="w-9 h-9 rounded-lg shadow-lg shadow-black/50 flex items-center justify-center backdrop-blur-md relative overflow-hidden transition-all hover:shadow-xl"
            // Use CSS var for dynamic color to allow dark mode override
            style={{ 
                backgroundColor: note.color,
                // In dark mode, we might want to override this in CSS or just rely on class logic if we could.
                // But inline style wins. 
                // Let's use logic here for the Minimized state specifically?
                // Actually, minimized note is an ICON. It should probably keep its color or be dark?
                // User said "note default is still yellow, ideally it should be dark as well".
                // So let's apply the Dark Card logic here too if possible, OR just keep it colored as an icon.
                // Let's keep it colored for identification in minimized state, but maybe border it?
                // The prompt specificially mentioned "Dark Card + Accent" for the note *content*. 
                // For the icon, a colored square is better for "Click to expand green note".
            }}
            onClick={(e) => {
              if (isDraggingRef.current) {
                e.stopPropagation();
                return;
              }
              onToggleMinimize(note.id, false);
            }}
            title="Expand Note"
          >
            <div className="absolute top-0 right-0 w-2.5 h-2.5 bg-black/10 rounded-bl-md"></div>
            <StickyNoteIcon size={18} className="text-gray-800/70" />
          </div>

          <button 
             onClick={(e) => {
               e.stopPropagation();
               onDelete(note.id);
             }}
             className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm scale-75 hover:scale-100 flex items-center justify-center w-4 h-4 z-50 border"
             title="Delete Note"
          >
            <X size={10} />
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      drag
      dragListener={false} // Only drag from header
      dragControls={dragControls}
      dragMomentum={false}
      dragElastic={0}
      onDragEnd={(_, info) => {
        onMove(note.id, note.x + info.offset.x, note.y + info.offset.y);
      }}
      initial={{ x: note.x, y: note.y }}
      // Use CSS variable for the note color
      style={{ 
          top: 0, 
          left: 0, 
          backgroundColor: note.color, // Always use note color (Light & Dark mode)
          width: size.width,
          height: size.height
      } as React.CSSProperties}
      // Removed dark:bg-gray-800 to keep note color in dark mode
      className="absolute z-[999999] flex flex-col rounded-xl shadow-2xl backdrop-blur-md overflow-hidden border border-white/40"
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
    >
      {/* Header */}
      <div 
        className="h-9 flex items-center justify-between px-3 cursor-move border-b border-black/20 bg-black/5"
        onPointerDown={(e) => dragControls.start(e)}
      >
        <div className="flex items-center gap-2 opacity-60">
           <GripHorizontal size={16} className="text-gray-800" />
        </div>
        
        <div className="flex items-center gap-1.5 relative">
          {/* Color Picker Toggle */}
          <div className="relative palette-container">
            <button 
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setIsColorPickerOpen(!isColorPickerOpen)}
                className="p-1 hover:bg-black/10 rounded-full text-slate-700 transition-colors"
                title="Change Color"
            >
                <Palette size={14} />
            </button>
            {isColorPickerOpen && (
                <div className="absolute top-full right-0 mt-2 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-2 flex gap-1 z-50 animate-in fade-in zoom-in duration-200">
                    {colors.slice(0, 5).map((c, i) => (
                        <button
                            key={i}
                            className="w-5 h-5 rounded-full ring-1 ring-black/5 hover:scale-110 transition-transform"
                            style={{ backgroundColor: c }}
                            onClick={(e) => {
                                e.stopPropagation();
                                onUpdate(note.id, { color: c });
                                // User requested to revert to original behavior:
                                // "we can revert back to the original working state where the user has to click the color pallete icon or the actual color inorder for the color menu to go away"
                                // This implies we actually WANT the palette to stay open after selection? 
                                // "inorder for the color menu to go away" -> User clicks palette icon to close it.
                                // Or maybe they want it to toggle?
                                // "click [..] the actual color inorder for the color menu to go away" -> So clicking color SHOULD close it.
                                setIsColorPickerOpen(false);
                            }}
                        />
                    ))}
                </div>
            )}
          </div>

          <button 
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onToggleMinimize(note.id, true)} 
            className="p-1 hover:bg-black/10 rounded-full text-slate-700 transition-colors"
            title="Minimize"
          >
            <Minus size={14} />
          </button>
          <button 
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onDelete(note.id)} 
            className="p-1 hover:bg-red-500/20 hover:text-red-900 rounded-full text-slate-700 transition-colors"
            title="Delete"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Content */}
      <textarea 
        ref={noteRef}
        className="flex-1 w-full bg-transparent resize-none p-4 outline-none text-slate-900 placeholder-slate-700/50 text-sm font-medium leading-relaxed font-sans"
        placeholder="Write a note..."
        value={note.content}
        onChange={(e) => onUpdate(note.id, { content: e.target.value })}
        spellCheck={false}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()} 
      />

      {/* Resize Handle */}
      <div 
        className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize flex items-center justify-center opacity-0 group-hover:opacity-100 hover:opacity-100 transition-opacity"
        onMouseDown={handleResizeStart}
      >
        <div className="w-2 h-2 border-r-2 border-b-2 border-slate-400/50 dark:border-gray-500/50" />
      </div>

    </motion.div>
  );
};

export default StickyNote;
