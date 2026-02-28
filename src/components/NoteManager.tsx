import React from 'react';
import StickyNote from './StickyNote';
import type { Note } from '../utils/storage';

interface NoteManagerProps {
  notes: Note[];
  onUpdateNote: (id: string, updates: Partial<Note>) => void;
  onDeleteNote: (id: string) => void;
  onMoveNote: (id: string, x: number, y: number) => void;
  onToggleMinimize: (id: string, isMinimized: boolean) => void;
  colors: string[];
}

const NoteManager: React.FC<NoteManagerProps> = ({ 
  notes, 
  onUpdateNote, 
  onDeleteNote, 
  onMoveNote,
  onToggleMinimize,
  colors
}) => {
  return (
    <>
      {notes.map(note => (
          <StickyNote 
            key={note.id} 
            note={note} 
            onUpdate={onUpdateNote} 
            onDelete={onDeleteNote}
            onMove={onMoveNote}
            onToggleMinimize={onToggleMinimize}
            colors={colors}
          />
      ))}
    </>
  );
};

export default NoteManager;
