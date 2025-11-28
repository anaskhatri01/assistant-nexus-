import React, { useState } from 'react';
import { SupportedLanguage, WallpaperPreset } from '../types';

interface SettingsProps {
  language: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
  onClose: () => void;
  wallpaper: WallpaperPreset;
  onWallpaperChange: (preset: WallpaperPreset) => void;
  customGreeting: string;
  onCustomGreetingChange: (greeting: string) => void;
  silenceUnknown: boolean;
  onSilenceUnknownChange: (silence: boolean) => void;
  contacts: Record<string, string>;
  onSaveContact: (number: string, name: string) => void;
  onDeleteContact: (number: string) => void;
}

type ViewState = 'main' | 'contacts' | 'edit-contact';

const Settings: React.FC<SettingsProps> = ({ 
    language, 
    onLanguageChange, 
    onClose,
    wallpaper,
    onWallpaperChange,
    customGreeting,
    onCustomGreetingChange,
    silenceUnknown,
    onSilenceUnknownChange,
    contacts,
    onSaveContact,
    onDeleteContact
}) => {
  const [view, setView] = useState<ViewState>('main');
  const [editingContact, setEditingContact] = useState<{name: string, number: string} | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Contact Helpers
  const contactList = Object.entries(contacts)
    .map(([number, name]) => ({ number, name: name as string }))
    .filter(c => 
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        c.number.includes(searchTerm)
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  const handleEdit = (contact: {name: string, number: string} | null) => {
      setEditingContact(contact || { name: '', number: '' });
      setView('edit-contact');
  };

  const handleSave = () => {
      if (editingContact && editingContact.number && editingContact.name) {
          onSaveContact(editingContact.number, editingContact.name);
          setView('contacts');
      }
  };

  const handleDelete = () => {
      if (editingContact && editingContact.number) {
          onDeleteContact(editingContact.number);
          setView('contacts');
      }
  };

  // ---------------- VIEW: EDIT CONTACT ----------------
  if (view === 'edit-contact' && editingContact) {
      const isNew = !contacts[editingContact.number] || (editingContact.number === '' && editingContact.name === '');
      
      return (
        <div className="p-6 h-full flex flex-col bg-zinc-900/50 backdrop-blur-md rounded-2xl overflow-y-auto">
            <div className="flex items-center gap-4 mb-8 shrink-0">
                <button onClick={() => setView('contacts')} className="p-2 -ml-2 text-zinc-400 hover:text-white">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                </button>
                <h2 className="text-xl font-medium text-white">{isNew ? 'New Contact' : 'Edit Contact'}</h2>
            </div>

            <div className="space-y-6 flex-1">
                <div>
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider block mb-2">Name</label>
                    <input 
                        type="text"
                        value={editingContact.name}
                        onChange={(e) => setEditingContact({...editingContact, name: e.target.value})}
                        className="w-full bg-zinc-800 border border-zinc-700 text-white p-4 rounded-xl focus:outline-none focus:border-indigo-500 transition-colors"
                        placeholder="e.g. Alice"
                    />
                </div>
                <div>
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider block mb-2">Number</label>
                    <input 
                        type="tel"
                        value={editingContact.number}
                        onChange={(e) => setEditingContact({...editingContact, number: e.target.value})}
                        className="w-full bg-zinc-800 border border-zinc-700 text-white p-4 rounded-xl focus:outline-none focus:border-indigo-500 transition-colors"
                        placeholder="+1 (555) 000-0000"
                    />
                </div>
                
                {/* Tip for Spam */}
                <div className="p-4 bg-zinc-800/50 rounded-xl border border-zinc-700/50">
                    <p className="text-xs text-zinc-400">
                        <span className="text-indigo-400 font-bold">Pro Tip:</span> Include "Spam" in the name to automatically flag calls from this number.
                    </p>
                </div>
            </div>

            <div className="flex flex-col gap-3 mt-6 shrink-0">
                <button 
                    onClick={handleSave}
                    disabled={!editingContact.name || !editingContact.number}
                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-colors"
                >
                    Save Contact
                </button>
                
                {!isNew && (
                    <button 
                        onClick={handleDelete}
                        className="w-full py-4 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-xl font-medium transition-colors"
                    >
                        Delete Contact
                    </button>
                )}
            </div>
        </div>
      );
  }

  // ---------------- VIEW: CONTACTS LIST ----------------
  if (view === 'contacts') {
      return (
        <div className="p-6 h-full flex flex-col">
             <div className="flex items-center justify-between mb-6 shrink-0">
                <div className="flex items-center gap-2">
                    <button onClick={() => setView('main')} className="p-2 -ml-2 text-zinc-400 hover:text-white">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <h2 className="text-xl font-light text-white">Contacts</h2>
                </div>
                <button 
                    onClick={() => handleEdit(null)}
                    className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center hover:bg-indigo-500 transition-colors"
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                </button>
            </div>

            {/* Search */}
            <div className="mb-4 relative shrink-0">
                <input 
                    type="text" 
                    placeholder="Search contacts..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-zinc-800/50 border border-zinc-700 text-sm text-white rounded-xl py-3 pl-10 pr-4 focus:outline-none focus:border-indigo-500/50 transition-colors"
                />
                <svg className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto pr-1">
                {contactList.length === 0 ? (
                    <div className="text-center py-10 text-zinc-500 text-sm">
                        No contacts found.
                    </div>
                ) : (
                    <div className="space-y-2">
                        {contactList.map((contact) => (
                            <button 
                                key={contact.number}
                                onClick={() => handleEdit(contact)}
                                className="w-full p-3 bg-zinc-900/40 hover:bg-zinc-800 border border-zinc-800/50 rounded-xl flex items-center justify-between transition-all group"
                            >
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${contact.name.toLowerCase().includes('spam') ? 'bg-red-500/20 text-red-500' : 'bg-zinc-800 text-zinc-400'}`}>
                                        {contact.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="text-left">
                                        <div className={`text-sm font-medium ${contact.name.toLowerCase().includes('spam') ? 'text-red-300' : 'text-zinc-200'}`}>{contact.name}</div>
                                        <div className="text-xs text-zinc-500">{contact.number}</div>
                                    </div>
                                </div>
                                <svg className="w-4 h-4 text-zinc-600 group-hover:text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
      );
  }

  // ---------------- VIEW: MAIN SETTINGS ----------------
  return (
    <div className="p-6 h-full flex flex-col">
      <div className="flex items-center justify-between mb-6 shrink-0">
        <h2 className="text-2xl font-light text-white">Settings</h2>
      </div>

      <div className="space-y-6 overflow-y-auto pr-2 pb-20">
        
        {/* Manage Contacts Button */}
        <div className="space-y-2">
             <button 
                onClick={() => setView('contacts')}
                className="w-full flex items-center justify-between p-4 bg-zinc-800/40 hover:bg-zinc-800 border border-zinc-700/50 rounded-2xl transition-all group"
             >
                 <div className="flex items-center gap-3">
                     <div className="w-10 h-10 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                     </div>
                     <div className="text-left">
                         <div className="text-sm font-medium text-white">Manage Contacts</div>
                         <div className="text-xs text-zinc-500">Edit caller ID and spam lists</div>
                     </div>
                 </div>
                 <svg className="w-5 h-5 text-zinc-600 group-hover:text-white transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                 </svg>
             </button>
        </div>

        {/* AI Configuration */}
        <div className="space-y-3">
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider px-1">AI Configuration</h3>
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
                {/* Language */}
                <div className="p-4 border-b border-zinc-800">
                    <label className="text-xs text-zinc-400 font-medium mb-3 block">Assistant Language</label>
                    <div className="flex bg-zinc-950 p-1 rounded-xl">
                        <button 
                            onClick={() => onLanguageChange('en')}
                            className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all ${language === 'en' ? 'bg-indigo-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}
                        >
                            English
                        </button>
                        <button 
                            onClick={() => onLanguageChange('hi')}
                            className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all ${language === 'hi' ? 'bg-indigo-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}
                        >
                            Hindi
                        </button>
                    </div>
                </div>

                {/* Custom Greeting */}
                <div className="p-4">
                    <label className="text-xs text-zinc-400 font-medium mb-2 block">Custom Greeting</label>
                    <textarea 
                        value={customGreeting}
                        onChange={(e) => onCustomGreetingChange(e.target.value)}
                        placeholder="e.g. Hello, you've reached Tony. My AI will assist you..."
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-zinc-300 focus:outline-none focus:border-indigo-500/50 resize-none h-20 placeholder:text-zinc-700"
                    />
                </div>
            </div>
        </div>

        {/* Call Handling */}
        <div className="space-y-3">
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider px-1">Call Handling</h3>
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between">
                <div>
                    <div className="text-sm font-medium text-white">Silence Unknown</div>
                    <div className="text-xs text-zinc-500 mt-0.5">Auto-decline calls from unknown numbers</div>
                </div>
                <button 
                    onClick={() => onSilenceUnknownChange(!silenceUnknown)}
                    className={`w-12 h-7 rounded-full transition-colors relative ${silenceUnknown ? 'bg-emerald-500' : 'bg-zinc-700'}`}
                >
                    <div className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-transform shadow-md ${silenceUnknown ? 'left-6' : 'left-1'}`} />
                </button>
            </div>
        </div>

        {/* Appearance */}
        <div className="space-y-3">
             <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider px-1">Wallpaper</h3>
             <div className="grid grid-cols-2 gap-3">
                 {[
                     { id: 'onyx', label: 'Onyx', color: 'bg-zinc-900' },
                     { id: 'nebula', label: 'Nebula', color: 'bg-gradient-to-br from-indigo-900 to-purple-900' },
                     { id: 'midnight', label: 'Midnight', color: 'bg-gradient-to-b from-blue-950 to-black' },
                     { id: 'crimson', label: 'Crimson', color: 'bg-gradient-to-br from-red-950 to-zinc-900' }
                 ].map((theme) => (
                     <button
                        key={theme.id}
                        onClick={() => onWallpaperChange(theme.id as WallpaperPreset)}
                        className={`h-20 rounded-xl border-2 transition-all relative overflow-hidden group ${wallpaper === theme.id ? 'border-white' : 'border-transparent opacity-70 hover:opacity-100'}`}
                     >
                        <div className={`absolute inset-0 ${theme.color}`}></div>
                        <span className="absolute bottom-2 left-2 text-[10px] font-bold text-white/90 drop-shadow-md uppercase tracking-wider">{theme.label}</span>
                        {wallpaper === theme.id && (
                            <div className="absolute top-2 right-2 w-4 h-4 bg-white rounded-full text-black flex items-center justify-center">
                                <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                        )}
                     </button>
                 ))}
             </div>
        </div>

        {/* Info Section */}
        <div className="pt-4 border-t border-zinc-800/50">
             <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-white/5 rounded-lg flex items-center justify-center">
                    <span className="text-white/50 font-bold text-xs">N</span>
                </div>
                <div>
                    <h4 className="text-zinc-400 font-medium text-xs">Nexus Call Assistant</h4>
                    <p className="text-zinc-600 text-[10px]">v2.5.0 • Powered by Gemini</p>
                </div>
            </div>
        </div>

      </div>
    </div>
  );
};

export default Settings;