import React, { useRef, useEffect } from 'react';
import { Turn } from '../types';
import { Terminal } from 'lucide-react';

interface LogViewerProps {
  turns: Turn[];
  currentThought?: string;
}

const LogViewer: React.FC<LogViewerProps> = ({ turns, currentThought }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, currentThought]);

  // Helper to colorize agents and remove duplicate tags aggressively
  const formatLogText = (text: string) => {
    if (!text) return null;
    return text.split('\n').map((line, idx) => {
        const cleanLine = line.trim();
        if (!cleanLine) return null;

        // Regex handles: [Observer], Observer:, **Observer**:, etc.
        const observerRegex = /^(\[?Observer\]?:?|\*\*Observer\*\*:?)/i;
        if (observerRegex.test(cleanLine)) {
            // Remove the tag
            const content = cleanLine.replace(observerRegex, '').trim();
            if (!content) return null;
            return (
                <div key={idx} className="mb-2 pl-2 border-l-2 border-purple-500/30">
                    <span className="text-purple-400 font-bold text-xs uppercase tracking-wider block mb-0.5">Observer Reflected:</span>
                    <span className="text-purple-100/90">{content}</span>
                </div>
            )
        }
        
        const interviewerRegex = /^(\[?Interviewer\]?:?|\*\*Interviewer\*\*:?)/i;
        if (interviewerRegex.test(cleanLine)) {
             const content = cleanLine.replace(interviewerRegex, '').trim();
             if (!content) return null;
             return (
                <div key={idx} className="mb-2 pl-2 border-l-2 border-emerald-500/30">
                    <span className="text-emerald-400 font-bold text-xs uppercase tracking-wider block mb-0.5">Interviewer Planned:</span>
                    <span className="text-emerald-100/90">{content}</span>
                </div>
            )
        }
        
        // Default text (fallback)
        return <div key={idx} className="text-gray-400 pl-2">{cleanLine}</div>;
    });
  };

  return (
    <div className="flex flex-col h-full bg-black/40 rounded-xl border border-gray-800 overflow-hidden backdrop-blur-sm">
      <div className="p-3 border-b border-gray-800 bg-gray-900/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-gray-400" />
          <h3 className="text-xs font-mono font-bold text-gray-400 uppercase tracking-widest">SYSTEM LOGS</h3>
        </div>
      </div>
      
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 font-mono text-xs custom-scrollbar"
      >
        {turns.length === 0 && !currentThought && (
          <div className="text-gray-600 italic text-center mt-10">
            Waiting for conversation start...
          </div>
        )}

        {turns.map((turn, i) => (
          // Only show logs if thoughts exist
          turn.internal_thoughts ? (
            <div key={i} className="bg-gray-900/40 p-3 rounded border border-gray-800 hover:border-gray-700 transition-colors">
                <div className="flex items-center gap-2 text-gray-500 border-b border-gray-800 pb-1 mb-2 bg-gray-900/50 -mx-3 -mt-3 p-2 px-3 rounded-t">
                    <span className="font-bold text-[10px] uppercase">Turn #{turn.turn_id} Analysis</span>
                </div>
                <div className="leading-relaxed whitespace-pre-wrap break-words pt-1">
                    {formatLogText(turn.internal_thoughts)}
                </div>
            </div>
          ) : null
        ))}
        
        {currentThought && (
           <div className="bg-purple-900/10 p-3 rounded border border-purple-500/30 animate-pulse">
            <span className="text-purple-400 font-bold block mb-1 flex items-center gap-2 text-[10px] uppercase tracking-wider">
                Real-time Inference...
            </span>
            <div className="text-purple-200/80 leading-relaxed whitespace-pre-wrap pl-2 border-l-2 border-purple-500/50">
                {currentThought}
            </div>
           </div>
        )}
      </div>
    </div>
  );
};

export default LogViewer;