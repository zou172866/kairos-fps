import { useState, type CSSProperties, type ReactNode } from 'react';
import { KNIFE_SKINS, KNIFE_SKIN_MAP } from '../engine/knifeGeometry';
import { formatKeyCode } from '../game/keybinds';
import {
  ALL_UPGRADE_POOL,
  ELEMENT_TABLE,
  ENCHANT_SHARD_COST,
  getJiahaoSalvageXp,
  GRENADE_MODS,
  HUNTER_CLASSES,
  JIAHAO_AWM_MILESTONES,
  JIAHAO_META_RANK_DEFS,
  MANUFACTURER_STYLES,
  RARITY_TABLE,
  WEAPON_ENCHANT_LIST,
  WEAPON_ENCHANT_META,
} from '../game/lootGenerator';
import {
  CHIP_EFFECT_META,
  CHIP_TRIGGER_META,
  getChipSalvageShards,
  MAX_CHIP_INVENTORY,
  MAX_EQUIPPED_CHIPS,
} from '../game/v13Chips';
import type {
  GrenadeModId,
  HudSnapshot,
  KnifeSkinId,
  ThemeMode,
  UpgradeDef,
  WeaponEnchantId,
  WeaponItem,
} from '../game/types';

type InventoryTabId = 'backpack' | 'ground' | 'chips' | 'build';

interface InventoryModalProps {
  hud: HudSnapshot;
  theme: ThemeMode;
  onSelectSlot: (slotIdx: number) => void;
  onSwapSlots: (slotA: number, slotB: number) => void;
  onToggleSlotElement: (slotIdx: number) => void;
  onEnchantWeaponSlot: (slotIdx: number, enchantId: WeaponEnchantId) => void;
  onEquipFromBackpack: (backpackIndex: number, targetSlot: number) => void;
  onSalvageFromBackpack: (backpackIndex: number) => void;
  onDropFromBackpack: (backpackIndex: number) => void;
  onStowGroundLoot: (lootId: number) => void;
  onEquipGroundLootDirect: (lootId: number, targetSlot: number) => void;
  onSalvageGroundLoot: (lootId: number) => void;
  onSelectKnifeSkin: (skin: KnifeSkinId) => void;
  onSelectGrenadeMod: (mod: GrenadeModId) => void;
  onEquipChip: (chipId: string, targetSlotIdx?: number) => void;
  onUnequipChip: (slotIdx: number) => void;
  onSalvageChip: (chipId: string) => void;
  onLockWeaponToSecureCase: (backpackIdx: number) => void;
  onLockChipToSecureCase: (chipId: string) => void;
  onUnlockSecureCase: () => void;
  onClose: () => void;
}

const UPGRADE_MAP: Record<string, UpgradeDef> = Object.fromEntries(
  ALL_UPGRADE_POOL.map((u) => [u.id, u])
);

