import React, { useRef, useEffect } from 'react';
import { Turn } from '../types';
import { User, Bot, Loader2, MessageSquare } from 'lucide-react';

interface ChatInterfaceProps {
  turns: Turn[];
  isProcessing: boolean;
  currentInput: string;
  onInputChange: (val: string) => void;
  onSend: () => void;
  onStop: () => void;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({
  turns,
  isProcessing,
  currentInput,
  onInputChange,
  onSend,
  onStop
}) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, isProcessing]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 rounded-xl border border-gray-800 shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-gray-800 bg-gray-950 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-emerald-400" />
          <h2 className="text-emerald-500 font-mono font-bold tracking-wider">AGENT 2: INTERVIEWER</h2>
        </div>
        <button 
          onClick={onStop}
          className="text-xs font-mono bg-red-900/30 text-red-400 border border-red-900 hover:bg-red-900/50 px-3 py-1 rounded transition-colors"
        >
          FINISH SESSION
        </button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
        {turns.map((turn, index) => (
          <React.Fragment key={turn.turn_id}>
             {/* Interviewer Message */}
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-emerald-900/50 flex items-center justify-center border border-emerald-800 text-emerald-400">
                <Bot size={16} />
              </div>
              <div className="flex-1 space-y-1 max-w-[85%]">
                <div className="text-xs text-emerald-600 font-mono font-bold">AI INTERVIEWER</div>
                <div className="bg-gray-800/50 rounded-lg rounded-tl-none p-3 text-gray-200 text-sm leading-relaxed border border-gray-700 shadow-sm break-words whitespace-pre-wrap">
                  {turn.agent_visible_message}
                </div>
              </div>
            </div>

            {/* User Message (if exists) */}
            {turn.user_message && (
              <div className="flex gap-4 flex-row-reverse">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-900/50 flex items-center justify-center border border-blue-800 text-blue-400">
                  <User size={16} />
                </div>
                {/* Changed: Added flex-col and items-end to push bubble right, but text inside will be left-aligned */}
                <div className="flex-1 space-y-1 max-w-[85%] flex flex-col items-end">
                  <div className="text-xs text-blue-600 font-mono font-bold">YOU</div>
                  <div className="bg-blue-950/30 rounded-lg rounded-tr-none p-3 text-gray-200 text-sm leading-relaxed border border-blue-900/50 text-left shadow-sm break-words whitespace-pre-wrap">
                    {turn.user_message}
                  </div>
                </div>
              </div>
            )}
          </React.Fragment>
        ))}

        {isProcessing && (
          <div className="flex gap-4 animate-pulse">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-emerald-900/50 flex items-center justify-center border border-emerald-800">
              <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
            </div>
            <div className="space-y-2 flex-1 pt-1">
              <div className="h-2 bg-gray-800 rounded w-1/4"></div>
              <div className="text-xs text-gray-500 font-mono">Waiting for Agent 1 instructions...</div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-gray-950 border-t border-gray-800">
        <div className="relative">
          <textarea
            value={currentInput}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your answer..."
            className="w-full bg-gray-900 text-gray-100 border border-gray-700 rounded-lg p-3 pr-12 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all resize-none h-24 font-sans text-sm"
            disabled={isProcessing}
          />
          <button
            onClick={onSend}
            disabled={!currentInput.trim() || isProcessing}
            className="absolute bottom-3 right-3 p-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-md transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;