import React, { useState } from 'react';
import { CallLog } from '../types';
import ReactMarkdown from 'react-markdown';

interface HistoryListProps {
  logs: CallLog[];
}

const HistoryList: React.FC<HistoryListProps> = ({ logs }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-zinc-600 border border-dashed border-zinc-800 rounded-2xl">
        <svg className="w-12 h-12 mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
        <p className="text-sm">No call history yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-zinc-500 text-xs font-bold uppercase tracking-wider mb-4 px-2">Recent Activity</h3>
      {logs.map((log) => (
        <div key={log.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden transition-all hover:border-zinc-700">
          <div 
            className="p-4 flex items-center justify-between cursor-pointer"
            onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div>
                <h4 className="text-white font-medium text-sm">{log.caller}</h4>
                <p className="text-zinc-500 text-xs">{log.timestamp.toLocaleTimeString()} • {Math.floor(log.duration)}s duration</p>
              </div>
            </div>
            <div className={`text-zinc-500 transition-transform duration-300 ${expandedId === log.id ? 'rotate-180' : ''}`}>
               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
               </svg>
            </div>
          </div>

          {expandedId === log.id && (
            <div className="px-4 pb-6 pt-2 bg-zinc-800/30 border-t border-zinc-800/50">
              <div className="prose prose-invert prose-sm max-w-none text-zinc-300">
                <h5 className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-2">AI Summary</h5>
                <ReactMarkdown>{log.summary || 'Summary generating...'}</ReactMarkdown>
              </div>
              
              <div className="mt-6">
                 <h5 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Full Transcript</h5>
                 <div className="space-y-2 pl-2 border-l-2 border-zinc-700/50">
                    {log.transcripts.map((t, i) => (
                      <p key={i} className="text-xs text-zinc-400">
                        <span className={t.source === 'model' ? 'text-indigo-400' : 'text-zinc-300'}>
                          {t.source === 'model' ? 'Nexus' : 'Caller'}:
                        </span> {t.text}
                      </p>
                    ))}
                 </div>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default HistoryList;