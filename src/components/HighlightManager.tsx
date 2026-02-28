import React, { useEffect, useState } from 'react';
import HighlightMenu from './HighlightMenu';
import { serializeSelection, highlightRange } from '../utils/dom';
import { X } from 'lucide-react';
import type { SerializedHighlight } from '../utils/dom';

interface HighlightManagerProps {
  isSelectionEnabled: boolean;
  isHoverEnabled: boolean;
  onAddHighlight: (highlight: SerializedHighlight) => void;
  onAddNote: () => void;
  onDeleteHighlight: (id: string) => void;
  colors: string[];
}

const HighlightManager: React.FC<HighlightManagerProps> = ({ isSelectionEnabled, isHoverEnabled, onAddHighlight, onAddNote, onDeleteHighlight, colors }) => {
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number } | null>(null);
  const [currentSelection, setCurrentSelection] = useState<Selection | null>(null);
  const [hoveredHighlightId, setHoveredHighlightId] = useState<string | null>(null);
  const [hoverPosition, setHoverPosition] = useState<{ x: number; y: number } | null>(null);

  // Note: Initial load loop removed, handled by App.tsx

  // Handle Hover for Deletion
  useEffect(() => {
    if (!isHoverEnabled) {
      setHoveredHighlightId(null);
      return;
    }

    const handleMouseOver = (e: MouseEvent) => {
      if (!isHoverEnabled) return;
      
      const target = e.target as HTMLElement;
      const highlightSpan = target.closest('.minimal-notes-highlight') as HTMLElement;

      if (highlightSpan) {
        const id = highlightSpan.dataset.highlightId;
        if (id) {
          setHoveredHighlightId(id);
          const rect = highlightSpan.getBoundingClientRect();
          setHoverPosition({
            x: rect.right + window.scrollX - 5, 
            y: rect.top + window.scrollY - 10
          });
          return;
        }
      }
    };

    document.addEventListener('mouseover', handleMouseOver);
    return () => document.removeEventListener('mouseover', handleMouseOver);
  }, [isHoverEnabled]);

  // Handle Selection
  useEffect(() => {
    if (!isSelectionEnabled) {
      setMenuPosition(null);
      setCurrentSelection(null);
      return;
    }

    const handleMouseUp = () => {
      setTimeout(() => {
        const selection = window.getSelection();
        if (selection && !selection.isCollapsed && selection.toString().trim().length > 0) {
          if (!isSelectionEnabled) return; // Double check inside callback

          const range = selection.getRangeAt(0);
          const rects = range.getClientRects();
          if (rects.length === 0) return;
          const rect = range.getBoundingClientRect();

          if (rect.width === 0 || rect.height === 0) {
            setMenuPosition(null);
            setCurrentSelection(null);
            return;
          }

          const x = rect.left + (rect.width / 2) + window.scrollX;
          const y = rect.top + window.scrollY - 10;

          setMenuPosition({ x, y });
          setCurrentSelection(selection);
        } else {
          setMenuPosition(null);
          setCurrentSelection(null);
        }
      }, 10);
    };

    const handleScroll = () => {
        if (currentSelection) {
            setMenuPosition(null);
            setCurrentSelection(null);
        }
    };

    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    
    return () => {
        document.removeEventListener('mouseup', handleMouseUp);
        document.removeEventListener('scroll', handleScroll);
    };
  }, [isSelectionEnabled, currentSelection]);

  const handleHighlight = async (color: string) => {
    if (currentSelection) {
      const serialized = serializeSelection(currentSelection, color);
      if (serialized) {
        const range = currentSelection.getRangeAt(0);
        highlightRange(range, color, serialized.id);
        
        // Pass to App
        onAddHighlight(serialized);
        
        window.getSelection()?.removeAllRanges();
        setMenuPosition(null);
        setCurrentSelection(null);
      }
    }
  };

  const handleAddNoteHandler = () => {
    onAddNote();
    setMenuPosition(null);
    window.getSelection()?.removeAllRanges();
  };
  
  const handleDelete = () => {
    if (hoveredHighlightId) {
      // Clean DOM locally for immediate feedback?
      const spans = document.querySelectorAll(`span[data-highlight-id="${hoveredHighlightId}"]`);
      spans.forEach(span => {
        const parent = span.parentNode;
        if (parent) {
          const text = span.textContent || '';
          const textNode = document.createTextNode(text);
          parent.replaceChild(textNode, span);
          parent.normalize();
        }
      });
      
      onDeleteHighlight(hoveredHighlightId);
      setHoveredHighlightId(null);
    }
  };

  // Hover clearing logic
  useEffect(() => {
    if (!isHoverEnabled || !hoveredHighlightId || !hoverPosition) return;
    
    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('button[title="Remove Highlight"]')) {
         const hoveringHighlight = target.closest(`.minimal-notes-highlight[data-highlight-id="${hoveredHighlightId}"]`);
         if (hoveringHighlight) return;
      }

      const hoveringHighlight = target.closest(`.minimal-notes-highlight[data-highlight-id="${hoveredHighlightId}"]`);
      if (hoveringHighlight) return;

      const dx = e.clientX - (hoverPosition.x - window.scrollX);
      const dy = e.clientY - (hoverPosition.y - window.scrollY);
      const dist = Math.sqrt(dx*dx + dy*dy);
      
      if (dist > 50) { 
         setHoveredHighlightId(null);
      }
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    return () => document.removeEventListener('mousemove', handleMouseMove);
  }, [isHoverEnabled, hoveredHighlightId, hoverPosition]);

  return (
    <>
      <HighlightMenu 
        position={menuPosition} 
        onHighlight={handleHighlight} 
        onAddNote={handleAddNoteHandler} 
        colors={colors}
      />
      
      {hoveredHighlightId && hoverPosition && isHoverEnabled && (
        <div 
          className="absolute z-[9999999] animate-in fade-in duration-200"
          style={{ 
             top: hoverPosition.y, 
             left: hoverPosition.x 
          }}
          onMouseEnter={() => {}} 
        >
          <button
            onClick={handleDelete}
            className="w-5 h-5 bg-red-500 text-white rounded-full shadow-md flex items-center justify-center hover:bg-red-600 hover:scale-110 transition-all opacity-80 hover:opacity-100"
            title="Remove Highlight"
          >
            <X size={10} strokeWidth={3} />
          </button>
        </div>
      )}
    </>
  );
};

export default HighlightManager;
