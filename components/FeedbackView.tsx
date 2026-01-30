import React from 'react';
import { FeedbackData } from '../types';
import { CheckCircle, XCircle, Award, Target, FileJson, Briefcase } from 'lucide-react';

interface FeedbackViewProps {
  data: FeedbackData;
  onRestart: () => void;
  onDownload: () => void;
}

const FeedbackView: React.FC<FeedbackViewProps> = ({ data, onRestart, onDownload }) => {
  const getRecLabel = (rec: string) => {
    if (!rec) return 'Неизвестно';
    if (rec.includes('Strong')) return 'Однозначно нанимать';
    if (rec === 'Hire') return 'Нанимать';
    return 'Не нанимать';
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8 bg-gray-900 rounded-xl border border-gray-800 shadow-2xl my-8">
      
      {/* Header */}
      <div className="flex flex-col border-b border-gray-800 pb-6">
        <div className="flex items-center gap-2 mb-2">
            <Briefcase className="w-5 h-5 text-blue-400" />
            <h2 className="text-xs font-mono font-bold text-blue-400 uppercase tracking-widest">AGENT 3: HIRING MANAGER REPORT</h2>
        </div>
        <div className="flex justify-between items-start">
            <div>
                <h1 className="text-3xl font-bold text-white mb-2">Вердикт по Кандидату</h1>
                <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                        data.hiringRecommendation?.includes('Strong') ? 'bg-emerald-900 text-emerald-300' :
                        data.hiringRecommendation === 'Hire' ? 'bg-blue-900 text-blue-300' :
                        'bg-red-900 text-red-300'
                    }`}>
                        {getRecLabel(data.hiringRecommendation).toUpperCase()}
                    </span>
                    <span className="text-gray-400 text-sm">Уровень: <span className="text-white font-mono">{data.grade}</span></span>
                    <span className="text-gray-400 text-sm">Score: <span className="text-white font-mono">{data.confidenceScore}/100</span></span>
                </div>
            </div>
            <button onClick={onDownload} className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors border border-gray-700 text-sm">
                <FileJson size={16} />
                <span>JSON LOGS</span>
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Hard Skills */}
        <div className="space-y-4">
            <h3 className="text-lg font-bold text-gray-200 flex items-center gap-2">
                <Target className="text-blue-500" size={20}/> Технический Обзор
            </h3>
            
            <div className="bg-black/20 rounded-lg p-4 border border-gray-800">
                <h4 className="text-sm font-bold text-emerald-500 mb-2 flex items-center gap-2">
                    <CheckCircle size={14}/> Подтверждено
                </h4>
                <ul className="list-disc list-inside text-gray-300 text-sm space-y-1 ml-1">
                    {data.confirmedSkills?.map((s, i) => <li key={i}>{s}</li>)}
                    {(!data.confirmedSkills || data.confirmedSkills.length === 0) && <li className="text-gray-600 italic">Нет данных.</li>}
                </ul>
            </div>

            <div className="bg-black/20 rounded-lg p-4 border border-gray-800">
                <h4 className="text-sm font-bold text-red-500 mb-2 flex items-center gap-2">
                    <XCircle size={14}/> Проблемные зоны
                </h4>
                <div className="space-y-3">
                    {data.knowledgeGaps?.map((gap, i) => (
                        <div key={i} className="text-sm">
                            <div className="text-red-300 font-medium">• {gap.topic}</div>
                            <div className="text-gray-500 text-xs mt-1 pl-3 border-l border-gray-700">
                                {gap.correctAnswer}
                            </div>
                        </div>
                    ))}
                    {(!data.knowledgeGaps || data.knowledgeGaps.length === 0) && <span className="text-gray-600 italic text-sm">Пробелов не обнаружено.</span>}
                </div>
            </div>
        </div>

        {/* Soft Skills & Roadmap */}
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-bold text-gray-200 flex items-center gap-2 mb-4">
                    <Award className="text-purple-500" size={20}/> Soft Skills Analysis
                </h3>
                <div className="grid grid-cols-1 gap-3">
                    <div className="bg-gray-800/40 p-3 rounded border border-gray-700 flex justify-between items-center">
                        <span className="text-xs text-gray-400 uppercase tracking-wider">Clarity</span>
                        <span className="text-sm text-gray-200 font-medium text-right">{data.softSkills?.clarity || "N/A"}</span>
                    </div>
                    <div className="bg-gray-800/40 p-3 rounded border border-gray-700 flex justify-between items-center">
                        <span className="text-xs text-gray-400 uppercase tracking-wider">Honesty</span>
                        <span className={`text-sm font-bold text-right ${data.softSkills?.honesty?.toLowerCase().includes('false') || data.softSkills?.honesty?.toLowerCase().includes('lie') ? 'text-red-400' : 'text-emerald-400'}`}>
                            {data.softSkills?.honesty || "N/A"}
                        </span>
                    </div>
                    <div className="bg-gray-800/40 p-3 rounded border border-gray-700 flex justify-between items-center">
                        <span className="text-xs text-gray-400 uppercase tracking-wider">Engagement</span>
                        <span className="text-sm text-gray-200 font-medium text-right">{data.softSkills?.engagement || "N/A"}</span>
                    </div>
                </div>
            </div>

            <div>
                 <h3 className="text-lg font-bold text-gray-200 flex items-center gap-2 mb-3">
                    Рекомендации по развитию
                </h3>
                <div className="bg-emerald-900/10 border border-emerald-900/30 rounded-lg p-4">
                    <ul className="space-y-2">
                        {data.roadmap?.map((step, i) => (
                             <li key={i} className="flex gap-2 text-sm text-emerald-200/80">
                                <span className="font-mono text-emerald-500">{i + 1}.</span>
                                {step}
                             </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
      </div>

      <div className="flex justify-center pt-6">
        <button 
            onClick={onRestart}
            className="px-8 py-3 bg-white text-black font-bold rounded hover:bg-gray-200 transition-colors"
        >
            Начать Новое Интервью
        </button>
      </div>
    </div>
  );
};

export default FeedbackView;