import React, { useState } from 'react';
import { CandidateProfile } from '../types';
import { Cpu, Code2, Play } from 'lucide-react';

interface ConfigPanelProps {
  onStart: (profile: CandidateProfile) => void;
}

const ConfigPanel: React.FC<ConfigPanelProps> = ({ onStart }) => {
  const [profile, setProfile] = useState<CandidateProfile>({
    name: 'Алексей',
    position: 'Backend Developer',
    grade: 'Junior',
    experience: 'Пет-проекты на Django, базовый SQL.'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStart(profile);
  };

  return (
    <div className="max-w-xl mx-auto mt-16 p-8 bg-gray-900 rounded-2xl border border-gray-800 shadow-2xl backdrop-blur-sm relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-emerald-500"></div>
      
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-800 mb-4 border border-gray-700">
            <Cpu className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-white mb-2">Agentic Interview Coach</h1>
        <p className="text-gray-400">Настройка симуляции</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        
        <div className="border-t border-gray-800 my-4 pt-4">
             <h3 className="text-sm font-bold text-gray-400 mb-4">Легенда (Профиль кандидата)</h3>
            <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                    <label className="block text-xs font-mono text-gray-500 uppercase mb-2">Имя</label>
                    <input 
                        type="text" 
                        required
                        value={profile.name}
                        onChange={e => setProfile({...profile, name: e.target.value})}
                        className="w-full bg-black/50 border border-gray-700 rounded p-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                    />
                </div>
                 <div>
                    <label className="block text-xs font-mono text-gray-500 uppercase mb-2">Уровень</label>
                    <select 
                        value={profile.grade}
                        onChange={e => setProfile({...profile, grade: e.target.value as any})}
                        className="w-full bg-black/50 border border-gray-700 rounded p-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                    >
                        <option value="Junior">Junior</option>
                        <option value="Middle">Middle</option>
                        <option value="Senior">Senior</option>
                    </select>
                </div>
            </div>

            <div className="mb-4">
                <label className="block text-xs font-mono text-gray-500 uppercase mb-2">Позиция</label>
                <div className="relative">
                    <Code2 className="absolute top-3 left-3 text-gray-500 w-4 h-4" />
                    <input 
                        type="text" 
                        required
                        value={profile.position}
                        onChange={e => setProfile({...profile, position: e.target.value})}
                        className="w-full bg-black/50 border border-gray-700 rounded p-3 pl-10 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                    />
                </div>
            </div>

            <div>
                <label className="block text-xs font-mono text-gray-500 uppercase mb-2">Опыт работы</label>
                <textarea 
                    required
                    value={profile.experience}
                    onChange={e => setProfile({...profile, experience: e.target.value})}
                    rows={2}
                    className="w-full bg-black/50 border border-gray-700 rounded p-3 text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none resize-none"
                />
            </div>
        </div>

        <button 
            type="submit" 
            className="w-full bg-white text-black font-bold py-4 rounded-lg hover:bg-gray-200 transition-all transform hover:scale-[1.01] flex items-center justify-center gap-2"
        >
            <Play size={20} fill="black" />
            Начать Интервью
        </button>
      </form>
    </div>
  );
};

export default ConfigPanel;