import React, { useState } from 'react';
import { Turn, CandidateProfile, InterviewSession, InterviewState, FeedbackData } from './types';
import ConfigPanel from './components/ConfigPanel';
import ChatInterface from './components/ChatInterface';
import LogViewer from './components/LogViewer';
import FeedbackView from './components/FeedbackView';
import { runObserverAgent, runInterviewerAgent, generateGreeting, generateFeedback } from './services/geminiService';
import { Loader2 } from 'lucide-react';

const App: React.FC = () => {
  const [state, setState] = useState<InterviewState>(InterviewState.CONFIG);
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  
  // Chat State
  const [turns, setTurns] = useState<Turn[]>([]);
  const [currentInput, setCurrentInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Real-time feedback state
  const [finalFeedback, setFinalFeedback] = useState<FeedbackData | null>(null);

  // Initialize Session
  const handleStart = async (candProfile: CandidateProfile) => {
    setProfile(candProfile);
    setState(InterviewState.ACTIVE);
    setIsProcessing(true);

    try {
      // 0. Init - Generate Greeting
      const greeting = await generateGreeting(candProfile);
      
      const newTurn: Turn = {
        turn_id: 1,
        agent_visible_message: greeting,
        user_message: '',
        internal_thoughts: '' 
      };
      setTurns([newTurn]);
    } catch (error) {
      console.error(error);
      alert("Не удалось начать сессию. Проверьте API Key.");
      setState(InterviewState.CONFIG);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSendMessage = async () => {
    if (!currentInput.trim() || !profile) return;
    
    const userMsg = currentInput;
    setCurrentInput('');
    
    // --- STOP PHRASE DETECTION ---
    const normalizedMsg = userMsg.trim().toLowerCase().replace(/[.,!?:;]/g, '');
    if (normalizedMsg === 'стоп игра давай фидбэк') {
       // 1. Record the stop command as the user's message for the current turn
       const currentTurns = [...turns];
       const activeTurnIndex = currentTurns.length - 1;
       currentTurns[activeTurnIndex].user_message = userMsg;
       setTurns([...currentTurns]);

       // 2. Trigger Feedback Generation immediately
       setState(InterviewState.GENERATING_FEEDBACK);
       try {
         const validTurns = currentTurns.filter(t => t.user_message !== '');
         const feedback = await generateFeedback(validTurns, profile);
         setFinalFeedback(feedback);
         setState(InterviewState.FINISHED);
       } catch (error) {
         console.error(error);
         alert("Не удалось сгенерировать отчет.");
         setState(InterviewState.ACTIVE);
       }
       return;
    }
    
    setIsProcessing(true);

    // 1. Update the CURRENT turn with the user's message
    const currentTurns = [...turns];
    const activeTurnIndex = currentTurns.length - 1;
    currentTurns[activeTurnIndex].user_message = userMsg;
    setTurns([...currentTurns]);

    try {
      // 2. Run Observer Agent
      let observerThought = await runObserverAgent(currentTurns, userMsg, profile);
      // Clean up prefix if model adds it (fixes "Why double Observer" issue)
      observerThought = observerThought.replace(/^(\[?Observer\]?:?|\*\*Observer\*\*:?)\s*/i, '').trim();
      
      // 3. Run Interviewer Agent
      const { thought: interviewerThoughtRaw, message: nextQuestion } = await runInterviewerAgent(
          currentTurns, 
          userMsg, 
          observerThought, 
          profile
      );
      // Clean up prefix if model adds it
      const interviewerThought = interviewerThoughtRaw.replace(/^(\[?Interviewer\]?:?|\*\*Interviewer\*\*:?)\s*/i, '').trim();

      // 4. Construct Aggregated Internal Thoughts for the LOG
      const aggregatedThoughts = `[Observer]: ${observerThought}\n[Interviewer]: ${interviewerThought}`;

      // 5. Finalize the Current Turn
      currentTurns[activeTurnIndex].internal_thoughts = aggregatedThoughts;
      
      // 6. Create the NEXT Turn (Turn N+1)
      const nextTurn: Turn = {
        turn_id: currentTurns.length + 1,
        agent_visible_message: nextQuestion,
        user_message: '', 
        internal_thoughts: '' 
      };

      setTurns([...currentTurns, nextTurn]);

    } catch (error) {
      console.error(error);
      alert("Ошибка Агента. Пожалуйста, попробуйте снова.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleStop = async () => {
    if (!profile) return;
    setState(InterviewState.GENERATING_FEEDBACK);
    
    const validTurns = turns.filter(t => t.user_message !== '');
    
    try {
      const feedback = await generateFeedback(validTurns, profile);
      setFinalFeedback(feedback);
      setState(InterviewState.FINISHED);
    } catch (error) {
      console.error(error);
      alert("Не удалось сгенерировать отчет.");
      setState(InterviewState.ACTIVE);
    }
  };

  const handleDownloadLogs = () => {
    const validTurns = turns.filter(t => t.user_message !== '');
    
    const feedbackString = finalFeedback ? JSON.stringify(finalFeedback, null, 2) : "No feedback generated";

    const logData: InterviewSession = {
      participant_name: profile?.name || "Candidate", 
      turns: validTurns,
      final_feedback: feedbackString
    };

    const blob = new Blob([JSON.stringify(logData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `interview_log_${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleRestart = () => {
    setState(InterviewState.CONFIG);
    setTurns([]);
    setFinalFeedback(null);
    setCurrentInput('');
  };

  return (
    <div className="min-h-screen bg-black text-gray-100 font-sans selection:bg-emerald-500/30">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-purple-900/20 rounded-full blur-[128px]"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-emerald-900/20 rounded-full blur-[128px]"></div>
      </div>

      <div className="relative z-10 h-screen flex flex-col">
        {state === InterviewState.CONFIG && (
          <ConfigPanel onStart={handleStart} />
        )}

        {state === InterviewState.ACTIVE && (
          <div className="flex-1 p-4 md:p-8 flex flex-col md:flex-row gap-6 h-full overflow-hidden max-w-7xl mx-auto w-full">
            {/* Logs Panel */}
            <div className="w-full md:w-1/3 h-1/3 md:h-full flex flex-col">
                <LogViewer turns={turns} />
            </div>

            {/* Chat Interface */}
            <div className="w-full md:w-2/3 h-2/3 md:h-full flex flex-col">
              <ChatInterface 
                turns={turns}
                isProcessing={isProcessing}
                currentInput={currentInput}
                onInputChange={setCurrentInput}
                onSend={handleSendMessage}
                onStop={handleStop}
              />
            </div>
          </div>
        )}

        {state === InterviewState.GENERATING_FEEDBACK && (
          <div className="flex flex-col items-center justify-center h-full space-y-4">
             <Loader2 className="w-16 h-16 text-emerald-500 animate-spin" />
             <h2 className="text-2xl font-mono text-white animate-pulse">ГЕНЕРАЦИЯ ОТЧЕТА...</h2>
             <p className="text-gray-500">Agent 3 is analyzing logs...</p>
          </div>
        )}

        {state === InterviewState.FINISHED && finalFeedback && (
          <div className="h-full overflow-y-auto custom-scrollbar">
            <FeedbackView 
                data={finalFeedback} 
                onRestart={handleRestart}
                onDownload={handleDownloadLogs}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default App;