import { useState } from 'react';
import {
  deleteRunSave,
  formatSaveTime,
  listRunSaves,
  type RunSaveSummary,
} from '../game/saveSystem';

interface SaveSlotsPanelProps {
  mode: 'pause' | 'title';
  onSaveSlot?: (slotIndex: number) => boolean;
  onLoadSlot: (slotIndex: number) => boolean;
  onSlotsChanged?: () => void;
}

const HUNTER_LABELS: Record<string, string> = {
  vex: 'VEX',
  titan: 'TITAN',
  rift: 'RIFT',
  jiahao: '嘉豪',
};

export function SaveSlotsPanel({
  mode,
  onSaveSlot,
  onLoadSlot,
  onSlotsChanged,
}: SaveSlotsPanelProps) {
  const [slots, setSlots] = useState<(RunSaveSummary | null)[]>(() => listRunSaves());
  const [feedback, setFeedback] = useState<string>('');

  const refresh = () => {
    setSlots(listRunSaves());
    onSlotsChanged?.();
  };

  const handleSave = (idx: number) => {
    if (!onSaveSlot) return;
    const ok = onSaveSlot(idx);
    refresh();
    setFeedback(ok ? `已保存到槽位 ${idx + 1}` : '当前状态无法存档');
  };

  const handleLoad = (idx: number) => {
    const ok = onLoadSlot(idx);
    if (!ok) {
      setFeedback(`槽位 ${idx + 1} 读取失败`);
      refresh();
    }
  };

  const handleDelete = (idx: number) => {
    deleteRunSave(idx);
    refresh();
    setFeedback(`已清空槽位 ${idx + 1}`);
  };

  const usedCount = slots.filter(Boolean).length;

  return (
    <section
      className={`save-slots-panel ${mode === 'title' ? 'is-title' : 'is-pause'}`}
      aria-label="局内存档槽位"
    >
      <div className="save-slots-head">
        <span className="save-slots-title bl-tabular">
          局内存档槽位 ({usedCount}/{slots.length})
        </span>
        {feedback ? (
          <span className="save-slots-feedback">{feedback}</span>
        ) : (
          mode === 'title' &&
          usedCount === 0 && (
            <span className="save-slots-hint">战斗中按 Esc 暂停即可保存进度</span>
          )
        )}
      </div>

      <div className="save-slots-list">
        {slots.map((slot, idx) => (
          <div key={idx} className={`save-slot-row ${slot ? 'is-filled' : 'is-empty'}`}>
            <div className="save-slot-info">
              <div className="save-slot-name">
                <span className="save-slot-index bl-tabular">0{idx + 1}</span>
                <span>{slot ? slot.label : '空槽位'}</span>
              </div>
              {slot && (
                <div className="save-slot-meta bl-tabular">
                  {HUNTER_LABELS[slot.hunterId] ?? slot.hunterId.toUpperCase()} ·{' '}
                  {slot.score.toLocaleString()} 分 · {slot.kills} 击杀 ·{' '}
                  {formatSaveTime(slot.savedAt)}
                </div>
              )}
            </div>

            <div className="save-slot-actions">
              {mode === 'pause' && onSaveSlot && (
                <button
                  type="button"
                  className="save-slot-btn is-save"
                  onClick={() => handleSave(idx)}
                >
                  {slot ? '覆盖' : '保存'}
                </button>
              )}
              {slot && (
                <button
                  type="button"
                  className="save-slot-btn is-load"
                  onClick={() => handleLoad(idx)}
                >
                  读取
                </button>
              )}
              {slot && (
                <button
                  type="button"
                  className="save-slot-btn is-del"
                  aria-label={`清空槽位 ${idx + 1}`}
                  onClick={() => handleDelete(idx)}
                >
                  删除
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
