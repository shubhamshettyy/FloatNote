import type { SerializedHighlight } from './dom';

export interface Note {
  id: string;
  x: number;
  y: number;
  content: string;
  color: string;
  width?: number;
  height?: number;
  isMinimized: boolean;
  pageUrl: string;
}

const isExtensionContextValid = () => {
  const isValid = typeof chrome !== 'undefined' && chrome.runtime && !!chrome.runtime.id;
  if (!isValid) console.debug('Extension context invalid');
  return isValid;
};

export const saveHighlight = async (highlight: SerializedHighlight) => {
  if (!isExtensionContextValid()) return;
  try {
    const key = `highlights_${highlight.pageUrl}`;
    const result = await chrome.storage.local.get(key);
    const highlights: SerializedHighlight[] = (result[key] as SerializedHighlight[]) || [];
    highlights.push(highlight);
    await chrome.storage.local.set({ [key]: highlights });
  } catch (e) {
    console.debug('Failed to save highlight (context invalidated?)', e);
  }
};

export const getHighlights = async (url: string): Promise<SerializedHighlight[]> => {
  if (!isExtensionContextValid()) return [];
  try {
    const key = `highlights_${url}`;
    const result = await chrome.storage.local.get(key);
    return (result[key] as SerializedHighlight[]) || [];
  } catch (e) {
    console.debug('Failed to get highlights', e);
    return [];
  }
};

export const deleteHighlight = async (id: string, url: string) => {
  if (!isExtensionContextValid()) return;
  try {
    const key = `highlights_${url}`;
    const result = await chrome.storage.local.get(key);
    const highlights = ((result[key] as SerializedHighlight[]) || []).filter((h: SerializedHighlight) => h.id !== id);
    await chrome.storage.local.set({ [key]: highlights });
  } catch (e) {
    console.debug('Failed to delete highlight', e);
  }
};

// Notes Storage
export const saveNote = async (note: Note) => {
  if (!isExtensionContextValid()) return;
  try {
    const key = `notes_${note.pageUrl}`;
    const result = await chrome.storage.local.get(key);
    const notes: Note[] = ((result[key] as Note[]) || []).filter((n: Note) => n.id !== note.id); // Update existing or add new
    notes.push(note);
    await chrome.storage.local.set({ [key]: notes });
  } catch (e) {
    console.debug('Failed to save note', e);
  }
};

export const getNotes = async (url: string): Promise<Note[]> => {
  if (!isExtensionContextValid()) return [];
  try {
    const key = `notes_${url}`;
    const result = await chrome.storage.local.get(key);
    return (result[key] as Note[]) || [];
  } catch (e) {
    console.debug('Failed to get notes', e);
    return [];
  }
};

export const deleteNote = async (id: string, url: string) => {
  if (!isExtensionContextValid()) return;
  try {
    const key = `notes_${url}`;
    const result = await chrome.storage.local.get(key);
    const notes = ((result[key] as Note[]) || []).filter((n: Note) => n.id !== id);
    await chrome.storage.local.set({ [key]: notes });
  } catch (e) {
    console.debug('Failed to delete note', e);
  }
};

// App Settings
export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  customColors: string[];
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  customColors: ['#fef3c7', '#dcfce7', '#dbeafe', '#fce7f3', '#f3e8ff'] // Default pastel colors
};

export const saveSettings = async (settings: AppSettings): Promise<void> => {
  if (!isExtensionContextValid()) return;
  try {
    console.log('Saving settings:', settings);
    await chrome.storage.local.set({ settings });
  } catch (e) {
    console.error('Failed to save settings', e);
  }
};

export const getSettings = async (): Promise<AppSettings> => {
  if (!isExtensionContextValid()) return DEFAULT_SETTINGS;
  try {
    const result = await chrome.storage.local.get('settings');
    return (result.settings as AppSettings) || DEFAULT_SETTINGS;
  } catch (e) {
    console.debug('Failed to get settings', e);
    return DEFAULT_SETTINGS;
  }
};
