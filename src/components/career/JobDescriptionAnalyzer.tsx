import React, { useState } from 'react';
import { motion } from 'motion/react';
import { FileSearch, Sparkles, CheckCircle2, AlertCircle, HelpCircle, ArrowRight, RefreshCw, Copy, Check } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import { SAMPLE_JOB_DESCRIPTIONS } from './careerConstants';
import { AIService } from '../../services/aiService';

interface JobDescriptionAnalyzerProps {
  userSkills: string[];
  targetRole: string;
  isDarkMode: boolean;
  demoMode: boolean;
  onAddSkillToPlan: (skill: string) => void;
}

export const JobDescriptionAnalyzer: React.FC<JobDescriptionAnalyzerProps> = ({
  userSkills,
  targetRole,
  isDarkMode,
  demoMode,
  onAddSkillToPlan
}) => {
  const [jobText, setJobText] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const [analysisResult, setAnalysisResult] = useState<{
    matchScore: number;
    strongMatches: string[];
    partialMatches: string[];
    missingSkills: string[];
    shouldIApply: 'Recommended' | 'Apply with Prep' | 'Skill Gap Too High';
    recommendationReason: string;
    highPriorityKeywords: string[];
  } | null>(null);

  const handleAnalyzeJD = async () => {
    if (!jobText.trim()) return;
    setIsAnalyzing(true);
    setAnalysisError('');
    setAnalysisResult(null);

    try {
      const apiKey = AIService.getApiKey();
      if (!AIService.isConfigured()) throw new Error('AI is not configured. Add your Gemini API key in Profile.');
      if (demoMode) throw new Error('Demo mode is enabled. Turn it off to run a real job description analysis.');

      {
        const ai = new GoogleGenAI({ apiKey });
        const prompt = `You are CareerPilot AI's Job Description Matcher.
Candidate Skills: ${userSkills.join(', ')}
Candidate Target Role: ${targetRole}

Analyze this Job Description:
Title: ${jobTitle || 'Software Engineer'}
Company: ${companyName || 'Tech Company'}
Text:
${jobText}

Provide JSON with:
{
  "matchScore": number (0-100),
  "strongMatches": string[],
  "partialMatches": string[],
  "missingSkills": string[],
  "shouldIApply": "Recommended" | "Apply with Prep" | "Skill Gap Too High",
  "recommendationReason": string,
  "highPriorityKeywords": string[]
}`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: { responseMimeType: 'application/json' }
        });

        const parsed = JSON.parse(response.text || '{}');
        setAnalysisResult(parsed);
      }
    } catch (err) {
      console.error('Job description analysis failed:', err);
      setAnalysisError(err instanceof Error ? err.message : 'Analysis failed. Check your API key and connection, then retry.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLoadSample = (sample: typeof SAMPLE_JOB_DESCRIPTIONS[0]) => {
    setJobTitle(sample.title);
    setCompanyName(sample.company);
    setJobText(sample.text);
  };

  return (
    <div className="space-y-3.5 text-xs">
      {/* Container Card */}
      <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl space-y-3 shadow-md">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
              <FileSearch className="w-3.5 h-3.5 text-indigo-400" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white">Job Description Matcher</h3>
              <p className="text-[10px] text-slate-400">Scan real job postings & check exact skill alignment</p>
            </div>
          </div>
          <span className="text-[9px] bg-indigo-500/20 text-indigo-300 font-mono px-2 py-0.5 rounded-full font-bold">
            Role Alignment
          </span>
        </div>

        {/* Preset Sample JDs */}
        <div>
          <span className="text-[9px] font-bold text-slate-400 block mb-1">Quick Sample Postings:</span>
          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {SAMPLE_JOB_DESCRIPTIONS.map((sample, idx) => (
              <button
                key={idx}
                onClick={() => handleLoadSample(sample)}
                className="text-[9px] bg-slate-950 hover:bg-slate-850 border border-slate-800 hover:border-indigo-500/40 text-slate-300 px-2.5 py-1 rounded-xl whitespace-nowrap transition flex items-center gap-1"
              >
                <span>🏢</span> {sample.company} ({sample.role})
              </button>
            ))}
          </div>
        </div>

        {/* Input Fields */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[9px] font-bold text-slate-400 block mb-1">Company Name</label>
            <input
              type="text"
              value={companyName}
              onChange={e => setCompanyName(e.target.value)}
              placeholder="e.g. Google, Stripe"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="text-[9px] font-bold text-slate-400 block mb-1">Job Title</label>
            <input
              type="text"
              value={jobTitle}
              onChange={e => setJobTitle(e.target.value)}
              placeholder="e.g. ML Engineering Intern"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="text-[9px] font-bold text-slate-400 block mb-1">Job Description Requirements Text:</label>
          <textarea
            rows={5}
            value={jobText}
            onChange={e => setJobText(e.target.value)}
            placeholder="Paste raw Job Description requirements, qualifications, and responsibilities here..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-indigo-500 font-mono"
          />
        </div>

        {/* Action Button */}
        <button
          onClick={handleAnalyzeJD}
          disabled={isAnalyzing || !jobText.trim()}
          className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/30 transition active:scale-95 disabled:opacity-50"
        >
          {isAnalyzing ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Cross-Referencing Requirements...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Evaluate Alignment & Match Score</span>
            </>
          )}
        </button>
      </div>

      {/* Analysis Results View */}
      {analysisResult && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl space-y-3 shadow-md"
        >
          {/* Match Score & Verdict Header */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div>
              <span className="text-[9px] font-mono uppercase text-indigo-400 font-bold">Evaluation Verdict</span>
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                Should You Apply?
              </h4>
            </div>
            <div className="text-right">
              <span className="text-lg font-black text-emerald-400 font-mono">
                {analysisResult.matchScore}% Match
              </span>
              <span className={`text-[9px] font-bold block px-2 py-0.5 rounded-full border ${
                analysisResult.shouldIApply === 'Recommended' 
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' 
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              }`}>
                {analysisResult.shouldIApply}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-slate-300 bg-slate-950 p-2.5 rounded-xl border border-slate-800 leading-relaxed">
            {analysisResult.recommendationReason}
          </p>

          {/* Breakdown: Strong Matches vs Missing */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            
            {/* Strong Matches */}
            <div className="bg-slate-950 p-2.5 rounded-xl border border-emerald-500/30 space-y-1.5">
              <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Strong Matches ({analysisResult.strongMatches.length})
              </span>
              <div className="flex flex-wrap gap-1">
                {analysisResult.strongMatches.map((sm, i) => (
                  <span key={i} className="text-[9px] bg-emerald-950/60 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded font-mono">
                    ✓ {sm}
                  </span>
                ))}
              </div>
            </div>

            {/* Missing Skills */}
            <div className="bg-slate-950 p-2.5 rounded-xl border border-rose-500/30 space-y-1.5">
              <span className="text-[10px] font-bold text-rose-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Missing in Profile ({analysisResult.missingSkills.length})
              </span>
              <div className="flex flex-wrap gap-1">
                {analysisResult.missingSkills.map((ms, i) => (
                  <span key={i} className="text-[9px] bg-rose-950/60 text-rose-300 border border-rose-500/30 px-1.5 py-0.5 rounded font-mono">
                    ▲ {ms}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* High Priority Keywords for Resume */}
          <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 space-y-1.5">
            <span className="text-[10px] font-bold text-indigo-300 font-mono">
              KEYWORDS TO INCLUDE IN RESUME:
            </span>
            <div className="flex flex-wrap gap-1">
              {analysisResult.highPriorityKeywords.map((kw, i) => (
                <span key={i} className="text-[9px] bg-indigo-950/50 text-indigo-200 border border-indigo-500/30 px-2 py-0.5 rounded-md font-mono">
                  {kw}
                </span>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};