export function InventoryModal({
  hud,
  theme,
  onSelectSlot,
  onSwapSlots,
  onToggleSlotElement,
  onEnchantWeaponSlot,
  onEquipFromBackpack,
  onSalvageFromBackpack,
  onDropFromBackpack,
  onStowGroundLoot,
  onEquipGroundLootDirect,
  onSalvageGroundLoot,
  onSelectKnifeSkin,
  onSelectGrenadeMod,
  onEquipChip,
  onUnequipChip,
  onSalvageChip,
  onLockWeaponToSecureCase,
  onLockChipToSecureCase,
  onUnlockSecureCase,
  onClose,
}: InventoryModalProps) {
  const [activeTab, setActiveTab] = useState<InventoryTabId>(() =>
    hud.backpack.length === 0 && hud.nearbyGroundLoots.length > 0 ? 'ground' : 'backpack'
  );

  const kb = hud.controlPrefs.keybinds;
  const kInv = formatKeyCode(kb.inventory);
  const slotLabels = [
    formatKeyCode(kb.slot1),
    formatKeyCode(kb.slot2),
    formatKeyCode(kb.slot3),
    formatKeyCode(kb.slot4),
  ];
  const getGunSlotLabel = (idx: number) => {
    if (idx === 0) return { badge: `1 号主武器 [${slotLabels[0]}]`, short: '1 号主武器' };
    if (idx === 1) return { badge: `2 号主武器 [${slotLabels[1]}]`, short: '2 号主武器' };
    return { badge: `4 号副武器 [${slotLabels[3]}]`, short: '4 号副武器' };
  };
  const hunterDef = HUNTER_CLASSES.find((h) => h.id === hud.hunterId) ?? HUNTER_CLASSES[0];
  const isJiahao = hud.hunterId === 'jiahao';
  const compareSlot = hud.isKnifeActive ? hud.lastGunSlot : hud.activeSlot;
  const compareWeapon = hud.weapons[compareSlot] ?? hud.weapons[0] ?? null;
  const knifeMeta = KNIFE_SKIN_MAP[hud.knifeSkin];
  const knifeRarity = RARITY_TABLE[knifeMeta.rarity];
  const knifeCol = theme === 'light' ? knifeRarity.lightHex : knifeMeta.accentHex;
  const isBackpackFull = hud.backpack.length >= hud.backpackCapacity;
  const isCitadel = hud.arenaId === 'citadel';

  // Count applied upgrades (preserving pick order)
  const upgradeCounts: Array<{ def: UpgradeDef; count: number }> = [];
  const seenUpgrades = new Map<string, number>();
  for (const id of hud.appliedUpgrades) {
    const idx = seenUpgrades.get(id);
    if (idx !== undefined) {
      upgradeCounts[idx].count += 1;
    } else {
      const def = UPGRADE_MAP[id];
      if (def) {
        seenUpgrades.set(id, upgradeCounts.length);
        upgradeCounts.push({ def, count: 1 });
      }
    }
  }

  const renderDelta = (diff: number) => (
    <span
      className="inv-delta"
      style={{ color: diff >= 0 ? 'var(--bl-delta-up)' : 'var(--bl-delta-down)' }}
    >
      {diff >= 0 ? `▲+${diff}` : `▼${diff}`}
    </span>
  );

  const renderWeaponCard = (
    w: WeaponItem,
    opts: {
      badgeText: string;
      extraHeaderRight?: ReactNode;
      compareTo?: WeaponItem | null;
      isEquippedActive?: boolean;
      enchantSlotIdx?: number;
      actions: ReactNode;
    }
  ) => {
    const rar = RARITY_TABLE[w.rarity];
    const col = theme === 'light' ? rar.lightHex : rar.hex;
    const elem = ELEMENT_TABLE[w.element];
    const altElem = w.altElement ? ELEMENT_TABLE[w.altElement] : null;
    const mfg = MANUFACTURER_STYLES[w.manufacturer];
    const isInfinity = w.legendaryId === 'infinity' || Boolean(w.isAwm);
    const ref = opts.compareTo ?? null;

    const scoreDiff = ref ? w.itemScore - ref.itemScore : null;
    const dmgDiff = ref ? w.damage * w.pellets - ref.damage * ref.pellets : null;
    const rofDiff = ref ? Number((w.fireRate - ref.fireRate).toFixed(1)) : null;
    const magDiff =
      ref && !isInfinity && ref.legendaryId !== 'infinity' && !ref.isAwm
        ? w.baseMagSize - ref.baseMagSize
        : null;

    return (
      <div
        className={`inv-gun-card ${opts.isEquippedActive ? 'is-equipped-active' : ''}`}
        style={{ '--gun-color': col } as CSSProperties}
      >
        <div className="inv-gun-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', minWidth: 0 }}>
            <span className="inv-slot-badge bl-tabular">{opts.badgeText}</span>
            <span className="bl-tag" style={{ borderColor: col, color: col, fontSize: 10.5, padding: '1px 6px' }}>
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
            <span
              className="codex-mfg-badge"
              style={{ borderColor: mfg.accentHex, color: mfg.accentHex }}
            >
              {w.mfgCode}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {opts.extraHeaderRight}
            <span className="inv-score-tag bl-tabular">
              战力 {w.itemScore} {scoreDiff !== null && renderDelta(scoreDiff)}
            </span>
          </div>
        </div>

        <div className="inv-gun-title-row">
          <span className="inv-gun-name" style={{ color: col }}>
            {w.name}
          </span>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-muted)' }}>
            LV.{w.level} · {w.archetypeName}
          </span>
        </div>

        <div className="inv-gun-stats bl-tabular">
          <span>
            伤害 <strong>{w.damage}{w.pellets > 1 ? `×${w.pellets}` : ''}</strong>
            {dmgDiff !== null && renderDelta(dmgDiff)}
          </span>
          <span>
            射速 <strong>{w.fireRate}/s</strong>
            {rofDiff !== null && renderDelta(rofDiff)}
          </span>
          <span>
            弹容{' '}
            <strong>
              {isInfinity
                ? '∞'
                : ref
                  ? `${w.baseMagSize}`
                  : `${w.ammo}/${w.magSize}`}
            </strong>
            {magDiff !== null && renderDelta(magDiff)}
          </span>
          <span>换弹 <strong>{w.isAwm ? '无限拉栓' : `${w.reloadTime}s`}</strong></span>
          <span>
            暴击 <strong>{Math.round(w.critChance * 100)}% · ×{w.critMult}</strong>
          </span>
          <span style={{ color: elem.id === 'kinetic' ? 'var(--bl-text)' : elem.hex }}>
            ● {elem.shortName}
            {altElem ? ` ⇄ ${altElem.shortName}` : ''}
          </span>
          {w.pierce > 0 && <span style={{ color: 'var(--bl-echo)' }}>穿透×{w.pierce}</span>}
          {w.chainCount > 0 && <span style={{ color: 'var(--bl-accent)' }}>连锁×{w.chainCount}</span>}
        </div>

        {mfg.perkLabel && (
          <div className="inv-perk-row">
            <span style={{ color: mfg.accentHex, fontWeight: 900 }}>
              ◆ {mfg.name} · {mfg.perkLabel}
            </span>
            {mfg.perkDetail && (
              <span style={{ color: 'var(--bl-text-muted)' }}>{mfg.perkDetail}</span>
            )}
          </div>
        )}

        {w.legendaryId && w.legendaryTag && (
          <div
            className="loot-legendary-box"
            style={{ '--legendary-color': col } as CSSProperties}
          >
            <span className="loot-legendary-tag" style={{ color: col }}>
              ★ {w.legendaryTag}
            </span>
            {w.legendaryDesc && (
              <span className="loot-legendary-desc">{w.legendaryDesc}</span>
            )}
          </div>
        )}

        {w.enchant && (
          <div
            className="inv-enchant-active"
            style={{ '--enchant-color': WEAPON_ENCHANT_META[w.enchant].hex } as CSSProperties}
          >
            <span style={{ fontWeight: 900, color: WEAPON_ENCHANT_META[w.enchant].hex }}>
              ✨ 已铭刻：{WEAPON_ENCHANT_META[w.enchant].name}
            </span>
            <span style={{ color: 'var(--bl-text-sec)' }}>
              {WEAPON_ENCHANT_META[w.enchant].desc}
            </span>
          </div>
        )}

        {w.redText && <div className="bl-red-text">{w.redText}</div>}

        <div className="inv-actions">{opts.actions}</div>

        {opts.enchantSlotIdx !== undefined && (
          <div className="inv-enchant-bar">
            <div className="inv-enchant-bar-head bl-tabular">
              <span>✨ 武器机制附魔改造</span>
              <span style={{ color: hud.enchantScrolls > 0 ? 'var(--bl-echo)' : 'var(--bl-accent)' }}>
                {hud.enchantScrolls > 0
                  ? `优先消耗 1 卷轴（现有 ×${hud.enchantScrolls}）`
                  : `消耗 ${ENCHANT_SHARD_COST} 碎片（现有 💎${hud.meta.vaultShards}）`}
              </span>
            </div>
            <div className="inv-enchant-pills">
              {WEAPON_ENCHANT_LIST.map((eid) => {
                const em = WEAPON_ENCHANT_META[eid];
                const isInstalled = w.enchant === eid;
                const canAfford = hud.enchantScrolls > 0 || hud.meta.vaultShards >= ENCHANT_SHARD_COST;
                return (
                  <button
                    key={eid}
                    type="button"
                    className={`inv-enchant-pill ${isInstalled ? 'is-active' : ''}`}
                    style={{ '--enchant-color': em.hex } as CSSProperties}
                    disabled={isInstalled || !canAfford}
                    onClick={() => onEnchantWeaponSlot(opts.enchantSlotIdx!, eid)}
                    title={`${em.name}：${em.desc}`}
                  >
                    <span>{isInstalled ? '✓ ' : ''}{em.shortTag}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="ECHO-4 独立背包与武器管理"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bl-card-wrap inv-shell">
        <section className="bl-card">
          <div className="bl-card-inner bl-stage modal-scroll-card">
            <div className="bl-hazard-bar" aria-hidden="true" />
            <header className="bl-card-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="bl-skew-badge">
                  <span>ECHO-4 // BACKPACK 独立背包</span>
                </span>
                <span
                  className="bl-tag"
                  style={{ borderColor: hunterDef.accentHex, color: hunterDef.accentHex }}
                >
                  {hunterDef.name}
                </span>
                <span className={`bl-tag bl-tabular ${isCitadel ? 'is-flesh' : 'is-shield'}`}>
                  {hud.arenaName}
                  {hud.gameMode === 'arena' ? ` W${hud.wave}` : ''}
                </span>
                <span className="shard-balance-pill bl-tabular">
                  💎 {hud.meta.vaultShards}
                </span>
                <span className="scroll-balance-pill bl-tabular">
                  ✨ 附魔卷轴 ×{hud.enchantScrolls}
                </span>
                <span className="bl-tag is-warn bl-tabular">
                  风格 {hud.styleRank} · {hud.score.toLocaleString()}分
                </span>
                <span className="bl-tag bl-tabular">
                  行囊 {hud.backpack.length} / {hud.backpackCapacity}
                </span>
              </div>

              <button type="button" className="bl-btn is-compact is-primary" onClick={onClose}>
                <span>▶ 返回战斗 [{kInv}/Esc]</span>
              </button>
            </header>

            <div
              className="bl-rarity-strip"
              style={{ '--card-strip-color': 'var(--bl-echo)' } as CSSProperties}
            />

            <div className="inv-layout modal-scroll-body">
              {/* LEFT COLUMN: Equipped Loadout (1/2 Primary + 3 Melee Knife + 4 Sidearm) */}
              <div className="inv-col">
                <div className="inv-col-head">
                  <span>
                    {isJiahao
                      ? '🔫 已装备武器（1 专属 AWM 锁死 · 3 近战刀仅弹反）'
                      : '🔫 已装备武器（1/2 主武器 · 3 近战刀 · 4 副武器）'}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--bl-text-muted)' }}>战局已安全暂停</span>
                </div>

                <div className="inv-list">
                  {[0, 1].map((idx) => {
                    if (isJiahao && idx !== 0) return null;
                    const w = hud.weapons[idx];
                    if (!w) return null;
                    const isHolding = !hud.isKnifeActive && hud.activeSlot === idx;
                    const altElem = w.altElement ? ELEMENT_TABLE[w.altElement] : null;
                    const slotMeta = getGunSlotLabel(idx);
                    return (
                      <div key={w.id}>
                        {renderWeaponCard(w, {
                          badgeText: isJiahao && idx === 0 ? `1 号专属 AWM [${slotLabels[0]}]` : slotMeta.badge,
                          extraHeaderRight:
                            isJiahao && idx === 0 ? (
                              <span className="inv-jiahao-lock-badge">
                                🐉 专属 AWM · T{hud.jiahaoAwmTier}
                                {hud.jiahaoAwmOverclocks > 0 ? ` (+${hud.jiahaoAwmOverclocks}超频)` : ''}
                              </span>
                            ) : undefined,
                          isEquippedActive: isHolding,
                          enchantSlotIdx: idx,
                          actions: (
                            <>
                              <button
                                type="button"
                                className={`bl-btn is-compact ${isHolding ? 'is-shield' : 'is-primary'}`}
                                disabled={isHolding}
                                onClick={() => onSelectSlot(idx)}
                              >
                                <span>{isHolding ? '✓ 手持中' : '设为手持'}</span>
                              </button>
                              {!isJiahao && idx === 0 && hud.weapons.length > 1 && (
                                <button
                                  type="button"
                                  className="bl-btn is-compact"
                                  onClick={() => onSwapSlots(0, 1)}
                                  title="与 2 号主武器互换"
                                >
                                  <span>⇄ 换 2 (主)</span>
                                </button>
                              )}
                              {!isJiahao && idx === 1 && (
                                <>
                                  <button
                                    type="button"
                                    className="bl-btn is-compact"
                                    onClick={() => onSwapSlots(1, 0)}
                                    title="与 1 号主武器互换"
                                  >
                                    <span>← 换 1 (主)</span>
                                  </button>
                                  {hud.weapons.length > 2 && (
                                    <button
                                      type="button"
                                      className="bl-btn is-compact"
                                      onClick={() => onSwapSlots(1, 2)}
                                      title="与 4 号副武器互换"
                                    >
                                      <span>→ 换 4 (副)</span>
                                    </button>
                                  )}
                                </>
                              )}
                              {altElem && (
                                <button
                                  type="button"
                                  className="bl-btn is-compact is-shield"
                                  onClick={() => onToggleSlotElement(idx)}
                                >
                                  <span>⇄ 切元素 ({altElem.shortName})</span>
                                </button>
                              )}
                            </>
                          ),
                        })}
                      </div>
                    );
                  })}

                  {/* V12.4 Jiahao Exclusive AWM Evolution & Milestone Card */}
                  {isJiahao && (
                    <div className="inv-jiahao-evo-card">
                      <div className="inv-jiahao-evo-head bl-tabular">
                        <span style={{ color: '#22E58A', fontWeight: 900 }}>
                          🐉 游龙 AWM 淬炼成长 · T{hud.jiahaoAwmTier}
                          {hud.jiahaoAwmOverclocks > 0 ? ` (+超频 ${hud.jiahaoAwmOverclocks})` : ''}
                        </span>
                        <span style={{ fontSize: 11, color: 'var(--bl-text-sec)' }}>
                          经验 {hud.jiahaoAwmXp} / {hud.jiahaoAwmXpNext}
                        </span>
                      </div>
                      <div className="bl-track" style={{ height: 7 }}>
                        <div
                          className="bl-fill is-jiahao-growth"
                          style={{
                            width: `${Math.max(0, Math.min(100, Math.round((hud.jiahaoAwmXp / Math.max(1, hud.jiahaoAwmXpNext)) * 100)))}%`,
                          }}
                        />
                      </div>
                      <div className="inv-jiahao-ms-list">
                        {JIAHAO_AWM_MILESTONES.map((ms) => {
                          const unlocked = hud.jiahaoAwmTier >= ms.tier;
                          return (
                            <div
                              key={ms.tier}
                              className={`inv-jiahao-ms-row ${unlocked ? 'is-unlocked' : ''}`}
                            >
                              <span className="inv-jiahao-ms-code bl-tabular">
                                {unlocked ? '✓' : '○'} {ms.code} · {ms.name}
                              </span>
                              <span className="inv-jiahao-ms-desc">{ms.desc}</span>
                            </div>
                          );
                        })}
                      </div>
                      <div className="inv-jiahao-meta-strip bl-tabular">
                        {JIAHAO_META_RANK_DEFS.map((def) => {
                          const lvl = hud.meta.jiahaoRanks?.[def.field] ?? 0;
                          return (
                            <span key={def.field} className={`inv-jiahao-meta-pill ${lvl > 0 ? 'is-lit' : ''}`}>
                              {def.name.slice(0, 4)} LV.{lvl}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Slot 3: Dedicated Melee Knife Skin Card (KNIFE_SLOT = 3) */}
                  <div
                    className={`inv-gun-card ${hud.isKnifeActive ? 'is-equipped-active' : ''}`}
                    style={{ '--gun-color': knifeCol } as CSSProperties}
                  >
                    <div className="inv-gun-head">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span className="inv-slot-badge bl-tabular">3 号近战刀 [{slotLabels[2]}]</span>
                        <span className="bl-tag" style={{ borderColor: knifeCol, color: knifeCol, fontSize: 10.5, padding: '1px 6px' }}>
                          {knifeRarity.name}
                        </span>
                        <span className="bl-tag is-ok" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                          持刀移速 +14%
                        </span>
                        {isJiahao && (
                          <span className="bl-tag is-warn" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                            仅弹反 · 禁砍人
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        className={`bl-btn is-compact ${hud.isKnifeActive ? 'is-shield' : 'is-primary'}`}
                        disabled={hud.isKnifeActive}
                        onClick={() => onSelectSlot(3)}
                      >
                        <span>{hud.isKnifeActive ? '✓ 手持中' : '设为手持'}</span>
                      </button>
                    </div>

                    <div className="inv-gun-title-row">
                      <span className="inv-gun-name" style={{ color: knifeCol }}>{knifeMeta.name}</span>
                      <span style={{ fontSize: 11, color: 'var(--bl-text-muted)' }}>三段轻连击 / 右重刺 · 真背刺暴击</span>
                    </div>

                    <div style={{ fontSize: 11.5, fontWeight: 800, color: knifeCol }}>
                      战斗定位：{knifeMeta.combat.combatTag}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--bl-text-sec)' }}>
                      检视动作：{knifeMeta.inspectStyle}
                    </div>

                    <div className="knife-pill-row">
                      {KNIFE_SKINS.map((k) => {
                        const active = k.id === hud.knifeSkin;
                        const col = theme === 'light' ? RARITY_TABLE[k.rarity].lightHex : k.accentHex;
                        return (
                          <button
                            key={k.id}
                            type="button"
                            className={`knife-pill ${active ? 'is-selected' : ''}`}
                            style={{ '--knife-color': col } as CSSProperties}
                            onClick={() => onSelectKnifeSkin(k.id)}
                          >
                            <span style={{ color: col, fontWeight: 900 }}>{k.name.split(' · ')[0]}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="bl-red-text">{knifeMeta.flavor}</div>
                  </div>

                  {/* Slot 4: Dedicated Sidearm Card (weapons[2]) */}
                  {!isJiahao && hud.weapons[2] && (() => {
                    const w = hud.weapons[2];
                    const idx = 2;
                    const isHolding = !hud.isKnifeActive && hud.activeSlot === idx;
                    const altElem = w.altElement ? ELEMENT_TABLE[w.altElement] : null;
                    const slotMeta = getGunSlotLabel(idx);
                    return (
                      <div key={w.id}>
                        {renderWeaponCard(w, {
                          badgeText: slotMeta.badge,
                          isEquippedActive: isHolding,
                          enchantSlotIdx: idx,
                          actions: (
                            <>
                              <button
                                type="button"
                                className={`bl-btn is-compact ${isHolding ? 'is-shield' : 'is-primary'}`}
                                disabled={isHolding}
                                onClick={() => onSelectSlot(idx)}
                              >
                                <span>{isHolding ? '✓ 手持中' : '设为手持'}</span>
                              </button>
                              <button
                                type="button"
                                className="bl-btn is-compact"
                                onClick={() => onSwapSlots(2, 1)}
                                title="与 2 号主武器互换"
                              >
                                <span>← 换 2 (主)</span>
                              </button>
                              {altElem && (
                                <button
                                  type="button"
                                  className="bl-btn is-compact is-shield"
                                  onClick={() => onToggleSlotElement(idx)}
                                >
                                  <span>⇄ 切元素 ({altElem.shortName})</span>
                                </button>
                              )}
                            </>
                          ),
                        })}
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* RIGHT COLUMN: Tabbed Management Panel */}
              <div className="inv-col">
                <div className="inv-tabs" role="tablist" aria-label="背包管理分区">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'backpack'}
                    className={`inv-tab ${activeTab === 'backpack' ? 'is-active' : ''}`}
                    onClick={() => setActiveTab('backpack')}
                  >
                    <span>🎒 备用行囊</span>
                    <span className="codex-tab-count bl-tabular">
                      {hud.backpack.length}/{hud.backpackCapacity}
                    </span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'ground'}
                    className={`inv-tab ${activeTab === 'ground' ? 'is-active' : ''}`}
                    onClick={() => setActiveTab('ground')}
                  >
                    <span>✦ 附近掉落</span>
                    <span className="codex-tab-count bl-tabular">{hud.nearbyGroundLoots.length}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'chips'}
                    className={`inv-tab ${activeTab === 'chips' ? 'is-active' : ''}`}
                    onClick={() => setActiveTab('chips')}
                  >
                    <span>🧩 动作芯片</span>
                    <span className="codex-tab-count bl-tabular">
                      {hud.equippedChips.length}/{MAX_EQUIPPED_CHIPS}
                    </span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'build'}
                    className={`inv-tab ${activeTab === 'build' ? 'is-active' : ''}`}
                    onClick={() => setActiveTab('build')}
                  >
                    <span>⚙ 构筑与属性</span>
                    <span className="codex-tab-count bl-tabular">{hud.appliedUpgrades.length}</span>
                  </button>
                </div>

                {hud.gameMode === 'extraction-delve' && (
                  <div className="v13-secure-case-bar bl-tabular" role="region" aria-label="1 格量子安全箱">
                    <div className="v13-secure-case-info">
                      <span className="v13-secure-case-badge">🔐 量子安全箱 (1/1 保底防爆)</span>
                      {hud.secureCaseItem ? (
                        <span className="v13-secure-case-item">
                          {hud.secureCaseItem.kind === 'weapon'
                            ? `🔫 ${hud.secureCaseItem.weapon.name} (战力 ${hud.secureCaseItem.weapon.itemScore})`
                            : `🧩 ${hud.secureCaseItem.chip.name}`}
                        </span>
                      ) : (
                        <span className="v13-secure-case-empty">
                          空置 — 在下方行囊或芯片中点击「🔐 锁安全箱」，阵亡也可自动入库！
                        </span>
                      )}
                    </div>
                    {hud.secureCaseItem && (
                      <button
                        type="button"
                        className="bl-btn is-compact"
                        onClick={onUnlockSecureCase}
                      >
                        <span>🔓 取出</span>
                      </button>
                    )}
                  </div>
                )}

                {activeTab === 'backpack' && (
                  <div className="inv-list">
                    {isJiahao && (
                      <div className="inv-jiahao-lock-banner" role="note">
                        🐉 游龙专属淬炼：1 号位 AWM 锁死不可替换，拆解行囊与地上武器将直接注入淬炼经验帮 AWM 升阶并返还碎片！
                      </div>
                    )}
                    {compareWeapon && (
                      <div className="inv-compare-banner">
                        <span>对比基准（{getGunSlotLabel(compareSlot).short}）：</span>
                        <strong style={{ color: theme === 'light' ? RARITY_TABLE[compareWeapon.rarity].lightHex : RARITY_TABLE[compareWeapon.rarity].hex }}>
                          {compareWeapon.name}
                        </strong>
                        <span className="bl-tabular">（战力 {compareWeapon.itemScore}）</span>
                      </div>
                    )}

                    {hud.backpack.length === 0 ? (
                      <div className="inv-empty">
                        <div style={{ fontSize: 14, fontWeight: 900, color: 'var(--bl-text)' }}>
                          备用行囊空空如也（0 / {hud.backpackCapacity}）
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--bl-text-sec)', lineHeight: 1.5 }}>
                          切换到上方「✦ 附近掉落」标签，即可将 14m 内的地面光柱安全收入行囊，随时替换或批量拆解换护盾与秘藏碎片！
                        </div>
                        {hud.nearbyGroundLoots.length > 0 && (
                          <button
                            type="button"
                            className="bl-btn is-compact is-primary"
                            onClick={() => setActiveTab('ground')}
                          >
                            <span>查看附近 {hud.nearbyGroundLoots.length} 件掉落光柱 ▶</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      hud.backpack.map((w, bIdx) => (
                        <div key={w.id}>
                          {renderWeaponCard(w, {
                            badgeText: `行囊 #${bIdx + 1}`,
                            compareTo: compareWeapon,
                            actions: (
                              <>
                                <button
                                  type="button"
                                  className="bl-btn is-compact is-primary"
                                  disabled={isJiahao}
                                  title={isJiahao ? '嘉豪专属锁死 · 不可替换 1 号 AWM' : undefined}
                                  onClick={() => onEquipFromBackpack(bIdx, 0)}
                                >
                                  <span>{isJiahao ? '🔒 1 号锁死' : '装 1 (主)'}</span>
                                </button>
                                {!isJiahao && (
                                  <>
                                    <button
                                      type="button"
                                      className="bl-btn is-compact is-primary"
                                      onClick={() => onEquipFromBackpack(bIdx, 1)}
                                    >
                                      <span>装 2 (主)</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="bl-btn is-compact is-primary"
                                      onClick={() => onEquipFromBackpack(bIdx, 2)}
                                    >
                                      <span>装 4 (副)</span>
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  className="bl-btn is-compact is-shield"
                                  onClick={() => onSalvageFromBackpack(bIdx)}
                                >
                                  <span>
                                    {isJiahao
                                      ? `🐉 拆解淬炼 (+${getJiahaoSalvageXp(w.rarity, hud.meta.jiahaoRanks?.dragonParry ?? 0)}XP)`
                                      : '💎 拆解'}
                                  </span>
                                </button>
                                {hud.gameMode === 'extraction-delve' && (
                                  <button
                                    type="button"
                                    className="bl-btn is-compact"
                                    onClick={() => onLockWeaponToSecureCase(bIdx)}
                                    title="将此武器锁入 1 格量子安全箱，阵亡也不会丢失"
                                  >
                                    <span>🔐 锁安全箱</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="bl-btn is-compact is-danger"
                                  onClick={() => onDropFromBackpack(bIdx)}
                                >
                                  <span>丢弃</span>
                                </button>
                              </>
                            ),
                          })}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {activeTab === 'ground' && (
                  <div className="inv-list">
                    {isJiahao && (
                      <div className="inv-jiahao-lock-banner" role="note">
                        🐉 游龙专属淬炼：1 号位 AWM 锁死不可替换，拆解地上武器可直接喂养 AWM 升阶解锁里程碑并获秘藏碎片！
                      </div>
                    )}
                    {compareWeapon && (
                      <div className="inv-compare-banner">
                        <span>对比基准（{getGunSlotLabel(compareSlot).short}）：</span>
                        <strong style={{ color: theme === 'light' ? RARITY_TABLE[compareWeapon.rarity].lightHex : RARITY_TABLE[compareWeapon.rarity].hex }}>
                          {compareWeapon.name}
                        </strong>
                        <span className="bl-tabular">（14m 内战利品已自动扫描）</span>
                      </div>
                    )}

                    {hud.nearbyGroundLoots.length === 0 ? (
                      <div className="inv-empty">
                        <div style={{ fontSize: 14, fontWeight: 900, color: 'var(--bl-text)' }}>
                          附近 14m 内暂无地面战利品
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--bl-text-sec)', lineHeight: 1.5 }}>
                          清波中央空投、波次悬赏、Boss、黄金哥布林或莫西老虎机产出精选光柱后，走近并按 [{kInv}] 即可在这里安心对比详细属性、收入行囊或直接装配！
                        </div>
                      </div>
                    ) : (
                      hud.nearbyGroundLoots.map((entry) => (
                        <div key={entry.id}>
                          {renderWeaponCard(entry.weapon, {
                            badgeText: `地面 · ${entry.distance.toFixed(1)}m`,
                            compareTo: compareWeapon,
                            actions: (
                              <>
                                <button
                                  type="button"
                                  className="bl-btn is-compact is-shield"
                                  disabled={isBackpackFull}
                                  onClick={() => onStowGroundLoot(entry.id)}
                                >
                                  <span>{isBackpackFull ? '行囊已满' : '🎒 收入行囊'}</span>
                                </button>
                                <button
                                  type="button"
                                  className="bl-btn is-compact is-primary"
                                  disabled={isJiahao}
                                  title={isJiahao ? '嘉豪专属锁死 · 不可替换 1 号 AWM' : undefined}
                                  onClick={() => onEquipGroundLootDirect(entry.id, 0)}
                                >
                                  <span>{isJiahao ? '🔒 1 号锁死' : '装 1 (主)'}</span>
                                </button>
                                {!isJiahao && (
                                  <>
                                    <button
                                      type="button"
                                      className="bl-btn is-compact is-primary"
                                      onClick={() => onEquipGroundLootDirect(entry.id, 1)}
                                    >
                                      <span>装 2 (主)</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="bl-btn is-compact is-primary"
                                      onClick={() => onEquipGroundLootDirect(entry.id, 2)}
                                    >
                                      <span>装 4 (副)</span>
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  className="bl-btn is-compact is-danger"
                                  onClick={() => onSalvageGroundLoot(entry.id)}
                                >
                                  <span>
                                    {isJiahao
                                      ? `🐉 拆解淬炼 (+${getJiahaoSalvageXp(entry.weapon.rarity, hud.meta.jiahaoRanks?.dragonParry ?? 0)}XP)`
                                      : '💎 拆解'}
                                  </span>
                                </button>
                              </>
                            ),
                          })}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {activeTab === 'chips' && (
                  <div className="inv-list">
                    <div className="inv-build-box">
                      <div className="inv-col-head" style={{ marginBottom: 6 }}>
                        <span>🧩 已装配动作触发芯片（{hud.equippedChips.length}/{MAX_EQUIPPED_CHIPS} 槽）</span>
                        <span style={{ fontSize: 11, color: 'var(--bl-text-muted)' }}>
                          滑铲 / 完美换弹 / 飞踢 / 踩头自动联动
                        </span>
                      </div>
                      <div className="v13-chip-slot-grid">
                        {[0, 1, 2].map((slotIdx) => {
                          const chip = hud.equippedChips[slotIdx] ?? null;
                          if (!chip) {
                            return (
                              <div key={slotIdx} className="v13-chip-slot is-empty">
                                <span style={{ fontSize: 11, fontWeight: 900, color: 'var(--bl-text-muted)' }}>
                                  芯片槽 #{slotIdx + 1} · 空置
                                </span>
                                <span style={{ fontSize: 10.5, color: 'var(--bl-text-muted)' }}>
                                  从下方芯片仓点击装配
                                </span>
                              </div>
                            );
                          }
                          const rar = RARITY_TABLE[chip.rarity];
                          const col = theme === 'light' ? rar.lightHex : rar.hex;
                          const tMeta = CHIP_TRIGGER_META[chip.trigger];
                          const eMeta = CHIP_EFFECT_META[chip.effect];
                          return (
                            <div
                              key={chip.id}
                              className="v13-chip-slot is-filled"
                              style={{ '--chip-color': col } as CSSProperties}
                            >
                              <div className="v13-chip-head">
                                <span className="bl-tag" style={{ borderColor: col, color: col, fontSize: 10, padding: '0 5px' }}>
                                  槽 #{slotIdx + 1} · {rar.name}
                                </span>
                                <span className="bl-tabular" style={{ fontSize: 10, color: 'var(--bl-text-muted)' }}>
                                  CD {chip.cooldown}s
                                </span>
                              </div>
                              <div className="v13-chip-formula">
                                <span style={{ color: tMeta.accentHex }}>{tMeta.shortLabel}</span>
                                <span style={{ color: 'var(--bl-text-muted)' }}>⇒</span>
                                <span style={{ color: eMeta.accentHex }}>{eMeta.name}</span>
                              </div>
                              <div className="v13-chip-desc">{chip.desc}</div>
                              <div className="inv-actions">
                                <button
                                  type="button"
                                  className="bl-btn is-compact"
                                  onClick={() => onUnequipChip(slotIdx)}
                                >
                                  <span>卸下</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="inv-build-box">
                      <div className="inv-col-head" style={{ marginBottom: 6 }}>
                        <span>📦 芯片备用仓（{hud.chipInventory.length}/{MAX_CHIP_INVENTORY}）</span>
                        <span style={{ fontSize: 11, color: 'var(--bl-text-muted)' }}>
                          精英 / 魔方模块 / 深潜金库掉落
                        </span>
                      </div>
                      {hud.chipInventory.length === 0 ? (
                        <div className="inv-empty">
                          <div style={{ fontSize: 13, fontWeight: 900, color: 'var(--bl-text)' }}>
                            备用芯片仓暂无芯片
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--bl-text-sec)', lineHeight: 1.45 }}>
                            击杀精英、打爆魔方外甲或清完逃生塔/深潜房间时将掉落强力动作触发芯片，可自由拼装「滑铲→抛币」「完美换弹→锁头爆币」等自动化连招！
                          </div>
                        </div>
                      ) : (
                        <div className="v13-chip-satchel-list">
                          {hud.chipInventory.map((chip) => {
                            const rar = RARITY_TABLE[chip.rarity];
                            const col = theme === 'light' ? rar.lightHex : rar.hex;
                            const tMeta = CHIP_TRIGGER_META[chip.trigger];
                            const eMeta = CHIP_EFFECT_META[chip.effect];
                            const salvageAmt = getChipSalvageShards(chip.rarity);
                            const slotsFull = hud.equippedChips.length >= MAX_EQUIPPED_CHIPS;
                            return (
                              <div
                                key={chip.id}
                                className="v13-chip-card"
                                style={{ '--chip-color': col } as CSSProperties}
                              >
                                <div className="v13-chip-head">
                                  <div className="v13-chip-formula">
                                    <span className="bl-tag" style={{ borderColor: col, color: col, fontSize: 10, padding: '0 5px' }}>
                                      {rar.name}
                                    </span>
                                    <span style={{ color: tMeta.accentHex }}>{tMeta.shortLabel}</span>
                                    <span style={{ color: 'var(--bl-text-muted)' }}>⇒</span>
                                    <span style={{ color: eMeta.accentHex }}>{eMeta.name}</span>
                                  </div>
                                  <span className="bl-tabular" style={{ fontSize: 10.5, color: 'var(--bl-text-muted)' }}>
                                    CD {chip.cooldown}s
                                  </span>
                                </div>
                                <div className="v13-chip-desc">{chip.desc}</div>
                                <div className="inv-actions">
                                  {!slotsFull ? (
                                    <button
                                      type="button"
                                      className="bl-btn is-compact is-primary"
                                      onClick={() => onEquipChip(chip.id)}
                                    >
                                      <span>+ 装配芯片</span>
                                    </button>
                                  ) : (
                                    [0, 1, 2].map((sIdx) => (
                                      <button
                                        key={sIdx}
                                        type="button"
                                        className="bl-btn is-compact is-primary"
                                        onClick={() => onEquipChip(chip.id, sIdx)}
                                      >
                                        <span>换槽 #{sIdx + 1}</span>
                                      </button>
                                    ))
                                  )}
                                  {hud.gameMode === 'extraction-delve' && (
                                    <button
                                      type="button"
                                      className="bl-btn is-compact"
                                      onClick={() => onLockChipToSecureCase(chip.id)}
                                    >
                                      <span>🔐 锁安全箱</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="bl-btn is-compact is-shield"
                                    onClick={() => onSalvageChip(chip.id)}
                                  >
                                    <span>💎 拆解 +{salvageAmt}</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'build' && (
                  <div className="inv-list">
                    <div className="inv-build-box">
                      <div className="inv-col-head" style={{ marginBottom: 6 }}>
                        <span>
                          {isJiahao
                            ? `💣 嘉豪专属战术投掷：磁吸 C4（[${formatKeyCode(kb.grenade)}] 投掷 / 再按引爆）`
                            : `💣 战术手雷实时切换（[${formatKeyCode(kb.grenade)}] 投掷）`}
                        </span>
                      </div>
                      <div className="grenade-pill-row">
                        {GRENADE_MODS.map((g) => {
                          const active = g.id === hud.grenadeMod;
                          return (
                            <button
                              key={g.id}
                              type="button"
                              className={`grenade-pill ${active ? 'is-selected' : ''}`}
                              style={{ '--grenade-color': g.accentHex } as CSSProperties}
                              onClick={() => onSelectGrenadeMod(g.id)}
                              title={g.desc}
                            >
                              <span style={{ color: g.accentHex, fontWeight: 900 }}>💣 {g.name}</span>
                              <span style={{ fontSize: 10, color: 'var(--bl-text-muted)' }}>
                                {g.tag} · {g.cooldown}s
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="inv-build-box">
                      <div className="inv-col-head" style={{ marginBottom: 6 }}>
                        <span>📊 角色实战属性面板</span>
                        <span className="bl-tabular" style={{ fontSize: 11, color: 'var(--bl-accent)' }}>
                          风格评级 {hud.styleRank} (×{hud.styleScoreMult.toFixed(2)})
                        </span>
                      </div>
                      <div className="inv-stats-grid bl-tabular">
                        <div className="inv-stat-cell">
                          <span>护盾上限</span>
                          <strong style={{ color: 'var(--bl-shield)' }}>
                            {hud.shield} / {hud.maxShield}
                          </strong>
                        </div>
                        <div className="inv-stat-cell">
                          <span>生命上限</span>
                          <strong style={{ color: 'var(--bl-danger-text)' }}>
                            {hud.hp} / {hud.maxHp}
                          </strong>
                        </div>
                        <div className="inv-stat-cell">
                          <span>移动速度</span>
                          <strong>{hud.playerStats.moveSpeed.toFixed(1)} m/s</strong>
                        </div>
                        <div className="inv-stat-cell">
                          <span>全伤害倍率</span>
                          <strong style={{ color: 'var(--bl-accent)' }}>
                            ×{hud.playerStats.damageMult.toFixed(2)}
                          </strong>
                        </div>
                        <div className="inv-stat-cell">
                          <span>射速倍率</span>
                          <strong>×{hud.playerStats.fireRateMult.toFixed(2)}</strong>
                        </div>
                        <div className="inv-stat-cell">
                          <span>换弹倍率</span>
                          <strong>×{hud.playerStats.reloadSpeedMult.toFixed(2)}</strong>
                        </div>
                        <div className="inv-stat-cell">
                          <span>暴击加成</span>
                          <strong style={{ color: 'var(--bl-warn-text)' }}>
                            +{Math.round(hud.playerStats.critChanceBonus * 100)}% / +{hud.playerStats.critMultBonus.toFixed(2)}×
                          </strong>
                        </div>
                        <div className="inv-stat-cell">
                          <span>元素倍率 / 穿透</span>
                          <strong style={{ color: 'var(--bl-echo)' }}>
                            ×{hud.playerStats.elementBonus.toFixed(2)} / +{hud.playerStats.pierceBonus}穿
                          </strong>
                        </div>
                        <div className="inv-stat-cell">
                          <span>⚔ 风格增伤</span>
                          <strong style={{ color: 'var(--bl-accent)' }}>
                            ×{hud.styleDamageMult.toFixed(2)}
                            {hud.styleDamageMult > 1 && (
                              <span style={{ fontSize: 10.5, marginLeft: 4 }}>
                                (+{Math.round((hud.styleDamageMult - 1) * 100)}%)
                              </span>
                            )}
                          </strong>
                        </div>
                        <div className="inv-stat-cell">
                          <span>⚡ 技能加速</span>
                          <strong style={{ color: 'var(--bl-ok-text)' }}>
                            ×{hud.styleCooldownRate.toFixed(2)}
                            {hud.styleCooldownRate > 1 && (
                              <span style={{ fontSize: 10.5, marginLeft: 4 }}>
                                (+{Math.round((hud.styleCooldownRate - 1) * 100)}%)
                              </span>
                            )}
                          </strong>
                        </div>
                      </div>

                      <div className="inv-tactical-callout">
                        <div className="inv-tactical-callout-title">
                          ✦ V7 技能与战术博弈核心乘区
                        </div>
                        <div className="inv-tactical-callout-body">
                          爆头 1.55× + 回CD · 滑铲/滞空 +25% 火力 · 残血近战处决回盾减CD · 清波/悬赏/Boss 精选掉落 · 升阶台 3 碎片
                        </div>
                      </div>
                    </div>

                    <div className="inv-build-box">
                      <div className="inv-col-head" style={{ marginBottom: 6 }}>
                        <span>✦ 本局已装配强化模组（{hud.appliedUpgrades.length}）</span>
                      </div>
                      {upgradeCounts.length === 0 ? (
                        <div style={{ fontSize: 12, color: 'var(--bl-text-muted)', padding: '6px 2px' }}>
                          尚未装配强化模组，清空当前波次即可三选一强化你的秘藏构筑！
                        </div>
                      ) : (
                        <div className="inv-mod-grid">
                          {upgradeCounts.map(({ def, count }) => {
                            const rar = RARITY_TABLE[def.rarity];
                            const col = theme === 'light' ? rar.lightHex : rar.hex;
                            return (
                              <div
                                key={def.id}
                                className={`inv-mod-chip ${def.isChaos ? 'is-chaos' : ''}`}
                                style={{ '--mod-color': col } as CSSProperties}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                                  <span style={{ fontSize: 12.5, fontWeight: 900, color: def.isChaos ? 'var(--bl-accent)' : col }}>
                                    {def.isChaos ? '⚠ ' : ''}{def.name}
                                    {count > 1 ? ` ×${count}` : ''}
                                  </span>
                                  <span className="bl-tag" style={{ fontSize: 10, padding: '0 5px' }}>
                                    {def.tag}
                                  </span>
                                </div>
                                <div style={{ fontSize: 11, color: 'var(--bl-text-sec)', lineHeight: 1.38 }}>
                                  {def.desc}
                                </div>
                                {def.isChaos && def.penaltyDesc && (
                                  <div style={{ fontSize: 10.5, fontWeight: 900, color: 'var(--bl-danger-text)' }}>
                                    ⚠ {def.penaltyDesc}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
