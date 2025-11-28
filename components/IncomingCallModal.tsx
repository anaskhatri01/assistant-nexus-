import React from 'react';

interface IncomingCallModalProps {
  callerName: string;
  callerNumber?: string;
  onAccept: () => void; // Screen Call (AI)
  onReject: () => void; // Decline
  onAnswer: () => void; // Manual Answer
  isSpam?: boolean;
  onBlock?: () => void;
}

const IncomingCallModal: React.FC<IncomingCallModalProps> = ({ 
  callerName, 
  callerNumber, 
  onAccept, 
  onReject, 
  onAnswer,
  isSpam,
  onBlock
}) => {
  return (
    <div className={`fixed inset-0 z-50 flex flex-col items-center justify-between backdrop-blur-xl safe-p transition-colors duration-500 ${isSpam ? 'bg-red-950/90' : 'bg-zinc-950/90'}`}>
      {/* Background Gradient Effect */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
          <div className={`absolute top-1/4 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full blur-[100px] animate-pulse ${isSpam ? 'bg-red-600/20' : 'bg-indigo-500/10'}`}></div>
      </div>

      {/* Caller Info */}
      <div className="flex flex-col items-center z-10 w-full mt-10">
        <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 shadow-2xl ring-1 ring-white/10 ${isSpam ? 'bg-red-500/20' : 'bg-zinc-800'}`}>
          {isSpam ? (
            <svg className="w-10 h-10 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          ) : (
            <svg className="w-10 h-10 text-zinc-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
            </svg>
          )}
        </div>
        
        <div className="flex items-center gap-3 mb-2">
            <h2 className="text-3xl font-light text-white text-center tracking-tight">{callerName}</h2>
            {isSpam && (
                <span className="px-2 py-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full tracking-wider animate-pulse">SPAM</span>
            )}
        </div>
        <p className={`${isSpam ? 'text-red-200' : 'text-zinc-500'} font-medium tracking-wide text-sm`}>Mobile • {callerNumber || 'Unknown'}</p>
      </div>

      {/* Actions */}
      <div className="flex flex-col items-center w-full z-10 gap-6 mb-4">
        
        {/* Main Controls */}
        <div className="flex w-full max-w-sm justify-between items-end px-2 gap-4">
            {/* Decline */}
            <div className="flex flex-col items-center gap-2">
                <button 
                    onClick={onReject}
                    className="w-16 h-16 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-500 flex items-center justify-center transition-all active:scale-95 border border-red-500/20"
                >
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4 11H8c-.55 0-1-.45-1-1s.45-1 1-1h8c.55 0 1 .45 1 1s-.45 1-1 1z"/>
                    </svg>
                </button>
                <span className={`text-xs font-medium ${isSpam ? 'text-red-300' : 'text-zinc-500'}`}>Decline</span>
            </div>

            {/* Screen (AI) */}
            <div className="flex flex-col items-center gap-2 -translate-y-4">
                <button 
                    onClick={onAccept}
                    className={`w-20 h-20 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(79,70,229,0.4)] animate-pulse-slow hover:scale-105 transition-transform ${isSpam ? 'bg-indigo-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}`}
                >
                    <div className="flex flex-col items-center">
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                        </svg>
                        <span className="text-[9px] font-bold mt-1 uppercase tracking-wider">Screen</span>
                    </div>
                </button>
            </div>

            {/* Answer (Manual) */}
            <div className="flex flex-col items-center gap-2">
                <button 
                    onClick={onAnswer}
                    className="w-16 h-16 rounded-full bg-green-500/20 hover:bg-green-500/30 text-green-500 flex items-center justify-center transition-all active:scale-95 border border-green-500/20"
                >
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 00-1.01.24l-1.57 1.97c-2.83-1.44-5.15-3.75-6.59-6.59l1.97-1.57c.22-.22.3-.53.24-1.01a17.42 17.42 0 01-.56-3.53.98.98 0 00-.98-.98L4.15 3.5a1 1 0 00-1.02.93A19.98 19.98 0 0020.9 22.8c.55 0 .93-.38.93-.93v-5.49a.98.98 0 00-.92-1z" />
                    </svg>
                </button>
                <span className={`text-xs font-medium ${isSpam ? 'text-red-300' : 'text-zinc-500'}`}>Answer</span>
            </div>
        </div>

        {/* Spam Block Action */}
        {isSpam && onBlock && (
            <button 
                onClick={onBlock}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-red-950/50 border border-red-500/30 text-red-400 hover:bg-red-900/50 hover:text-red-300 transition-colors"
            >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                </svg>
                <span className="text-sm font-medium">Block & Reject</span>
            </button>
        )}
      </div>
    </div>
  );
};

export default IncomingCallModal;