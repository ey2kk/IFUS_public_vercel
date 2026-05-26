import React from 'react';
import { motion } from 'motion/react';
import { Trophy, Eye, Download, Upload } from 'lucide-react';
import { LeaderboardStats } from '../types';

interface LeaderboardProps {
  stats: LeaderboardStats;
  onExport: () => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export default function Leaderboard({ stats, onExport, onImport }: LeaderboardProps) {
  const totalScore = stats.shixiaolvScore + stats.wuzhiqinScore;
  const lpPct = totalScore > 0 ? (stats.shixiaolvScore / totalScore) * 100 : 50;
  const wpPct = totalScore > 0 ? (stats.wuzhiqinScore / totalScore) * 100 : 50;

  const getBadge = (player: 'shixiaolv' | 'wuzhiqin') => {
    const score1 = stats.shixiaolvScore;
    const score2 = stats.wuzhiqinScore;
    
    if (score1 === score2) return { text: '共鸣', color: 'bg-stone-200 text-stone-700 font-bold' };
    
    if (player === 'shixiaolv') {
      return score1 > score2 
        ? { text: '领先', color: 'bg-amber-100 text-amber-800 font-bold border border-amber-200' }
        : { text: '守护', color: 'bg-stone-100 text-stone-600 border border-stone-200' };
    } else {
      return score2 > score1 
        ? { text: '领先', color: 'bg-amber-100 text-amber-800 font-bold border border-amber-200' }
        : { text: '守护', color: 'bg-stone-100 text-stone-600 border border-stone-200' };
    }
  };

  return (
    <div className="bg-[#FAF8F5] border border-stone-200 rounded-3xl p-6 shadow-sm transition-all duration-300 hover:shadow-md">
      {/* Title */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-stone-100 rounded-xl text-stone-600">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-stone-800 text-base tracking-tight">Leaderboard</h2>
          </div>
        </div>
      </div>

      {/* Grid of Two Lovers */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {/* 失效率 */}
        <motion.div 
          whileHover={{ y: -1 }}
          className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-col items-center text-center"
        >
          <span className="font-bold text-stone-800 text-sm">失效率</span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full mt-1 mb-3 font-medium ${getBadge('shixiaolv').color}`}>
            {getBadge('shixiaolv').text}
          </span>
          <div className="text-2xl font-black text-stone-700 tracking-tight">
            {stats.shixiaolvScore} <span className="text-xs font-normal text-stone-400">分</span>
          </div>
          <div className="text-[10px] text-stone-400 mt-2 flex items-center gap-1">
            <Eye className="w-3 h-3" /> 已探索百分比: <span className="font-semibold text-stone-600">{stats.shixiaolvExploredPct ?? 0}%</span>
          </div>
        </motion.div>

        {/* 五指琴 */}
        <motion.div 
          whileHover={{ y: -1 }}
          className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-col items-center text-center"
        >
          <span className="font-bold text-stone-800 text-sm">五指琴</span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full mt-1 mb-3 font-medium ${getBadge('wuzhiqin').color}`}>
            {getBadge('wuzhiqin').text}
          </span>
          <div className="text-2xl font-black text-stone-700 tracking-tight">
            {stats.wuzhiqinScore} <span className="text-xs font-normal text-stone-400">分</span>
          </div>
          <div className="text-[10px] text-stone-400 mt-2 flex items-center gap-1">
            <Eye className="w-3 h-3" /> 已探索百分比: <span className="font-semibold text-stone-600">{stats.wuzhiqinExploredPct ?? 0}%</span>
          </div>
        </motion.div>
      </div>

      {/* Comparison Progress Bar */}
      <div className="space-y-2 mb-6">
        <div className="flex justify-between text-xs text-stone-500 px-1 font-medium">
          <span>失效率 ({lpPct.toFixed(0)}%)</span>
          <span>五指琴 ({wpPct.toFixed(0)}%)</span>
        </div>
        <div className="h-2 w-full bg-stone-200 rounded-full overflow-hidden flex">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${lpPct}%` }}
            className="h-full bg-stone-400"
          />
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${wpPct}%` }}
            className="h-full bg-stone-300"
          />
        </div>
      </div>

      {/* Database control section */}
      <div className="pt-4 border-t border-stone-200 flex items-center justify-between gap-3 text-xs text-stone-500">
        <div className="flex flex-col">
          <span className="font-semibold text-stone-700">数据同步</span>
        </div>
        <div className="flex items-center gap-2">
          <motion.button 
            whileTap={{ scale: 0.95 }}
            onClick={onExport}
            className="flex items-center gap-1 bg-white hover:bg-stone-100 border border-stone-200 text-stone-700 px-3 py-1.5 rounded-lg transition-all font-medium cursor-pointer"
            title="导出恋爱数据"
          >
            <Download className="w-3.5 h-3.5" />
            导出
          </motion.button>
          
          <label className="flex items-center gap-1 bg-white hover:bg-stone-100 border border-stone-200 text-stone-700 px-3 py-1.5 rounded-lg transition-all font-medium cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            导入
            <input 
              type="file" 
              accept=".json" 
              onChange={onImport} 
              className="hidden" 
            />
          </label>
        </div>
      </div>
    </div>
  );
}
