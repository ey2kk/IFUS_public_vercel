import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Save, Plus, Trash2, Image as ImageIcon, Upload } from 'lucide-react';
import { TimelineEvent, Choice, Perspective } from '../types';

interface EditorModeProps {
  event: TimelineEvent;
  onSaveEvent: (updatedEvent: TimelineEvent) => void;
  allEvents: TimelineEvent[];
  currentPerspective: Perspective;
}

export default function EditorMode({ event, onSaveEvent, allEvents, currentPerspective }: EditorModeProps) {
  const getInitialBranches = () => {
    if (currentPerspective === '失效率') {
      return event.branches_by_shixiaolv !== undefined ? event.branches_by_shixiaolv : (event.branches || []);
    } else {
      return event.branches_by_wuzhiqin !== undefined ? event.branches_by_wuzhiqin : (event.branches || []);
    }
  };

  const [title, setTitle] = useState(event.title);
  const [mainStory, setMainStory] = useState(event.mainStory);
  const [branches, setBranches] = useState<Choice[]>(getInitialBranches());
  const [image, setImage] = useState(event.image || '');

  useEffect(() => {
    setTitle(event.title);
    setMainStory(event.mainStory);
    setImage(event.image || '');
    setBranches(getInitialBranches());
  }, [event.id, currentPerspective]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddBranch = () => {
    const newBranch: Choice = {
      id: `b-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      text: '',
      reaction: '',
      creatorMood: '',
      points: 20
    };
    setBranches([newBranch, ...branches]);
  };

  const handleUpdateBranch = (index: number, fields: Partial<Choice>) => {
    const updated = [...branches];
    updated[index] = { ...updated[index], ...fields };
    setBranches(updated);
  };

  const handleRemoveBranch = (index: number) => {
    setBranches(branches.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    const updatedEvent: TimelineEvent = {
      ...event,
      title: title.trim() || '未命名事件',
      mainStory: mainStory.trim(),
      image,
    };

    if (currentPerspective === '失效率') {
      updatedEvent.branches_by_shixiaolv = branches;
    } else {
      updatedEvent.branches_by_wuzhiqin = branches;
    }

    onSaveEvent(updatedEvent);
  };

  return (
    <div className="space-y-6">
      {/* Basic info form */}
      <div className="bg-[#FAF8F5] border border-stone-200 rounded-2xl p-6 space-y-4">
        <h4 className="font-bold text-stone-800 text-sm border-b border-stone-200 pb-2">
          <span>编辑主线故事</span>
        </h4>

        {/* Title */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-stone-500">记忆事件主题:</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="记忆名称"
            className="w-full bg-white border border-stone-200 rounded-xl px-4 py-2.5 text-xs font-medium text-stone-800 focus:border-stone-400 outline-none transition-all"
          />
        </div>

        {/* Main Story text */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-stone-500">核心剧情描述:</label>
          <textarea
            value={mainStory}
            onChange={(e) => setMainStory(e.target.value)}
            rows={4}
            placeholder="内容详情..."
            className="w-full bg-white border border-stone-200 rounded-xl p-4 text-xs font-medium text-stone-800 focus:border-stone-400 outline-none transition-all resize-none leading-relaxed"
          />
        </div>

        {/* Memory Photo Upload / URL Paste */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-stone-500 block">配图 (可上传本地照片或粘贴网络连结):</label>
          
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Thumbnail preview */}
            <div className="w-full sm:w-32 h-24 bg-white border border-stone-200 rounded-xl overflow-hidden flex items-center justify-center shrink-0 relative group">
              {image ? (
                <>
                  <img 
                    src={image} 
                    alt="Preview" 
                    className="w-full h-full object-cover"
                  />
                  <button 
                    onClick={() => setImage('')}
                    className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold"
                  >
                    重选配图
                  </button>
                </>
              ) : (
                <div className="w-full h-full bg-gradient-to-tr from-amber-100/30 via-rose-100/30 to-purple-100/30 flex flex-col items-center justify-center text-center p-2 select-none relative overflow-hidden">
                  <span className="text-xs font-black tracking-widest text-[#8c7a6e]/90 font-sans">if? us?</span>
                  <span className="text-[8px] text-stone-400 font-bold uppercase tracking-wider block mt-0.5">未配置</span>
                </div>
              )}
            </div>

            {/* Upload action and inputs */}
            <div className="flex-1 flex flex-col justify-center space-y-2.5">
              <div className="flex flex-wrap gap-2">
                {/* Upload Real File Input */}
                <label className="flex items-center gap-1.5 bg-white hover:bg-stone-100 border border-stone-200 rounded-xl px-4 py-2 text-stone-700 text-xs font-bold cursor-pointer transition-colors shadow-sm">
                  <Upload className="w-3.5 h-3.5 animate-pulse text-stone-500" />
                  <span>上传照片</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="space-y-1 block">
                <input
                  type="text"
                  value={image.startsWith('data:') ? '' : image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="或粘贴任意图片 URL 链接..."
                  className="w-full bg-white border border-stone-200 rounded-xl px-3 py-2 text-[11px] font-medium text-stone-850 focus:border-stone-400 outline-none transition-all"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BRANCHES / INTERACTIVE SELECTIONS */}
      <div className="bg-[#FAF8F5] border border-stone-200 rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-stone-200 pb-3">
          <div className="flex items-center gap-2">
            <div>
              <h4 className="font-bold text-stone-800 text-sm">设计分支剧情</h4>
            </div>
          </div>
          
          <button
            type="button"
            onClick={handleAddBranch}
            className="flex items-center gap-1 bg-stone-800 hover:bg-stone-900 text-white px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            新建支线
          </button>
        </div>

        {/* List of branch options */}
        {branches.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-dashed border-stone-200 text-center flex flex-col items-center justify-center text-stone-400 text-xs">
            <span>暂无支线</span>
          </div>
        ) : (
          <div className="space-y-4">
            {branches.map((b, index) => (
              <motion.div
                key={b.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-stone-200 rounded-2xl p-4 relative"
              >
                {/* Remove button */}
                <button
                  type="button"
                  onClick={() => handleRemoveBranch(index)}
                  className="absolute top-4 right-4 text-stone-300 hover:text-stone-600 transition-colors p-1"
                  title="删除"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  {/* Branch scenario context */}
                  <div className="md:col-span-12 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700">
                      <span className="bg-stone-200 text-stone-700 w-5 h-5 rounded-full flex items-center justify-center text-[10px]">
                        {index + 1}
                      </span>
                      <span>支线场景 (在某个场景下发生的选择):</span>
                    </div>
                    <input
                      type="text"
                      value={b.scenario || ''}
                      onChange={(e) => handleUpdateBranch(index, { scenario: e.target.value })}
                      placeholder="例如：在热闹喧嚣的火车站台 / 在第一场雪落下的阳台边..."
                      className="w-full bg-[#FAF8F5] border border-stone-200 rounded-xl px-4 py-2.5 text-xs font-medium text-stone-850 focus:bg-white focus:border-stone-400 outline-none transition-all"
                    />
                  </div>

                  {/* Branch option text */}
                  <div className="md:col-span-6 space-y-1.5">
                    <div className="text-xs font-bold text-stone-700 flex items-center gap-1">
                      <span>分支决定选项:</span>
                    </div>
                    <input
                      type="text"
                      value={b.text}
                      onChange={(e) => handleUpdateBranch(index, { text: e.target.value })}
                      placeholder="支线选项描述（在此场景下做出的具体决定）"
                      className="w-full bg-[#FAF8F5] border border-stone-200 rounded-xl px-4 py-2 text-xs font-medium text-stone-800 focus:bg-white focus:border-stone-400 outline-none transition-all"
                    />
                  </div>

                  {/* Heartbeat setting */}
                  <div className="md:col-span-6 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                      <span>数值设置:</span>
                      <span className="text-[10px] text-stone-400 font-semibold">(最高可至 ±100)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min="-100"
                        max="100"
                        step="5"
                        value={b.points}
                        onChange={(e) => handleUpdateBranch(index, { points: Number(e.target.value) })}
                        className="flex-1 accent-rose-600 cursor-pointer text-stone-600"
                      />
                      <span className="bg-stone-50 text-stone-850 font-black text-xs px-3 py-1.5 rounded-lg border border-stone-200">
                        {b.points > 0 ? `+${b.points}` : b.points}
                      </span>
                    </div>
                  </div>

                  {/* GameOver option switch */}
                  <div className="md:col-span-12 py-1 text-xs">
                    <label className="inline-flex items-center gap-2 cursor-pointer bg-red-50/50 hover:bg-red-50 border border-red-100 p-2.5 rounded-xl w-full select-none transition-colors">
                      <input
                        type="checkbox"
                        checked={!!b.isGameOver}
                        onChange={(e) => handleUpdateBranch(index, { isGameOver: e.target.checked })}
                        className="w-4 h-4 text-red-600 focus:ring-red-500 border-stone-300 rounded"
                      />
                      <span className="text-[11px] font-bold text-red-700">
                        💀 标记此选项为 GameOver 终局结局 (玩家选择本项后需悔棋，否则后续所有章节冻结解锁)
                      </span>
                    </label>
                  </div>

                  {/* FastSpeed option switch */}
                  <div className="md:col-span-12 py-1 text-xs">
                    <div className="bg-emerald-50/40 hover:bg-emerald-50/70 border border-emerald-100 p-3 rounded-xl w-full transition-colors flex flex-col gap-2">
                      <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={!!b.isFastSpeed}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            handleUpdateBranch(index, { 
                              isFastSpeed: checked,
                              fastSpeedTargetEventId: checked ? (allEvents.find(e => e.id !== event.id)?.id || '') : undefined
                            });
                          }}
                          className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 border-stone-300 rounded"
                        />
                        <span className="text-[11px] font-bold text-emerald-800">
                          ⚡ 标记此选项为 FastSpeed 捷径加速 (选择本项直接一键全开解锁到未来指定回忆节点)
                        </span>
                      </label>

                      {b.isFastSpeed && (
                        <div className="pl-6 space-y-1">
                          <label className="text-[10px] font-bold text-emerald-700 block">选择一键加速解锁的终点回忆节点:</label>
                          <select
                             value={b.fastSpeedTargetEventId || ''}
                             onChange={(e) => handleUpdateBranch(index, { fastSpeedTargetEventId: e.target.value })}
                             className="bg-white border border-emerald-500 rounded-lg p-1.5 text-xs text-stone-700 focus:outline-none w-full max-w-sm font-bold shadow-sm"
                          >
                            <option value="">-- 请选择回忆目的地 --</option>
                            {allEvents
                              .filter(evt => evt.id !== event.id)
                              .map(evt => (
                                <option key={evt.id} value={evt.id}>
                                  [{evt.date}] {evt.title}
                                </option>
                              ))
                            }
                          </select>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Universe Portal option switch */}
                  <div className="md:col-span-12 py-1 text-xs">
                    <div className="bg-purple-50/40 hover:bg-purple-50/70 border border-purple-100 p-3 rounded-xl w-full transition-colors flex flex-col gap-2">
                      <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={!!b.isUniversePortal}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            handleUpdateBranch(index, { 
                              isUniversePortal: checked,
                              portalTimelineId: checked ? (b.portalTimelineId || `univ-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`) : undefined,
                              portalTimelineName: checked ? (b.portalTimelineName || '') : undefined
                            });
                          }}
                          className="w-4 h-4 text-purple-600 focus:ring-purple-500 border-stone-300 rounded"
                        />
                        <span className="text-[11px] font-bold text-purple-800">
                          🌿 标记此选项为【平行时空入口】 (开辟独立的时间线与一系列全新事件)
                        </span>
                      </label>

                      {b.isUniversePortal && (
                        <div className="pl-6 space-y-2">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-purple-700 block">新时空宇宙名称 (平行时空名):</label>
                            <input
                              type="text"
                              required
                              value={b.portalTimelineName || ''}
                              onChange={(e) => handleUpdateBranch(index, { portalTimelineName: e.target.value })}
                              placeholder="例如：交错重合的时空 / 失效率生存线 / 五指琴之幻境..."
                              className="w-full bg-white border border-purple-300 rounded-xl px-3 py-2 text-xs font-semibold text-stone-800 focus:outline-none focus:border-purple-500 shadow-sm"
                            />
                          </div>
                          <p className="text-[9px] text-[#8c7a6e] font-semibold leading-relaxed">
                            注：玩家一旦选中心动该支线，将会一键穿梭并在此新宇宙时间线中其下解锁全新冒险里程碑。
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Creator's actual response or reaction when chosen */}
                  <div className="md:col-span-6 space-y-1.5">
                    <label className="text-[11px] font-bold text-stone-500 block">分支剧情剧情展开:</label>
                    <textarea
                      value={b.reaction}
                      onChange={(e) => handleUpdateBranch(index, { reaction: e.target.value })}
                      rows={2}
                      placeholder="支线选择结果剧情..."
                      className="w-full bg-[#FAF8F5] border border-stone-200 rounded-xl px-3 py-2 text-xs font-medium text-stone-800 focus:bg-white focus:border-stone-400 outline-none transition-all leading-relaxed"
                    />
                  </div>

                  {/* Expected mood definition */}
                  <div className="md:col-span-6 space-y-1.5">
                    <label className="text-[11px] font-bold text-stone-500 block">真实期望:</label>
                    <input
                      type="text"
                      value={b.creatorMood}
                      onChange={(e) => handleUpdateBranch(index, { creatorMood: e.target.value })}
                      placeholder="期望"
                      className="w-full bg-[#FAF8F5] border border-[#d2d2d2] rounded-xl px-3 py-2.5 text-xs font-medium text-stone-800 focus:bg-white focus:border-stone-400 outline-none transition-all"
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Save Action */}
      <div className="flex justify-end pt-4">
        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={handleSave}
          className="bg-stone-800 hover:bg-stone-900 text-white px-8 py-3.5 rounded-2xl text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer"
        >
          保存
        </motion.button>
      </div>
    </div>
  );
}
