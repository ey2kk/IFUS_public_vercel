import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Calendar, Eye, MessageCircle, GitFork, Trash2, Lock } from 'lucide-react';
import { TimelineEvent } from '../types';

interface TimelineProps {
  events: TimelineEvent[];
  selectedEventId: string | null;
  onSelectEvent: (id: string) => void;
  onAddEvent: (date: string, title: string, mainStory: string) => void;
  onDeleteEvent: (id: string, e: React.MouseEvent) => void;
  lockedEventIds: Set<string>;
  gameMode: 'if' | 'us';
  onSetGameMode: (mode: 'if' | 'us') => void;
}

export default function TimelineView({ 
  events, 
  selectedEventId, 
  onSelectEvent, 
  onAddEvent, 
  onDeleteEvent, 
  lockedEventIds,
  gameMode,
  onSetGameMode
}: TimelineProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [date, setDate] = useState('');
  const [title, setTitle] = useState('');
  const [story, setStory] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !title) return;
    onAddEvent(date, title, story);
    setDate('');
    setTitle('');
    setStory('');
    setShowAddForm(false);
  };

  const sortedEvents = [...events].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <div className="space-y-6">
      {/* Mode Switcher inside the timeline list view */}
      <div className="bg-[#FAF8F5] border border-stone-200/80 p-3 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
        <div className="text-left">
          <span className="text-[10px] font-black text-[#8C7A6E] tracking-widest uppercase block mb-0.5">时空观测模式 / Mode Select</span>
          <p className="text-[11px] text-stone-500 font-semibold leading-normal">
            {gameMode === 'us' 
              ? '✨ US模式下需循序依次攻略心动回忆解锁' 
              : '🛠️ IF模式下全关卡开放点入，可随意编辑双方剧情'}
          </p>
        </div>
        <div className="flex bg-stone-200/80 p-0.5 rounded-xl border border-stone-300 shadow-inner w-full sm:w-auto">
          <button
            type="button"
            onClick={() => onSetGameMode('us')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg text-[11px] font-extrabold transition-all duration-300 cursor-pointer select-none ${
              gameMode === 'us'
                ? 'bg-stone-800 text-white shadow'
                : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            US：游玩模式
          </button>
          <button
            type="button"
            onClick={() => onSetGameMode('if')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg text-[11px] font-extrabold transition-all duration-300 cursor-pointer select-none ${
              gameMode === 'if'
                ? 'bg-stone-800 text-white shadow'
                : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            IF：编辑模式
          </button>
        </div>
      </div>

      {/* Timeline Header area */}
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-stone-800 text-base flex items-center gap-2">
          <Calendar className="w-5 h-5 text-stone-600" />
          <span>TimeLine</span>
        </h3>
        
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200 px-3 py-1.5 rounded-full text-xs font-bold transition-all duration-300 transform hover:scale-105 active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showAddForm ? '收起' : '新建'}</span>
        </button>
      </div>

      {/* Add new event card */}
      <AnimatePresence>
        {showAddForm && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleSubmit}
            className="bg-[#FAF8F5] border border-stone-200 rounded-2xl p-5 space-y-4 overflow-hidden"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-stone-500 mb-1">选择日期:</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-white border border-stone-200 text-xs text-stone-700 p-2.5 rounded-xl cursor-text focus:border-stone-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-500 mb-1">标题:</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="如：特别的纪念日"
                  className="w-full bg-white border border-stone-200 text-xs text-stone-700 p-2.5 rounded-xl focus:border-stone-400 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-stone-500 mb-1">主线梗概:</label>
              <textarea
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="记录内容"
                rows={2}
                className="w-full bg-white border border-stone-200 text-xs text-stone-700 p-3 rounded-xl focus:border-stone-400 outline-none resize-none"
              />
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="bg-stone-800 hover:bg-stone-900 text-white font-bold text-xs p-2.5 px-6 rounded-xl cursor-pointer transition-all"
              >
                保存
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Visual Timeline Nodes */}
      <div className="relative pl-6 border-l-2 border-stone-200 space-y-4">
        {sortedEvents.length === 0 ? (
          <div className="text-center py-10 text-stone-400 text-xs font-semibold">
            暂无纪念，请新建
          </div>
        ) : (
          sortedEvents.map((evt) => {
            const isSelected = selectedEventId === evt.id;
            const isLocked = lockedEventIds.has(evt.id);

            return (
              <motion.div
                key={evt.id}
                whileHover={!isLocked ? { scale: 1.02, x: 4 } : {}}
                whileTap={!isLocked ? { scale: 0.99 } : {}}
                transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                onClick={() => onSelectEvent(evt.id)}
                className={`relative p-4 rounded-2xl border transition-all duration-300 cursor-pointer ${
                  isLocked
                    ? 'bg-stone-100/75 border-stone-200 opacity-60'
                    : isSelected
                    ? 'bg-amber-50/50 border-amber-300 shadow-md ring-1 ring-amber-100'
                    : 'bg-white hover:bg-[#FFFDF4]/40 hover:border-amber-200 border-stone-200 text-stone-700 shadow-sm'
                }`}
              >
                {/* Visual timeline circle node */}
                <div
                  className={`absolute -left-[31px] top-6 w-3.5 h-3.5 rounded-full border-2 transition-all duration-300 ${
                    isLocked
                      ? 'bg-stone-300 border-stone-200 scale-90'
                      : isSelected
                      ? 'bg-amber-600 border-amber-200 scale-125 ring-4 ring-amber-100'
                      : 'bg-[#FCF9F2] border-amber-250'
                  }`}
                />

                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {/* Date Tag */}
                    <div className="text-[10px] font-bold text-stone-500 tracking-widest flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-stone-400" />
                      <span>{evt.date}</span>
                      {isLocked && (
                        <span className="ml-2 px-1.5 py-0.5 rounded-md bg-stone-200 text-stone-600 text-[8px] font-extrabold flex items-center gap-0.5">
                          <Lock className="w-2.5 h-2.5" /> 已锁定
                        </span>
                      )}
                    </div>

                    {/* Title */}
                    <h4 className="font-bold text-stone-850 text-sm mt-1 mb-1.5 flex items-center gap-1.5 truncate">
                      {isLocked && <Lock className="w-3.5 h-3.5 text-stone-400 shrink-0" />}
                      <span className={isLocked ? 'text-stone-400 font-semibold' : 'text-stone-850'}>
                        {evt.title}
                      </span>
                    </h4>

                    {/* Snippet of Main Story */}
                    <p className={`text-xs leading-relaxed font-semibold line-clamp-1 truncate w-full ${isLocked ? 'text-stone-400' : 'text-stone-600'}`}>
                      {isLocked ? '🔒 完成上一时间线选项解锁此回忆 🔒' : (evt.mainStory || '暂无内容')}
                    </p>

                    {/* Meta Indicators */}
                    <div className="flex items-center gap-3 mt-3 text-[10px] text-stone-400 font-bold">
                      <span className="flex items-center gap-1">
                        <GitFork className="w-3.5 h-3.5 text-stone-400" />
                        <span>支线: {evt.branches?.length || 0}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageCircle className="w-3.5 h-3.5 text-stone-400" />
                        <span>便利贴: {evt.stickyNotes?.length || 0}</span>
                      </span>
                    </div>
                  </div>

                  {/* Actions (Delete button) */}
                  <button
                    onClick={(e) => onDeleteEvent(evt.id, e)}
                    className="text-stone-300 hover:text-red-500 hover:bg-stone-100 p-1 rounded-lg transition-colors z-20 cursor-pointer"
                    title="删除"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
