import type { CSSProperties } from 'react';
import { CROSSHAIR_COLOR_PRESETS } from '../game/lootGenerator';
import type { CrosshairPrefs, CrosshairShape } from '../game/types';

interface CrosshairPanelProps {
  prefs: CrosshairPrefs;
  onChange: (prefs: CrosshairPrefs) => void;
  onReset: () => void;
}

const SHAPE_OPTIONS: readonly { id: CrosshairShape; label: string }[] = [
  { id: 'cross', label: '十字' },
  { id: 'dot', label: '圆点' },
  { id: 'diamond', label: '菱形' },
  { id: 'bracket', label: '括弧' },
];

export function CrosshairPanel({ prefs, onChange, onReset }: CrosshairPanelProps) {
  const c = 48;
  const gap = prefs.dynamicSpread ? 10 : 6;
  const arm = 12;
  const strokeW = prefs.thickness;
  const inkW = strokeW + 2.4;

  const update = (patch: Partial<CrosshairPrefs>) => {
    onChange({ ...prefs, ...patch });
  };

  const renderShapeSvg = (strokeColor: string, width: number) => {
    if (prefs.shape === 'cross') {
      return (
        <>
          <line x1={c - gap - arm} y1={c} x2={c - gap} y2={c} stroke={strokeColor} strokeWidth={width} strokeLinecap="square" />
          <line x1={c + gap} y1={c} x2={c + gap + arm} y2={c} stroke={strokeColor} strokeWidth={width} strokeLinecap="square" />
          <line x1={c} y1={c - gap - arm} x2={c} y2={c - gap} stroke={strokeColor} strokeWidth={width} strokeLinecap="square" />
          <line x1={c} y1={c + gap} x2={c} y2={c + gap + arm} stroke={strokeColor} strokeWidth={width} strokeLinecap="square" />
        </>
      );
    }
    if (prefs.shape === 'diamond') {
      const r = gap + 6;
      return (
        <polygon
          points={`${c},${c - r} ${c + r},${c} ${c},${c + r} ${c - r},${c}`}
          fill="none"
          stroke={strokeColor}
          strokeWidth={width}
          strokeLinejoin="miter"
        />
      );
    }
    if (prefs.shape === 'bracket') {
      const bx = gap + 6;
      const by = 11;
      const lip = 5;
      return (
        <>
          <polyline
            points={`${c - bx + lip},${c - by} ${c - bx},${c - by} ${c - bx},${c + by} ${c - bx + lip},${c + by}`}
            fill="none"
            stroke={strokeColor}
            strokeWidth={width}
          />
          <polyline
            points={`${c + bx - lip},${c - by} ${c + bx},${c - by} ${c + bx},${c + by} ${c + bx - lip},${c + by}`}
            fill="none"
            stroke={strokeColor}
            strokeWidth={width}
          />
        </>
      );
    }
    // 'dot' shape: crisp outer micro-ring when dynamicSpread is enabled
    return prefs.dynamicSpread ? (
      <circle
        cx={c}
        cy={c}
        r={gap + 3}
        fill="none"
        stroke={strokeColor}
        strokeWidth={Math.max(1.2, width * 0.72)}
        strokeDasharray="4 4"
      />
    ) : null;
  };

  const dotRadius =
    prefs.shape === 'dot' ? Math.max(2.6, strokeW * 1.35) : Math.max(1.8, strokeW * 0.85);
  const showDot = prefs.shape === 'dot' || prefs.centerDot;

  return (
    <div className="crosshair-panel" role="region" aria-label="自定义准星工坊">
      <div className="crosshair-panel-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, fontWeight: 900, color: 'var(--bl-echo)' }}>
            ⌖ 准星工坊 // CROSSHAIR WORKSHOP
          </span>
          <span style={{ fontSize: 11, color: 'var(--bl-text-muted)' }}>
            实时同步 2D 叠加层并本地持久化
          </span>
        </div>
        <button type="button" className="bl-btn is-compact" onClick={onReset}>
          <span>↺ 恢复默认准星</span>
        </button>
      </div>

      <div className="crosshair-layout">
        <div className="crosshair-preview-box" aria-label="准星实时预览">
          <svg
            viewBox="0 0 96 96"
            width="96"
            height="96"
            className="crosshair-preview-svg"
            aria-hidden="true"
          >
            <line x1="0" y1="48" x2="96" y2="48" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
            <line x1="48" y1="0" x2="48" y2="96" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
            <circle cx="48" cy="48" r="28" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="3 3" />
            {renderShapeSvg('#050608', inkW)}
            {renderShapeSvg(prefs.color, strokeW)}
            {showDot && (
              <>
                <circle cx={c} cy={c} r={dotRadius + 1.3} fill="#050608" />
                <circle cx={c} cy={c} r={dotRadius} fill={prefs.color} />
              </>
            )}
          </svg>
          <div className="crosshair-preview-caption bl-tabular">
            {SHAPE_OPTIONS.find((s) => s.id === prefs.shape)?.label} · {prefs.thickness.toFixed(1)}px
          </div>
        </div>

        <div className="crosshair-controls">
          <div className="crosshair-row">
            <span className="crosshair-field-label">准星形状</span>
            <div className="crosshair-shape-row" role="group" aria-label="选择准星形状">
              {SHAPE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`crosshair-shape-btn ${prefs.shape === opt.id ? 'is-selected' : ''}`}
                  onClick={() => update({ shape: opt.id })}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="crosshair-row">
            <span className="crosshair-field-label">准星颜色</span>
            <div className="crosshair-swatch-row" role="group" aria-label="选择准星颜色">
              {CROSSHAIR_COLOR_PRESETS.map((preset) => {
                const active = prefs.color.toUpperCase() === preset.hex.toUpperCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    className={`crosshair-swatch ${active ? 'is-selected' : ''}`}
                    style={{ '--swatch-color': preset.hex } as CSSProperties}
                    onClick={() => update({ color: preset.hex })}
                    title={`${preset.label} (${preset.hex})`}
                  >
                    <span className="crosshair-swatch-dot" />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="crosshair-row bl-tabular">
            <span className="crosshair-field-label">线条粗细</span>
            <input
              type="range"
              min={1.5}
              max={4}
              step={0.5}
              value={prefs.thickness}
              onChange={(e) => update({ thickness: Number(e.target.value) })}
              style={{ flex: 1, accentColor: 'var(--bl-accent)', cursor: 'pointer' }}
            />
            <span style={{ minWidth: 36, textAlign: 'right', fontWeight: 900, color: 'var(--bl-accent)' }}>
              {prefs.thickness.toFixed(1)}
            </span>
          </label>

          <div className="crosshair-toggle-row">
            <button
              type="button"
              className={`bl-btn is-compact ${prefs.centerDot ? 'is-shield' : ''}`}
              onClick={() => update({ centerDot: !prefs.centerDot })}
            >
              <span>中心点：{prefs.centerDot ? '开' : '关'}</span>
            </button>
            <button
              type="button"
              className={`bl-btn is-compact ${prefs.dynamicSpread ? 'is-shield' : ''}`}
              onClick={() => update({ dynamicSpread: !prefs.dynamicSpread })}
            >
              <span>动态扩散：{prefs.dynamicSpread ? '开' : '关'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
