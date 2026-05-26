import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { StickyNote, Send, Trash2, Camera, X } from 'lucide-react';
import { StickyNote as StickyNoteType, Perspective } from '../types';

interface StickyNotesProps {
  notes: StickyNoteType[];
  currentPerspective: Perspective;
  onAddNote: (content: string, color: string, image?: string) => void;
  onDeleteNote: (id: string) => void;
}

const COLORS = [
  { name: '浪漫砂黄', bg: 'bg-amber-100/95 hover:bg-amber-150 text-stone-950 border-amber-300/70 shadow-sm' },
  { name: '甜蜜草莓', bg: 'bg-rose-100/95 hover:bg-rose-150 text-stone-950 border-rose-300/70 shadow-sm' },
  { name: '清新薄荷', bg: 'bg-emerald-100/95 hover:bg-emerald-150 text-stone-950 border-emerald-300/70 shadow-sm' },
  { name: '风信子紫', bg: 'bg-purple-100/95 hover:bg-purple-150 text-stone-950 border-purple-300/70 shadow-sm' },
  { name: '晴空湛蓝', bg: 'bg-sky-100/95 hover:bg-sky-150 text-stone-950 border-sky-300/70 shadow-sm' },
  { name: '日落暖橙', bg: 'bg-orange-100/95 hover:bg-orange-150 text-stone-950 border-orange-300/70 shadow-sm' },
];

