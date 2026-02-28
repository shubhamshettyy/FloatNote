import { useEffect, useState } from 'react';
import { Moon, Sun, Monitor, RotateCcw, StickyNote, PanelRight, HelpCircle } from 'lucide-react';
import { type AppSettings, DEFAULT_SETTINGS, getSettings, saveSettings } from './utils/storage';

function App() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [shortcutText, setShortcutText] = useState<string>('');

  useEffect(() => {
    getSettings().then(setSettings);
    
    // Check initial sidebar state
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.id) {
            chrome.tabs.sendMessage(tabs[0].id, { action: 'get-sidebar-status' }, (response) => {
                if (!chrome.runtime.lastError && response) {
                    setIsSidebarOpen(response.isOpen);
                }
            });
        }
    });

    // Fetch the actual shortcut assigned by Chrome based on their OS
    if (chrome.commands) {
        chrome.commands.getAll((commands) => {
            const toggleCmd = commands.find(c => c.name === 'toggle-sidebar');
            if (toggleCmd && toggleCmd.shortcut) {
                setShortcutText(toggleCmd.shortcut);
            }
        });
    }
  }, []);

  // Update DOM for popup itself to match theme
  useEffect(() => {
    const isDark = 
      settings.theme === 'dark' || 
      (settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings.theme]);

  const updateSetting = (key: keyof AppSettings, value: any) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  const updateColor = (index: number, color: string) => {
    const newColors = [...settings.customColors];
    newColors[index] = color;
    updateSetting('customColors', newColors);
  };
  
  // Reset colors
  const resetColors = () => {
     updateSetting('customColors', DEFAULT_SETTINGS.customColors);
  }

  const toggleSidebar = async () => {
    // Optimistic Update
    const newState = !isSidebarOpen;
    setIsSidebarOpen(newState);

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      chrome.tabs.sendMessage(tab.id, { action: 'set-sidebar-status', isOpen: newState }, (response) => {
          if (chrome.runtime.lastError || !response) {
             // Revert if failed
             setIsSidebarOpen(!newState); 
          } else {
             // Sync with actual response if available
             setIsSidebarOpen(response.isOpen);
          }
      });
    }
  };

  return (
    <div className={`w-80 min-h-[450px] bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-sans p-6 flex flex-col gap-6 selection:bg-yellow-200 dark:selection:bg-yellow-900`}>
      
      {/* Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-gray-200 dark:border-gray-800">
        <div className="p-2 bg-white dark:bg-gray-800 shadow-sm rounded-xl text-yellow-500 dark:text-yellow-400 ring-1 ring-gray-200 dark:ring-gray-700">
          <StickyNote size={24} />
        </div>
        <div className="flex-1">
          <h1 className="text-lg font-bold leading-tight tracking-tight">FloatNote</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">Customize your experience</p>
        </div>
        <div className="flex gap-2">
           {/* Header actions if any */}
        </div>
      </div>

      {/* Sidebar Toggle */}
      <div className="space-y-3">
        <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 tracking-wider">General</label>
        <div className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-xl shadow-sm ring-1 ring-gray-200 dark:ring-gray-700">
           <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 dark:bg-gray-700 rounded-lg text-gray-600 dark:text-gray-300">
                 <PanelRight size={18} />
              </div>
              <div>
                 <div className="flex items-center gap-1.5">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Show Sidebar</p>
                    {shortcutText && (
                        <div className="group relative flex items-center">
                            <HelpCircle size={14} className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors cursor-help" />
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-[10px] font-mono tracking-wider font-semibold rounded shadow-lg whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-10">
                                {shortcutText.replace('Command', 'Cmd')}
                                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900 dark:border-t-white" />
                            </div>
                        </div>
                    )}
                 </div>
                 <p className="text-[10px] text-gray-500 dark:text-gray-400">
                    Toggle visibility on current page
                 </p>
              </div>
           </div>
           
           <button
             onClick={toggleSidebar}
             className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:ring-offset-2 dark:focus:ring-offset-gray-900 ${
                isSidebarOpen ? 'bg-yellow-400' : 'bg-gray-200 dark:bg-gray-700'
             }`}
           >
              <span className="sr-only">Toggle Sidebar</span>
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    isSidebarOpen ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
           </button>
        </div>
      </div>

      {/* Theme Toggle */}
      <div className="space-y-3">
        <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 tracking-wider">Appearance</label>
        <div className="flex bg-gray-200 dark:bg-gray-800 p-1 rounded-xl">
          {(['light', 'system', 'dark'] as const).map((mode) => (
             <button
               key={mode}
               onClick={() => updateSetting('theme', mode)}
               className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${
                 settings.theme === mode 
                   ? 'bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-gray-100 ring-1 ring-black/5 dark:ring-white/5' 
                   : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-black/5 dark:hover:bg-white/5'
               }`}
               title={`${mode.charAt(0).toUpperCase() + mode.slice(1)} Mode`}
             >
                {mode === 'light' && <Sun size={16} />}
                {mode === 'dark' && <Moon size={16} />}
                {mode === 'system' && <Monitor size={16} />}
             </button>
          ))}
        </div>
      </div>

      {/* Custom Colors */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 tracking-wider">Palette</label>
            <button 
                onClick={resetColors}
                className="text-xs text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200 flex items-center gap-1 transition-colors px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800"
                title="Reset to Defaults"
            >
                <RotateCcw size={12} />
                Reset
            </button>
        </div>
        
        <div className="grid grid-cols-5 gap-3 p-1">
            {settings.customColors.map((color, index) => (
                <div key={index} className="flex flex-col items-center gap-1">
                  <div className="relative group cursor-pointer w-full aspect-square">
                      <input 
                          type="color" 
                          value={color}
                          onChange={(e) => updateColor(index, e.target.value)}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                      />
                      <div 
                          className="w-full h-full rounded-full shadow-sm ring-2 ring-white dark:ring-gray-800 ring-offset-2 ring-offset-gray-100 dark:ring-offset-gray-900 transition-transform group-hover:scale-110 active:scale-95"
                          style={{ backgroundColor: color }}
                      />
                  </div>
                </div>
            ))}
        </div>
        <p className="text-[10px] text-gray-400 dark:text-gray-500 leading-relaxed text-center px-2">
            Click a color to edit. These apply to new Notes & Highlights.
        </p>
      </div>

      {/* Footer / Version */}
      <div className="mt-auto pt-4 border-t border-gray-200 dark:border-gray-800 text-center flex justify-between items-center px-1">
         <span className="text-[10px] text-gray-400">v1.0.0</span>
         <a href="mailto:app.floatnote@gmail.com" className="text-[10px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">Help & Support</a>
      </div>

    </div>
  );
}

export default App;
