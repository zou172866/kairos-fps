import type { CSSProperties } from 'react';
import { RARITY_TABLE } from '../game/lootGenerator';
import type { GameModeId, HunterId, ThemeMode, UpgradeDef } from '../game/types';

interface UpgradeModalProps {
  waveCleared: number;
  gameMode?: GameModeId;
  hunterId?: HunterId;
  customTitle?: string;
  choices: UpgradeDef[];
  theme: ThemeMode;
  onPick: (upgradeId: string) => void;
}

export function UpgradeModal({
  waveCleared,
  gameMode = 'arena',
  hunterId,
  customTitle,
  choices,
  theme,
  onPick,
}: UpgradeModalProps) {
  const isWorldMode = gameMode !== 'arena';
  const isJiahao = hunterId === 'jiahao';
  const badgeText = isJiahao
    ? isWorldMode
      ? gameMode === 'sky-islands'
        ? 'VH-04 // SKY CORE'
        : gameMode === 'vertical-tower'
          ? 'VH-04 // TOWER'
          : gameMode === 'extraction-delve'
            ? 'VH-04 // DELVE'
            : gameMode === 'horde-bonk'
              ? 'VH-04 // HORDE'
              : 'VH-04 // VAULT HACK'
      : `VH-04 // WAVE ${String(waveCleared).padStart(2, '0')}`
    : isWorldMode
      ? gameMode === 'sky-islands'
        ? 'SKY CORE BREACH!'
        : gameMode === 'vertical-tower'
          ? 'TOWER FLOOR CLEAR!'
          : gameMode === 'extraction-delve'
            ? 'DELVE ROOM CLEAR!'
            : gameMode === 'horde-bonk'
              ? 'HORDE LEVEL UP!'
              : 'VAULT HACK 100%!'
      : `WAVE ${String(waveCleared).padStart(2, '0')} CLEARED!`;
  const headingText =
    customTitle && customTitle.length > 0
      ? customTitle
      : isJiahao
        ? `选择 1 项嘉豪专属游龙模组进入第 ${waveCleared + 1} 波${(waveCleared + 1) % 5 === 0 ? '（⚠ 下波为巨型 BOSS 战！）' : ''}`
        : `选择 1 项凯罗斯秘藏模组进入第 ${waveCleared + 1} 波${(waveCleared + 1) % 5 === 0 ? '（⚠ 下波为巨型 BOSS 战！）' : ''}`;
  const tipText = isJiahao
    ? '🐉 嘉豪专属四流派构筑卡池（0 废卡：拉栓瞬狙 / 喷气滞空 / 战术 C4 / 游龙弹反）· 战场掉落武器按 [X] 可直接拆解喂养 AWM 升阶！'
    : isWorldMode
      ? gameMode === 'sky-islands'
        ? '✦ 选定强化模组后立即无缝返回浮空群岛继续征讨！高阶武器已掉落在破核处，按 [Tab] 可随时装备与附魔'
        : gameMode === 'vertical-tower'
          ? '🌋 熔岩正在下方逼近！选定强化后立刻借跳板、飞索与踩头继续向 102m 塔顶冲刺！'
          : gameMode === 'extraction-delve'
            ? '🔐 按 [Tab] 可将最珍贵的 1 件武器或动作芯片锁入量子安全箱，再抉择绿门撤离存仓或红门继续深潜！'
            : gameMode === 'horde-bonk'
              ? '⚔ 优先堆叠环身飞刀 / 浮游炮 / 滑铲电弧 / 轨降核爆 4 大自动副武器，收割海量经验晶石撑过 5 分钟！'
              : '✦ 金库双神装与附魔卷轴已掉落在 Car 3！选卡后立即返回车厢突袭车头 Boss 与引擎核！'
      : waveCleared % 5 === 0
        ? '✦ Boss 秘藏神装已掉落于战场并获赠 +1 附魔卷轴，选卡开战后按 [Tab] 独立背包安心对比镶嵌！'
        : '✦ 本波精选武器已空投至竞技场中央（选卡开战后可随时按 [Tab] 独立背包详查、收入行囊或拆解）';

  return (
    <div className="overlay-backdrop" role="dialog" aria-label="秘藏模组三选一强化">
      <div className="bl-card-wrap upgrade-shell">
        <section className="bl-card">
          <div className="bl-card-inner bl-stage modal-scroll-card">
            <div className="bl-hazard-bar" aria-hidden="true" />
            <header className="bl-card-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span className="bl-skew-badge">
                  <span>{badgeText}</span>
                </span>
                <span style={{ fontSize: 14, fontWeight: 900 }}>{headingText}</span>
              </div>
              <span className="bl-tag is-ok">
                {isWorldMode ? '已回复满护盾 + 35% 生命' : '已自动回复满护盾 + 25% 生命'}
              </span>
            </header>

            <div className="bl-rarity-strip" style={{ '--card-strip-color': 'var(--bl-accent)' } as CSSProperties} />

            <div className="upgrade-drop-tip bl-tabular">{tipText}</div>

            <div className="modal-scroll-body">
              <div className="upgrade-grid">
                {choices.map((u) => {
                  const rar = RARITY_TABLE[u.rarity];
                  const col = theme === 'light' ? rar.lightHex : rar.hex;
                  const isChaos = Boolean(u.isChaos);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      className={`upgrade-card ${isChaos ? 'is-chaos' : ''}`}
                      style={{ '--upg-color': col } as CSSProperties}
                      onClick={() => onPick(u.id)}
                    >
                      {isChaos && <div className="chaos-hazard-strip" aria-hidden="true" />}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span className="bl-tabular" style={{ fontSize: 11, fontWeight: 900, color: col }}>
                            {u.code} · {rar.name}
                          </span>
                          <div className="bl-pips">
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
                        {isChaos ? (
                          <span className="chaos-badge">⚠ 混沌双刃契约</span>
                        ) : (
                          <span className="bl-tag">{u.tag}</span>
                        )}
                      </div>

                      <div style={{ fontSize: 16, fontWeight: 900, color: isChaos ? 'var(--bl-accent)' : col }}>
                        {u.name}
                      </div>

                      <div style={{ fontSize: 12.5, lineHeight: 1.5, color: 'var(--bl-text-sec)', flex: 1 }}>
                        {u.desc}
                      </div>

                      {isChaos && u.penaltyDesc && (
                        <div className="chaos-penalty-box">
                          <span>⚠ {u.penaltyDesc}</span>
                        </div>
                      )}

                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 900,
                          color: isChaos ? 'var(--bl-danger-text)' : 'var(--bl-accent)',
                          paddingTop: 4,
                        }}
                      >
                        {isChaos ? '⚠ 签下混沌契约并继续 ▶' : '点击装配并重新锁定视角开战 ▶'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