export default function StickyNotes({ notes, currentPerspective, onAddNote, onDeleteNote }: StickyNotesProps) {
  const [newContent, setNewContent] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLORS[0].bg);
  const [notePhoto, setNotePhoto] = useState<string>('');

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNotePhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim() && !notePhoto) return;
    if (!currentPerspective) return;
    onAddNote(newContent, selectedColor, notePhoto || undefined);
    setNewContent('');
    setNotePhoto('');
  };

  const getRotation = (id: string) => {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    const deg = (hash % 6) - 3; // Rotates between -3deg and +3deg
    return `rotate(${deg}deg)`;
  };

  return (
    <div className="mt-8 border-t border-stone-250 pt-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <StickyNote className="w-5 h-5 text-stone-600" />
          <h3 className="font-bold text-stone-800 text-base">留言板</h3>
          <span className="text-[10px] bg-stone-150 text-stone-700 px-2 py-0.5 rounded-full font-semibold">
            {notes.length} 条留言
          </span>
        </div>
        {!currentPerspective && (
          <span className="text-xs text-stone-400 font-medium">切换视角，写下你们的私房话</span>
        )}
      </div>

      {notes.length === 0 ? (
        <div className="bg-stone-50 rounded-2xl p-8 border border-dashed border-stone-205 text-center text-stone-400 text-xs font-medium">
          暂无留言。快来这里留下属于你们的悄悄话吧！
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 mb-8">
          <AnimatePresence initial={false}>
            {notes.map((note) => {
              const hasImage = !!note.image;
              return (
                <motion.div
                  key={note.id}
                  initial={{ scale: 0.9, opacity: 0, y: 15 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  whileHover={{ scale: 1.03, zIndex: 10, y: -4 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 20 }}
                  style={{ transform: getRotation(note.id) }}
                  className={`p-4 rounded-xl shadow-md border flex flex-col justify-between min-h-[170px] relative group transition-all ${note.color}`}
                >
                  {/* Polaroid tape sticker overlay */}
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-14 h-6 bg-amber-100/75 border border-amber-200/50 shadow-sm opacity-90 rotate-[2deg] flex items-center justify-center">
                    <span className="text-[7px] text-amber-800 font-mono scale-90 tracking-tighter opacity-80 select-none">
                      ★ SWEET
                    </span>
                  </div>

                  <div className="pt-3 space-y-3">
                    {/* Polaroid Photo Frame if photo attached */}
                    {hasImage && (
                      <div className="bg-white p-1.5 pb-4 shadow-sm border border-stone-200/60 rounded-sm transform rotate-[-1deg] overflow-hidden">
                        <img 
                          src={note.image} 
                          alt="Polaroid Memory" 
                          className="w-full aspect-[4/3] object-cover rounded-xs"
                        />
                        <div className="text-[7px] text-center text-stone-400 mt-1 font-mono tracking-widest scale-90">
                          MEMORY SHOT
                        </div>
                      </div>
                    )}

                    {/* Memory message text */}
                    <div className="text-xs sm:text-sm leading-relaxed text-zinc-950 break-words font-extrabold px-1">
                      {note.content || '🐾 (留白纸条)'}
                    </div>
                  </div>

                  {/* Note Footer */}
                  <div className="mt-4 pt-2 border-t border-black/5 flex justify-between items-end text-[9px] text-stone-700 font-medium">
                    <div>
                      <span className="font-black text-stone-900 mr-1 text-[10.5px]">
                        {note.author}
                      </span>
                      <span className="font-mono text-stone-800 font-bold">{note.timestamp.split(' ')[1] || note.timestamp}</span>
                    </div>
                    
                    {currentPerspective === note.author && (
                      <button
                        onClick={() => onDeleteNote(note.id)}
                        className="text-stone-400 hover:text-red-600 hover:bg-stone-100 p-1 rounded-md transition-colors cursor-pointer"
                        title="撕碎这张便签"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {currentPerspective && (
        <form onSubmit={handleSubmit} className="bg-[#FAF8F5] border border-stone-200 rounded-3xl p-5 space-y-4 shadow-inner">
          <div className="text-xs font-bold text-stone-700 flex items-center justify-between">
            <div className="flex items-center gap-1">
              <span>在便签板以</span>
              <span className="bg-stone-800 text-white rounded-lg px-2.5 py-0.5 text-[10px] font-black tracking-wider">
                {currentPerspective}
              </span>
              <span>身份贴留言:</span>
            </div>
          </div>

          <div className="space-y-3">
            {/* Direct Thumbnail Preview for photo uploader */}
            {notePhoto && (
              <div className="relative w-36 bg-white p-2 border border-stone-200 rounded-xl shadow-sm group">
                <img 
                  src={notePhoto} 
                  alt="Draft Snapshot" 
                  className="w-full h-24 object-cover rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => setNotePhoto('')}
                  className="absolute -top-1.5 -right-1.5 bg-stone-850 hover:bg-stone-950 text-white rounded-full p-1 shadow transition-transform hover:scale-110"
                  title="撤销此前图片"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="捎上悄悄话 (支持搭配右侧按钮上传照片)"
                maxLength={100}
                id="sticky-input"
                className="flex-1 bg-white border border-stone-200 focus:border-stone-400 outline-none rounded-xl px-4 py-3 text-xs transition-all text-stone-800 placeholder-stone-400 font-semibold"
              />

              <div className="flex items-center gap-2 shrink-0">
                {/* Upload attachment photo triggers */}
                <label className="bg-white hover:bg-stone-50 border border-stone-200 text-stone-600 rounded-xl p-3 flex items-center justify-center cursor-pointer transition-all active:scale-95 text-xs font-extrabold gap-1.5" title="附上拍立得小彩照">
                  <Camera className="w-4 h-4 text-stone-500" />
                  <span>选照片</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>

                <button
                  type="submit"
                  className="bg-stone-850 hover:bg-stone-900 text-white p-3 px-6 rounded-xl flex items-center gap-1.5 transition-all text-xs font-bold active:scale-95 cursor-pointer shadow-sm"
                >
                  <Send className="w-3.5 h-3.5" />
                  贴纸条
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1.5">
            <span className="text-[10px] text-stone-400 font-bold block">
              纸条底色:
            </span>
            <div className="flex items-center gap-2">
              {COLORS.map((c) => (
                <button
                  type="button"
                  key={c.name}
                  onClick={() => setSelectedColor(c.bg)}
                  className={`w-5 h-5 rounded-full border transition-all duration-300 cursor-pointer ${c.bg.split(' ')[0]} ${
                    selectedColor === c.bg ? 'scale-125 ring-2 ring-stone-400 shadow-sm' : 'scale-100'
                  }`}
                  title={c.name}
                />
              ))}
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
