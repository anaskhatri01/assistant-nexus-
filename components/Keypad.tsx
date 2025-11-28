import React, { useState } from 'react';

interface KeypadProps {
  onCall: (number: string) => void;
}

const Keypad: React.FC<KeypadProps> = ({ onCall }) => {
  const [number, setNumber] = useState('');

  const triggerHaptic = () => {
    if (navigator.vibrate) {
      navigator.vibrate(10); // Short, crisp 10ms vibration
    }
  };

  const handlePress = (digit: string) => {
    triggerHaptic();
    if (number.length < 15) {
      setNumber(prev => prev + digit);
    }
  };

  const handleDelete = () => {
    triggerHaptic();
    setNumber(prev => prev.slice(0, -1));
  };

  const keys = [
    { digit: '1', sub: '' },
    { digit: '2', sub: 'ABC' },
    { digit: '3', sub: 'DEF' },
    { digit: '4', sub: 'GHI' },
    { digit: '5', sub: 'JKL' },
    { digit: '6', sub: 'MNO' },
    { digit: '7', sub: 'PQRS' },
    { digit: '8', sub: 'TUV' },
    { digit: '9', sub: 'WXYZ' },
    { digit: '*', sub: '' },
    { digit: '0', sub: '+' },
    { digit: '#', sub: '' },
  ];

  return (
    <div className="flex flex-col h-full justify-end pb-8 px-8">
      {/* Display Area */}
      <div className="flex-1 flex flex-col justify-center items-center mb-8 min-h-[100px]">
        <div className="text-4xl font-light text-white tracking-wider mb-2 h-12">
          {number}
        </div>
        {number && (
          <button 
            onClick={() => onCall(number)}
            className="text-indigo-400 text-sm font-medium"
          >
            Add to Contacts
          </button>
        )}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-3 gap-x-6 gap-y-6 mb-8 max-w-[320px] mx-auto">
        {keys.map((k) => (
          <button
            key={k.digit}
            onClick={() => handlePress(k.digit)}
            className="w-20 h-20 rounded-full bg-zinc-800/50 hover:bg-zinc-700/80 active:bg-zinc-600 backdrop-blur-sm flex flex-col items-center justify-center transition-all duration-200"
          >
            <span className="text-3xl font-light text-white">{k.digit}</span>
            {k.sub && <span className="text-[10px] text-zinc-500 font-bold tracking-[2px]">{k.sub}</span>}
          </button>
        ))}
      </div>

      {/* Action Row */}
      <div className="flex justify-center items-center gap-8 max-w-[320px] mx-auto w-full relative">
        <div className="w-20"></div> {/* Spacer for alignment */}
        
        <button
          onClick={() => {
            triggerHaptic();
            if (number) onCall(number);
          }}
          className="w-20 h-20 rounded-full bg-green-500 hover:bg-green-400 flex items-center justify-center shadow-lg shadow-green-500/20 transition-all transform active:scale-95"
        >
          <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 00-1.01.24l-1.57 1.97c-2.83-1.44-5.15-3.75-6.59-6.59l1.97-1.57c.22-.22.3-.53.24-1.01a17.42 17.42 0 01-.56-3.53.98.98 0 00-.98-.98L4.15 3.5a1 1 0 00-1.02.93A19.98 19.98 0 0020.9 22.8c.55 0 .93-.38.93-.93v-5.49a.98.98 0 00-.92-1z" />
          </svg>
        </button>

        <div className="w-20 flex justify-center">
            {number && (
                <button 
                    onClick={handleDelete}
                    className="p-4 text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414 6.414a2 2 0 001.414.586H19a2 2 0 002-2V7a2 2 0 00-2-2h-8.172a2 2 0 00-1.414.586L3 12z" />
                    </svg>
                </button>
            )}
        </div>
      </div>
    </div>
  );
};

export default Keypad;