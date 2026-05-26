import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, Gamepad2, Award } from 'lucide-react';
import { TimelineEvent, Choice, Perspective } from '../types';

interface PlayerModeProps {
  event: TimelineEvent;
  playedChoiceId: string | null;
  onSelectOption: (choice: Choice) => void;
  onResetSelection: () => void;
  currentPerspective: Perspective;
}

export default function PlayerMode({ event, playedChoiceId, onSelectOption, onResetSelection, currentPerspective }: PlayerModeProps) {
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(playedChoiceId);

  useEffect(() => {
    setSelectedChoiceId(playedChoiceId);
  }, [playedChoiceId, event.id]);

  const activeBranches = (() => {
    if (currentPerspective === '失效率') {
      return event.branches_by_wuzhiqin !== undefined ? event.branches_by_wuzhiqin : (event.branches || []);
    } else {
      return event.branches_by_shixiaolv !== undefined ? event.branches_by_shixiaolv : (event.branches || []);
    }
  })();

  const handleSelect = (choice: Choice, e: React.MouseEvent) => {
    if (selectedChoiceId) return;
    setSelectedChoiceId(choice.id);
    onSelectOption(choice);
  };

  const selectedChoice = activeBranches.find((b) => b.id === selectedChoiceId);

  return (
    <div className="space-y-6 relative overflow-hidden">
      <div className="bg-[#FAF8F5] border border-stone-200 rounded-3xl p-6 relative">
        <div className="flex items-center gap-2 border-b border-stone-200 pb-3 mb-6">
          <div className="p-2 bg-stone-800 text-white rounded-xl">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-stone-800 text-base">IF？</h4>
          </div>
        </div>

        {activeBranches.length === 0 ? (
          <div className="text-center py-12 px-6 flex flex-col items-center justify-center bg-white rounded-2xl border border-dashed border-stone-200">
            <h5 className="font-bold text-stone-700 text-sm mb-1">无支线选项</h5>
            <p className="text-xs text-stone-400 max-w-xs leading-relaxed">
              编辑模式下可以新增支线内容。
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-3">
              {activeBranches.map((b) => {
                const isSelected = selectedChoiceId === b.id;
                const isAnySelected = selectedChoiceId !== null;

                return (
                  <div key={b.id} className="space-y-1.5">
                    {b.scenario && (
                      <div className="text-[10px] text-[#8c7a6e] font-bold bg-[#FAF8F5] border border-stone-200 px-3 py-1 rounded-lg w-max max-w-full font-sans select-none shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
                        🎬 场景：{b.scenario}
                      </div>
                    )}
                    <motion.button
                      disabled={isAnySelected}
                      onClick={(e) => handleSelect(b, e)}
                      whileHover={!isAnySelected ? { scale: 1.01, x: 4 } : {}}
                      whileTap={!isAnySelected ? { scale: 0.99 } : {}}
                      className={`w-full text-left p-4 rounded-2xl border transition-all relative flex items-center justify-between font-medium text-xs cursor-pointer ${
                        isSelected
                          ? 'bg-stone-800 border-stone-950 text-white shadow'
                          : isAnySelected
                          ? 'bg-[#FAF8F5] border-stone-200 text-stone-400 opacity-50 cursor-not-allowed'
                          : 'bg-white hover:bg-stone-50 border-stone-200 text-stone-700'
                      }`}
                    >
                      <div className="flex items-center gap-3 pr-4">
                        <span>{b.text || '无内容'}</span>
                      </div>
                      <div>
                        {isSelected ? (
                          <span className="text-xs text-white">选中</span>
                        ) : (
                          <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
                        )}
                      </div>
                    </motion.button>
                  </div>
                );
              })}
            </div>

            <AnimatePresence>
              {selectedChoice && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="bg-white border border-stone-200 rounded-2xl p-5 mt-4 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                    <span className="text-xs font-bold text-stone-800 flex items-center gap-1">
                      <Award className="w-4 h-4" /> 支线结果
                    </span>
                    <span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${selectedChoice.isGameOver ? 'bg-red-100 text-red-700' : 'bg-stone-100 text-stone-700'}`}>
                      {selectedChoice.isGameOver ? '💀 GAME OVER' : `数值: ${selectedChoice.points > 0 ? '+' : ''}${selectedChoice.points}`}
                    </span>
                  </div>

                  {selectedChoice.isGameOver && (
                    <div className="bg-red-50/80 border border-red-200/60 rounded-xl p-3.5 space-y-1">
                      <h5 className="font-extrabold text-red-800 text-xs flex items-center gap-1.5">
                        <span>💀 陷入致命抉择 (GameOver)</span>
                      </h5>
                      <p className="text-[11px] font-semibold text-red-700 leading-relaxed">
                        该决定锁死了未来的故事线。你需要撤销该选择以解锁后续的剧情！
                      </p>
                    </div>
                  )}

                  {selectedChoice.isUniversePortal && (
                    <div className="bg-purple-100/50 border border-purple-200 rounded-xl p-3.5 space-y-1">
                      <h5 className="font-extrabold text-purple-800 text-xs flex items-center gap-1.5">
                        <span>🌿 解锁平行时空星门</span>
                      </h5>
                      <p className="text-[11px] font-semibold text-purple-750 leading-relaxed">
                        当前决定拨动了因果规律，成功解锁了全新平行世界线: 
                        <strong className="text-purple-900 ml-1">「 {selectedChoice.portalTimelineName} 」</strong>！
                      </p>
                    </div>
                  )}

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-stone-400 block tracking-tight">
                      支线剧情:
                    </span>
                    <p className="text-xs text-stone-700 font-medium leading-relaxed bg-[#FAF8F5] p-3 rounded-xl border border-stone-200">
                      {selectedChoice.reaction || '无期望内容'}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-stone-400 block tracking-tight">
                      期望:
                    </span>
                    <p className="text-xs text-stone-700 font-semibold bg-[#FAF8F5] p-3 rounded-xl border border-stone-200">
                      {selectedChoice.creatorMood || '无'}
                    </p>
                  </div>

                  <div className="flex justify-end pt-2 border-t border-stone-200">
                    <button
                      onClick={onResetSelection}
                      className="text-[10px] bg-white border border-stone-200 text-stone-500 hover:text-stone-800 hover:bg-stone-50 px-3 py-1.5 rounded-lg transition-colors font-bold cursor-pointer"
                    >
                      重新选择
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
