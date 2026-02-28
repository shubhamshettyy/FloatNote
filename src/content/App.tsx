import React, { useState, useEffect } from 'react';
import HighlightManager from '../components/HighlightManager';
import NoteManager from '../components/NoteManager';
import Sidebar from '../components/Sidebar';
import { 
  saveHighlight, getHighlights, deleteHighlight, 
  saveNote, getNotes, deleteNote, 
  type Note,
  type AppSettings,
  DEFAULT_SETTINGS,
  getSettings
} from '../utils/storage';
import { 
  type SerializedHighlight, 
  deserializeRange, 
  highlightRange 
} from '../utils/dom';

const App: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false); // Sidebar visibility
  const [isCollapsed, setIsCollapsed] = useState(false); // Sidebar minimized state
  
  const [notes, setNotes] = useState<Note[]>([]);
  const [highlights, setHighlights] = useState<SerializedHighlight[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  // Load Data & Settings on Mount
  useEffect(() => {
    const loadData = async () => {
      if (!chrome.runtime?.id) return;
      
      try {
        const url = window.location.href;
        const [savedNotes, savedHighlights, savedSettings] = await Promise.all([
          getNotes(url),
          getHighlights(url),
          getSettings()
        ]);

        setNotes(savedNotes);
        setHighlights(savedHighlights);
        setSettings(savedSettings);

        // Restore Highlights to DOM
        savedHighlights.forEach(h => {
          try {
            const range = deserializeRange(h);
            if (range) {
              highlightRange(range, h.color, h.id);
            }
          } catch (e) {
            console.debug('Failed to restore highlight:', h.id);
          }
        });

      } catch (e) {
        console.debug('Error loading data:', e);
      }
    };
    
    // Slight delay to let DOM settle
    const timer = setTimeout(loadData, 500);
    return () => clearTimeout(timer);
  }, []);

  // Listen for Storage Changes (Settings updates from Popup)
  useEffect(() => {
    console.log('Content Script Listening for Storage Changes');
    const handleStorageChange = (changes: { [key: string]: chrome.storage.StorageChange }) => {
        if (changes.settings) {
            console.log('Storage Changed:', changes.settings.newValue);
            setSettings(changes.settings.newValue as AppSettings);
        }
    };
    
    if (chrome.runtime?.id) {
        chrome.storage.onChanged.addListener(handleStorageChange);
    }
    return () => {
        if (chrome.runtime?.id) {
            chrome.storage.onChanged.removeListener(handleStorageChange);
        }
    };
  }, []);

  // Apply Theme logic
  const isDark = 
      settings.theme === 'dark' || 
      (settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  
  console.log('Current Theme Settings:', settings.theme, 'Is Dark:', isDark);
  
  // Handlers
  const handleAddNote = () => {
    const newNote: Note = {
      id: crypto.randomUUID(),
      x: window.scrollX + (window.innerWidth / 2) - 128, 
      y: window.scrollY + (window.innerHeight / 2) - 100,
      content: '',
      color: '#fef3c7',
      isMinimized: false,
      pageUrl: window.location.href
    };
    
    setNotes(prev => [...prev, newNote]);
    saveNote(newNote);
    
    // Auto-open sidebar if it's completely closed? 
    // Maybe not, but let's ensure it's at least visible if user wants interaction?
    // User can use shortcut.
  };

  const handleUpdateNote = (id: string, updates: Partial<Note>) => {
    const updatedNotes = notes.map(note => 
      note.id === id ? { ...note, ...updates } : note
    );
    setNotes(updatedNotes);
    
    const noteToSave = updatedNotes.find(n => n.id === id);
    if (noteToSave) {
        saveNote(noteToSave);
    }
  };

  const handleDeleteNote = (id: string) => {
    setNotes(prev => prev.filter(n => n.id !== id));
    deleteNote(id, window.location.href);
  };

  const handleMoveNote = (id: string, x: number, y: number) => {
    setNotes(prev => prev.map(n => {
      if (n.id === id) {
        const updated = { ...n, x, y };
        // We'll save this "lazily" in the manager or here?
        // Manager called saveNote directly in previous code.
        // Let's safe it here.
        saveNote(updated); 
        return updated;
      }
      return n;
    }));
  };

  const handleToggleMinimizeNote = (id: string, isMinimized: boolean) => {
    setNotes(prev => prev.map(n => {
      if (n.id === id) {
        const updated = { ...n, isMinimized };
        saveNote(updated);
        return updated;
      }
      return n;
    }));
  };

  const handleAddHighlight = (highlight: SerializedHighlight) => {
    setHighlights(prev => [...prev, highlight]);
    saveHighlight(highlight);
  };

  const handleDeleteHighlight = (id: string) => {
    // Remove from DOM handled by HighlightManager interactive delete
    // But if triggered from Sidebar, we need to remove from DOM too.
    const spans = document.querySelectorAll(`span[data-highlight-id="${id}"]`);
    spans.forEach(span => {
        const parent = span.parentNode;
        if (parent) {
            const text = span.textContent || '';
            const textNode = document.createTextNode(text);
            parent.replaceChild(textNode, span);
            parent.normalize();
        }
    });

    setHighlights(prev => prev.filter(h => h.id !== id));
    deleteHighlight(id, window.location.href);
  };

  // Listen for keyboard shortcut & messages
  useEffect(() => {
    const handleMessage = (request: any, _sender: any, sendResponse: (response?: any) => void) => {
      // 1. Shortcut Logic (Cycle)
      if (request.action === 'toggle-sidebar') {
        setIsOpen((currentIsOpen) => {
            if (!currentIsOpen) {
                // Closed -> Open
                setIsCollapsed(false);
                sendResponse?.({ isOpen: true });
                return true; 
            }
            // Open -> Toggle Minimize (Never Close)
            setIsCollapsed(currentIsCollapsed => !currentIsCollapsed);
            sendResponse?.({ isOpen: true });
            return true;
        });
        return true; 
      }
      
      // 2. Popup Logic (Explicit Open/Close)
      if (request.action === 'set-sidebar-status') {
         if (typeof request.isOpen === 'boolean') {
             setIsOpen(request.isOpen);
             if (request.isOpen) {
                 setIsCollapsed(false); // Reset collapse when opening from popup? Or keep state?
                 // Usually when turning ON from popup, we expect to see it full.
             }
         }
         sendResponse?.({ isOpen: typeof request.isOpen === 'boolean' ? request.isOpen : isOpen });
         return true;
      }

      if (request.action === 'get-sidebar-status') {
        sendResponse({ isOpen });
      }
    };

    if (chrome.runtime?.id) {
      chrome.runtime.onMessage.addListener(handleMessage);
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      // Shortcut is handled by Chrome Command (manifest.json) -> Background -> Message
      // So we removed the 'toggle' listener here to avoid double-firing.
      
      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleAddNote();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      if (chrome.runtime?.id) {
        chrome.runtime.onMessage.removeListener(handleMessage);
      }
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]); // Added dependency on isOpen to make logic simpler? 
  // No, adding dependency allows us to access `isOpen` in closure, but re-binds listener.
  // Better to use functional updates if possible, or refs.
  // Let's try functional approach without re-binding if possible, OR just re-bind. Re-binding is fine for this app.

  return (
    <div className={`font-sans text-gray-800 ${isDark ? 'dark' : ''}`}>
      {/* Managers (Controlled) */}
      <HighlightManager 
        isSelectionEnabled={isOpen} // Only allow creation when sidebar is open
        isHoverEnabled={true}       // Always allow deletion
        onAddNote={handleAddNote} 
        onAddHighlight={handleAddHighlight}
        onDeleteHighlight={handleDeleteHighlight}
        colors={settings.customColors}
      />
      
      <NoteManager 
        notes={notes} 
        onUpdateNote={handleUpdateNote}
        onDeleteNote={handleDeleteNote}
        onMoveNote={handleMoveNote}
        onToggleMinimize={handleToggleMinimizeNote}
        colors={settings.customColors}
      />

      {/* Sidebar (Replaces old pill) */}
      <Sidebar 
        isOpen={isOpen}
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(prev => !prev)}
        onClose={() => setIsOpen(false)}
        notes={notes}
        highlights={highlights}
        onDeleteNote={handleDeleteNote}
        onDeleteHighlight={handleDeleteHighlight}
        onAddNote={handleAddNote}
      />
    </div>
  );
};

export default App;
