import { useEffect, useState, type CSSProperties } from 'react';
import {
  ACHIEVEMENTS,
  ELEMENT_TABLE,
  getJiahaoMetaRankUpgradeCost,
  getMetaRankUpgradeCost,
  JIAHAO_AWM_MILESTONES,
  JIAHAO_META_RANK_DEFS,
  MANUFACTURER_STYLES,
  META_RANK_DEFS,
  NAMED_LEGENDARIES,
  RARITY_TABLE,
  STYLE_RANK_META,
} from '../game/lootGenerator';
import type { JiahaoMetaRankField, MetaProgression, MetaRankField, ThemeMode } from '../game/types';

type CodexTabId = 'ranks' | 'jiahao' | 'legendaries' | 'achievements';

interface CodexModalProps {
  meta: MetaProgression;
  theme: ThemeMode;
  onUpgradeRank: (field: MetaRankField) => void;
  onResetRanks: () => void;
  onUpgradeJiahaoRank: (field: JiahaoMetaRankField) => void;
  onResetJiahaoRanks: () => void;
  onClose: () => void;
}

const RANK_BONUS_PER_LEVEL: Record<MetaRankField, number> = {
  shield: 6,
  crit: 8,
  luck: 10,
  skill: 6,
};

export function CodexModal({
  meta,
  theme,
  onUpgradeRank,
  onResetRanks,
  onUpgradeJiahaoRank,
  onResetJiahaoRanks,
  onClose,
}: CodexModalProps) {
  const [activeTab, setActiveTab] = useState<CodexTabId>('ranks');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const discoveredSet = new Set(meta.discoveredLegendaries);
  const achievedSet = new Set(meta.achievements);
  const totalRankLevels =
    meta.ranks.shield + meta.ranks.crit + meta.ranks.luck + meta.ranks.skill;
  const jiahaoRanks = meta.jiahaoRanks ?? { awmBolt: 0, jetDrive: 0, c4Payload: 0, dragonParry: 0 };
  const totalJiahaoLevels =
    jiahaoRanks.awmBolt + jiahaoRanks.jetDrive + jiahaoRanks.c4Payload + jiahaoRanks.dragonParry;
  const highestStyleMeta = STYLE_RANK_META[meta.highestStyleRank];

  return (
    <div
      className="overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="凯罗斯秘藏图鉴与永久天赋"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bl-card-wrap codex-shell">
        <section className="bl-card">
          <div className="bl-card-inner bl-stage codex-card-inner">
            <div className="bl-hazard-bar" aria-hidden="true" />
            <header className="bl-card-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span className="bl-skew-badge">
                  <span>VAULT ARCHIVE // ECHO-4</span>
                </span>
                <span style={{ fontSize: 15, fontWeight: 900 }}>秘藏图鉴 &amp; 永久天赋</span>
                <span className="shard-balance-pill bl-tabular">
                  💎 秘藏碎片：{meta.vaultShards}
                </span>
              </div>
              <button type="button" className="bl-btn is-compact is-primary" onClick={onClose}>
                <span>✕ 返回标题</span>
              </button>
            </header>

            <div
              className="bl-rarity-strip"
              style={{ '--card-strip-color': 'var(--bl-echo)' } as CSSProperties}
            />

            <div className="codex-tabs" role="tablist" aria-label="秘藏档案馆标签">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'ranks'}
                className={`codex-tab ${activeTab === 'ranks' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('ranks')}
              >
                <span>💎 秘藏成长</span>
                <span className="codex-tab-count bl-tabular">{totalRankLevels}/20</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'jiahao'}
                className={`codex-tab is-jiahao-tab ${activeTab === 'jiahao' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('jiahao')}
              >
                <span>🐉 嘉豪成长</span>
                <span className="codex-tab-count bl-tabular">{totalJiahaoLevels}/20</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'legendaries'}
                className={`codex-tab ${activeTab === 'legendaries' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('legendaries')}
              >
                <span>🔥 红字图鉴</span>
                <span className="codex-tab-count bl-tabular">
                  {meta.discoveredLegendaries.length}/{NAMED_LEGENDARIES.length}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'achievements'}
                className={`codex-tab ${activeTab === 'achievements' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('achievements')}
              >
                <span>♛ 战绩成就</span>
                <span className="codex-tab-count bl-tabular">
                  {meta.achievements.length}/{ACHIEVEMENTS.length}
                </span>
              </button>
            </div>

            <div className="codex-body">
              {activeTab === 'ranks' && (
                <div className="codex-section">
                  <div className="codex-toolbar">
                    <div className="codex-toolbar-info">
                      <span className="bl-tabular" style={{ fontWeight: 900, color: 'var(--bl-accent)' }}>
                        当前可用：💎 {meta.vaultShards} 碎片
                      </span>
                      <span className="bl-tabular" style={{ fontSize: 11.5, color: 'var(--bl-text-sec)' }}>
                        （生涯累计获取 {meta.totalShardsEarned} 碎片 · 拆解光柱/波次契约/哥布林/Boss 掉落）
                      </span>
                    </div>
                    <button
                      type="button"
                      className="bl-btn is-compact is-danger"
                      disabled={totalRankLevels === 0}
                      onClick={onResetRanks}
                    >
                      <span>↺ 重置返还碎片</span>
                    </button>
                  </div>

                  <div className="vault-rank-grid">
                    {META_RANK_DEFS.map((def) => {
                      const lvl = meta.ranks[def.field] ?? 0;
                      const isMax = lvl >= def.maxLevel;
                      const cost = getMetaRankUpgradeCost(def.field, lvl);
                      const canAfford = !isMax && meta.vaultShards >= cost;
                      const currentBonus = lvl * RANK_BONUS_PER_LEVEL[def.field];
                      return (
                        <div
                          key={def.field}
                          className={`vault-rank-card ${isMax ? 'is-maxed' : ''}`}
                        >
                          <div className="vault-rank-head">
                            <div>
                              <div style={{ fontSize: 14.5, fontWeight: 900 }}>{def.name}</div>
                              <div style={{ fontSize: 11.5, color: 'var(--bl-text-sec)', marginTop: 2 }}>
                                {def.desc}
                              </div>
                            </div>
                            <span className="bl-tag is-shield bl-tabular">{def.perLevel}</span>
                          </div>

                          <div className="rank-pips-row">
                            <div className="rank-pips" aria-label={`等级 ${lvl} / ${def.maxLevel}`}>
                              {Array.from({ length: def.maxLevel }, (_, idx) => (
                                <span
                                  key={idx}
                                  className={`rank-pip ${idx < lvl ? 'is-filled' : ''}`}
                                />
                              ))}
                            </div>
                            <span className="bl-tabular" style={{ fontSize: 11.5, fontWeight: 900 }}>
                              LV.{lvl}/{def.maxLevel}
                              {lvl > 0 && (
                                <span style={{ color: 'var(--bl-ok-text)', marginLeft: 6 }}>
                                  (+{currentBonus}%)
                                </span>
                              )}
                            </span>
                          </div>

                          <button
                            type="button"
                            className={`bl-btn is-compact ${isMax ? 'is-shield' : canAfford ? 'is-primary' : ''}`}
                            disabled={!canAfford}
                            onClick={() => onUpgradeRank(def.field)}
                          >
                            <span className="bl-tabular">
                              {isMax
                                ? '★ 已达满级 MAX'
                                : canAfford
                                  ? `▲ 强化至 LV.${lvl + 1}（消耗 💎 ${cost}）`
                                  : `碎片不足（需要 💎 ${cost}）`}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'jiahao' && (
                <div className="codex-section">
                  <div className="codex-toolbar">
                    <div className="codex-toolbar-info">
                      <span className="bl-tabular" style={{ fontWeight: 900, color: '#22E58A' }}>
                        VH-04 // 游龙狙神专属永久天赋 · 可用 💎 {meta.vaultShards} 碎片
                      </span>
                      <span className="bl-tabular" style={{ fontSize: 11.5, color: 'var(--bl-text-sec)' }}>
                        仅在使用嘉豪时生效，局内同步享有拆枪喂养 AWM 升阶与 16 张专属构筑卡
                      </span>
                    </div>
                    <button
                      type="button"
                      className="bl-btn is-compact is-danger"
                      disabled={totalJiahaoLevels === 0}
                      onClick={onResetJiahaoRanks}
                    >
                      <span>↺ 重置嘉豪天赋</span>
                    </button>
                  </div>

                  <div className="vault-rank-grid">
                    {JIAHAO_META_RANK_DEFS.map((def) => {
                      const lvl = jiahaoRanks[def.field] ?? 0;
                      const isMax = lvl >= def.maxLevel;
                      const cost = getJiahaoMetaRankUpgradeCost(def.field, lvl);
                      const canAfford = !isMax && meta.vaultShards >= cost;
                      return (
                        <div
                          key={def.field}
                          className={`vault-rank-card is-jiahao-rank ${isMax ? 'is-maxed' : ''}`}
                        >
                          <div className="vault-rank-head">
                            <div>
                              <div style={{ fontSize: 14.5, fontWeight: 900 }}>{def.name}</div>
                              <div style={{ fontSize: 11.5, color: 'var(--bl-text-sec)', marginTop: 2 }}>
                                {def.desc}
                              </div>
                            </div>
                            <span className="bl-tag is-jiahao-tag bl-tabular">{def.perLevel}</span>
                          </div>

                          <div className="rank-pips-row">
                            <div className="rank-pips" aria-label={`等级 ${lvl} / ${def.maxLevel}`}>
                              {Array.from({ length: def.maxLevel }, (_, idx) => (
                                <span
                                  key={idx}
                                  className={`rank-pip is-jiahao-pip ${idx < lvl ? 'is-filled' : ''}`}
                                />
                              ))}
                            </div>
                            <span className="bl-tabular" style={{ fontSize: 11.5, fontWeight: 900 }}>
                              LV.{lvl}/{def.maxLevel}
                            </span>
                          </div>

                          <button
                            type="button"
                            className={`bl-btn is-compact ${isMax ? 'is-shield' : canAfford ? 'is-primary' : ''}`}
                            disabled={!canAfford}
                            onClick={() => onUpgradeJiahaoRank(def.field)}
                          >
                            <span className="bl-tabular">
                              {isMax
                                ? '★ 已达满级 MAX'
                                : canAfford
                                  ? `▲ 强化至 LV.${lvl + 1}（消耗 💎 ${cost}）`
                                  : `碎片不足（需要 💎 ${cost}）`}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="jiahao-codex-milestones">
                    <div className="jiahao-codex-ms-head">
                      <span>🐉 局内 AWM 游龙淬炼里程碑（[X] 拆枪喂养 / 狙杀 / 破核 / 弹反自动升阶 T1 → T10 + 无限超频）</span>
                    </div>
                    <div className="jiahao-codex-ms-grid">
                      {JIAHAO_AWM_MILESTONES.map((ms) => (
                        <div key={ms.tier} className="jiahao-codex-ms-item">
                          <div className="jiahao-codex-ms-title bl-tabular">
                            <span>{ms.code}</span>
                            <strong>{ms.name}</strong>
                          </div>
                          <div className="jiahao-codex-ms-desc">{ms.desc}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'legendaries' && (
                <div className="codex-section">
                  <div className="codex-toolbar">
                    <div className="codex-toolbar-info">
                      <span className="bl-tabular" style={{ fontWeight: 900, color: 'var(--bl-accent)' }}>
                        红字武器收集进度：{meta.discoveredLegendaries.length} / {NAMED_LEGENDARIES.length}
                      </span>
                      <span style={{ fontSize: 11.5, color: 'var(--bl-text-sec)' }}>
                        局内掉落或拾取传奇 / 珍珠 / 炽天使具名神枪将自动收录图鉴
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      <span
                        className="bl-tag"
                        style={{
                          borderColor: theme === 'light' ? RARITY_TABLE.legendary.lightHex : RARITY_TABLE.legendary.hex,
                          color: theme === 'light' ? RARITY_TABLE.legendary.lightHex : RARITY_TABLE.legendary.hex,
                        }}
                      >
                        传奇×6
                      </span>
                      <span
                        className="bl-tag"
                        style={{
                          borderColor: theme === 'light' ? RARITY_TABLE.pearl.lightHex : RARITY_TABLE.pearl.hex,
                          color: theme === 'light' ? RARITY_TABLE.pearl.lightHex : RARITY_TABLE.pearl.hex,
                        }}
                      >
                        珍珠×3
                      </span>
                      <span
                        className="bl-tag"
                        style={{
                          borderColor: theme === 'light' ? RARITY_TABLE.seraph.lightHex : RARITY_TABLE.seraph.hex,
                          color: theme === 'light' ? RARITY_TABLE.seraph.lightHex : RARITY_TABLE.seraph.hex,
                        }}
                      >
                        炽天使×1
                      </span>
                    </div>
                  </div>

                  <div className="codex-grid">
                    {NAMED_LEGENDARIES.map((item) => {
                      const discovered = discoveredSet.has(item.id);
                      const rar = RARITY_TABLE[item.rarity];
                      const col = theme === 'light' ? rar.lightHex : rar.hex;
                      const mfg = MANUFACTURER_STYLES[item.manufacturer];
                      const elem = ELEMENT_TABLE[item.element];
                      const altElem = item.altElement ? ELEMENT_TABLE[item.altElement] : null;

                      if (!discovered) {
                        return (
                          <div
                            key={item.id}
                            className="codex-card is-locked"
                            style={{ '--codex-color': col } as CSSProperties}
                          >
                            <div className="codex-card-head">
                              <span className="bl-tag" style={{ borderColor: col, color: col }}>
                                {rar.name}级 · 未知红字
                              </span>
                              <span className="codex-mfg-badge">{mfg.code}</span>
                            </div>
                            <div className="codex-mystery-title">??? · 未发现</div>
                            <div className="codex-mystery-silhouette" aria-hidden="true">
                              <span />
                              <span />
                              <span />
                            </div>
                            <div style={{ fontSize: 11.5, color: 'var(--bl-text-muted)', lineHeight: 1.4 }}>
                              高波次、黄金哥布林、混乱模式或「黄金秘藏掉宝护符」可大幅提升此阶光柱掉率。
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={item.id}
                          className="codex-card"
                          style={{ '--codex-color': col } as CSSProperties}
                        >
                          <div className="codex-card-head">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span className="bl-tag" style={{ borderColor: col, color: col }}>
                                {rar.name}
                              </span>
                              <div className="bl-pips" aria-label={`稀有度 ${rar.pips} 阶`}>
                                {[0, 1, 2, 3, 4].map((p) => (
                                  <span
                                    key={p}
                                    className={`bl-pip ${p < rar.pips ? 'is-filled' : ''}`}
                                    style={{
                                      '--pip-color': col,
                                      borderLeftWidth: 3.5,
                                      borderRightWidth: 3.5,
                                      borderBottomWidth: 6.5,
                                    } as CSSProperties}
                                  />
                                ))}
                              </div>
                            </div>
                            <span
                              className="codex-mfg-badge"
                              style={{ borderColor: mfg.accentHex, color: mfg.accentHex }}
                            >
                              {mfg.code}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                            <div style={{ fontSize: 15, fontWeight: 900, color: col }}>★ {item.name}</div>
                            <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--bl-text-muted)' }}>
                              {item.enName}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span
                              className="bl-tag"
                              style={{
                                borderColor: col,
                                color: col,
                                background: 'color-mix(in srgb, var(--bl-panel) 65%, transparent)',
                              }}
                            >
                              ✦ {item.perkTag}
                            </span>
                            <span
                              className="bl-tag"
                              style={{
                                color: elem.id === 'kinetic' ? 'var(--bl-text)' : elem.hex,
                                borderColor: elem.id === 'kinetic' ? 'var(--bl-border)' : elem.hex,
                              }}
                            >
                              ● {elem.shortName}
                              {altElem ? ` ⇄ ${altElem.shortName}` : ''}
                            </span>
                          </div>

                          <div style={{ fontSize: 12, lineHeight: 1.45, color: 'var(--bl-text-sec)', flex: 1 }}>
                            {item.perkDesc}
                          </div>

                          <div className="bl-red-text">{item.redText}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'achievements' && (
                <div className="codex-section">
                  <div className="career-strip bl-tabular">
                    <div className="stat-summary-cell">
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-muted)' }}>最高到达波次</span>
                      <span style={{ fontSize: 19, fontWeight: 900, color: 'var(--bl-accent)' }}>
                        W{meta.highestWave}
                        {meta.highestMayhemCleared > 0 && (
                          <span style={{ fontSize: 12, color: 'var(--bl-echo)', marginLeft: 6 }}>
                            M{meta.highestMayhemCleared}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="stat-summary-cell">
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-muted)' }}>最高风格评级</span>
                      <span style={{ fontSize: 19, fontWeight: 900, color: highestStyleMeta.color }}>
                        {meta.highestStyleRank}
                        <span style={{ fontSize: 11, marginLeft: 5, fontWeight: 700 }}>
                          {highestStyleMeta.title}
                        </span>
                      </span>
                    </div>
                    <div className="stat-summary-cell">
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-muted)' }}>Boss 击杀数</span>
                      <span style={{ fontSize: 19, fontWeight: 900, color: 'var(--bl-danger-text)' }}>
                        ☠ {meta.bossKills}
                      </span>
                    </div>
                    <div className="stat-summary-cell">
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-muted)' }}>累计出击场次</span>
                      <span style={{ fontSize: 19, fontWeight: 900 }}>
                        {meta.totalRuns} 局
                      </span>
                    </div>
                  </div>

                  <div className="achievement-grid">
                    {ACHIEVEMENTS.map((ach) => {
                      const unlocked = achievedSet.has(ach.id);
                      return (
                        <div
                          key={ach.id}
                          className={`achievement-card ${unlocked ? 'is-unlocked' : 'is-locked'}`}
                        >
                          <div className="achievement-icon" aria-hidden="true">
                            {ach.icon}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                              <span style={{ fontSize: 13.5, fontWeight: 900 }}>{ach.title}</span>
                              <span className={`bl-tag ${unlocked ? 'is-ok' : ''}`} style={{ fontSize: 10.5, padding: '1px 6px' }}>
                                {unlocked ? '✓ 已解锁' : '未达成'}
                              </span>
                            </div>
                            <div style={{ fontSize: 11.5, color: 'var(--bl-text-sec)', marginTop: 3, lineHeight: 1.4 }}>
                              {ach.desc}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
