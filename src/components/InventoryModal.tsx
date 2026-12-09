import { useState, type CSSProperties, type ReactNode } from 'react';
import { KNIFE_SKINS, KNIFE_SKIN_MAP } from '../engine/knifeGeometry';
import { formatKeyCode } from '../game/keybinds';
import {
  ALL_UPGRADE_POOL,
  ELEMENT_TABLE,
  ENCHANT_SHARD_COST,
  getJiahaoSalvageXp,
  GRENADE_MODS,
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
  const [openEnchantSlot, setOpenEnchantSlot] = useState<number | null>(null);
  const [awmEvoOpen, setAwmEvoOpen] = useState(false);
  const [knifeSkinsOpen, setKnifeSkinsOpen] = useState(false);

  const kb = hud.controlPrefs.keybinds;
  const kInv = formatKeyCode(kb.inventory);
  const slotLabels = [
    formatKeyCode(kb.slot1),
    formatKeyCode(kb.slot2),
    formatKeyCode(kb.slot3),
    formatKeyCode(kb.slot4),
  ];

  const getGunSlotLabel = (idx: number) => {
    if (idx === 0) return { badge: `1 号主 [${slotLabels[0]}]`, short: '1 号主武器' };
    if (idx === 1) return { badge: `2 号主 [${slotLabels[1]}]`, short: '2 号主武器' };
    return { badge: `4 号副 [${slotLabels[3]}]`, short: '4 号副武器' };
  };

  const isJiahao = hud.hunterId === 'jiahao';
  const compareSlot = hud.isKnifeActive ? hud.lastGunSlot : hud.activeSlot;
  const compareWeapon = hud.weapons[compareSlot] ?? hud.weapons[0] ?? null;
  const knifeMeta = KNIFE_SKIN_MAP[hud.knifeSkin];
  const knifeRarity = RARITY_TABLE[knifeMeta.rarity];
  const knifeCol = theme === 'light' ? knifeRarity.lightHex : knifeMeta.accentHex;
  const isBackpackFull = hud.backpack.length >= hud.backpackCapacity;
  const awmXpPct = Math.max(
    0,
    Math.min(100, Math.round((hud.jiahaoAwmXp / Math.max(1, hud.jiahaoAwmXpNext)) * 100))
  );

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

    const enchantOpen =
      opts.enchantSlotIdx !== undefined && openEnchantSlot === opts.enchantSlotIdx;
    const activeEnchant = w.enchant ? WEAPON_ENCHANT_META[w.enchant] : null;
    const hasMetaTags = Boolean(mfg.perkLabel || (w.legendaryId && w.legendaryTag) || activeEnchant);

    return (
      <div
        className={`inv-gun-card is-compact ${opts.isEquippedActive ? 'is-equipped-active' : ''}`}
        style={{ '--gun-color': col } as CSSProperties}
      >
        <div className="inv-gun-head">
          <div className="inv-gun-head-left">
            <span className="inv-slot-badge bl-tabular">{opts.badgeText}</span>
            <span className="inv-gun-name" style={{ color: col }}>
              {w.name}
            </span>
            <span className="inv-gun-sub bl-tabular">
              LV.{w.level} · {w.mfgCode}
            </span>
          </div>
          <div className="inv-gun-head-right">
            {opts.extraHeaderRight}
            <span className="inv-score-tag bl-tabular">
              战力 {w.itemScore}
              {scoreDiff !== null && renderDelta(scoreDiff)}
            </span>
          </div>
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
              {isInfinity ? '∞' : ref ? `${w.baseMagSize}` : `${w.ammo}/${w.magSize}`}
            </strong>
            {magDiff !== null && renderDelta(magDiff)}
          </span>
          {!w.isAwm && (
            <span>
              换弹 <strong>{w.reloadTime}s</strong>
            </span>
          )}
          <span>
            暴击 <strong>{Math.round(w.critChance * 100)}%</strong>
          </span>
          <span style={{ color: elem.id === 'kinetic' ? 'var(--bl-text-sec)' : elem.hex }}>
            ● {elem.shortName}
            {altElem ? `/${altElem.shortName}` : ''}
          </span>
          {w.pierce > 0 && <span style={{ color: 'var(--bl-echo)' }}>穿×{w.pierce}</span>}
          {w.chainCount > 0 && <span style={{ color: 'var(--bl-accent)' }}>链×{w.chainCount}</span>}
        </div>

        {hasMetaTags && (
          <div className="inv-gun-traits">
            {mfg.perkLabel && (
              <span
                className="inv-trait-chip"
                style={{ '--trait-color': mfg.accentHex } as CSSProperties}
                title={mfg.perkDetail ? `${mfg.name} · ${mfg.perkLabel}：${mfg.perkDetail}` : mfg.perkLabel}
              >
                {mfg.name} · {mfg.perkLabel}
              </span>
            )}
            {w.legendaryId && w.legendaryTag && (
              <span
                className="inv-trait-chip is-legendary"
                style={{ '--trait-color': col } as CSSProperties}
                title={w.legendaryDesc ?? w.legendaryTag}
              >
                ★ {w.legendaryTag}
              </span>
            )}
            {activeEnchant && (
              <span
                className="inv-trait-chip is-enchant"
                style={{ '--trait-color': activeEnchant.hex } as CSSProperties}
                title={`${activeEnchant.name}：${activeEnchant.desc}`}
              >
                附魔：{activeEnchant.shortTag}
              </span>
            )}
          </div>
        )}

        <div className="inv-actions">
          {opts.actions}
          {opts.enchantSlotIdx !== undefined && (
            <button
              type="button"
              className={`bl-btn is-compact inv-enchant-toggle ${enchantOpen ? 'is-shield' : ''}`}
              aria-expanded={enchantOpen}
              onClick={() =>
                setOpenEnchantSlot((prev) =>
                  prev === opts.enchantSlotIdx ? null : opts.enchantSlotIdx!
                )
              }
            >
              <span>{enchantOpen ? '收起附魔 ▴' : '附魔 ▾'}</span>
            </button>
          )}
        </div>

        {opts.enchantSlotIdx !== undefined && enchantOpen && (
          <div className="inv-enchant-bar">
            <div className="inv-enchant-bar-head bl-tabular">
              <span>武器机制附魔</span>
              <span style={{ color: hud.enchantScrolls > 0 ? 'var(--bl-echo)' : 'var(--bl-accent)' }}>
                {hud.enchantScrolls > 0
                  ? `消耗 1 卷轴（现有 ×${hud.enchantScrolls}）`
                  : `消耗 ${ENCHANT_SHARD_COST} 碎片（现有 ${hud.meta.vaultShards}）`}
              </span>
            </div>
            <div className="inv-enchant-pills">
              {WEAPON_ENCHANT_LIST.map((eid) => {
                const em = WEAPON_ENCHANT_META[eid];
                const isInstalled = w.enchant === eid;
                const canAfford =
                  hud.enchantScrolls > 0 || hud.meta.vaultShards >= ENCHANT_SHARD_COST;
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
                    <span>
                      {isInstalled ? '✓ ' : ''}
                      {em.shortTag}
                    </span>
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
          <div className="bl-card-inner modal-scroll-card inv-card-inner">
            {/* Clean 1-Row Header */}
            <header className="inv-header">
              <div className="inv-header-left">
                <h2 className="inv-title bl-hero-ink">ECHO-4 背包</h2>
                <div className="inv-res-pills bl-tabular">
                  <span className="inv-res-pill is-shard">碎片 {hud.meta.vaultShards}</span>
                  <span className={`inv-res-pill ${hud.enchantScrolls > 0 ? 'is-scroll' : ''}`}>
                    卷轴 ×{hud.enchantScrolls}
                  </span>
                  <span className="inv-res-pill">
                    行囊 {hud.backpack.length}/{hud.backpackCapacity}
                  </span>
                </div>
              </div>

              <button type="button" className="bl-btn is-compact is-primary" onClick={onClose}>
                <span>▶ 返回战斗 [{kInv}]</span>
              </button>
            </header>

            <div className="inv-layout modal-scroll-body">
              {/* LEFT COLUMN: Equipped Loadout */}
              <div className="inv-col">
                <div className="inv-col-head">
                  <span>已装备武器</span>
                  <span className="inv-col-sub">战局已暂停</span>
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
                          badgeText:
                            isJiahao && idx === 0
                              ? `1 号 AWM [${slotLabels[0]}]`
                              : slotMeta.badge,
                          extraHeaderRight:
                            isJiahao && idx === 0 ? (
                              <span className="inv-jiahao-lock-badge bl-tabular">
                                T{hud.jiahaoAwmTier}
                                {hud.jiahaoAwmOverclocks > 0 ? `+${hud.jiahaoAwmOverclocks}` : ''}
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
                                  <span>⇄ 换 2</span>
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
                                    <span>← 换 1</span>
                                  </button>
                                  {hud.weapons.length > 2 && (
                                    <button
                                      type="button"
                                      className="bl-btn is-compact"
                                      onClick={() => onSwapSlots(1, 2)}
                                      title="与 4 号副武器互换"
                                    >
                                      <span>→ 换 4</span>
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
                                  <span>⇄ {altElem.shortName}</span>
                                </button>
                              )}
                            </>
                          ),
                        })}
                      </div>
                    );
                  })}

                  {/* Compact Jiahao AWM Evolution Strip (Milestones collapsible) */}
                  {isJiahao && (
                    <div className="inv-jiahao-evo-card is-compact">
                      <div className="inv-jiahao-evo-head bl-tabular">
                        <span className="inv-jiahao-evo-title">
                          AWM 淬炼 T{hud.jiahaoAwmTier}
                          {hud.jiahaoAwmOverclocks > 0 ? ` (+${hud.jiahaoAwmOverclocks}超频)` : ''}
                        </span>
                        <div className="inv-jiahao-evo-right">
                          <span className="inv-jiahao-evo-xp">
                            {hud.jiahaoAwmXp}/{hud.jiahaoAwmXpNext} XP
                          </span>
                          <button
                            type="button"
                            className={`inv-mini-toggle ${awmEvoOpen ? 'is-open' : ''}`}
                            aria-expanded={awmEvoOpen}
                            onClick={() => setAwmEvoOpen((v) => !v)}
                          >
                            {awmEvoOpen ? '收起 ▴' : '里程碑 ▾'}
                          </button>
                        </div>
                      </div>
                      <div className="bl-track inv-jiahao-track">
                        <div
                          className="bl-fill is-jiahao-growth"
                          style={{ width: `${awmXpPct}%` }}
                        />
                      </div>
                      {awmEvoOpen && (
                        <>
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
                                <span
                                  key={def.field}
                                  className={`inv-jiahao-meta-pill ${lvl > 0 ? 'is-lit' : ''}`}
                                >
                                  {def.name.slice(0, 4)} LV.{lvl}
                                </span>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* Slot 3: Compact Melee Knife Card (Skin Picker Collapsible) */}
                  <div
                    className={`inv-gun-card is-compact ${hud.isKnifeActive ? 'is-equipped-active' : ''}`}
                    style={{ '--gun-color': knifeCol } as CSSProperties}
                  >
                    <div className="inv-gun-head">
                      <div className="inv-gun-head-left">
                        <span className="inv-slot-badge bl-tabular">3 号刀 [{slotLabels[2]}]</span>
                        <span className="inv-gun-name" style={{ color: knifeCol }}>
                          {knifeMeta.name}
                        </span>
                      </div>
                      <div className="inv-gun-head-right">
                        <span className="inv-knife-meta-tag">
                          移速 +14%{isJiahao ? ' · 仅弹反' : ''}
                        </span>
                      </div>
                    </div>

                    <div className="inv-knife-sub">{knifeMeta.combat.combatTag}</div>

                    <div className="inv-actions">
                      <button
                        type="button"
                        className={`bl-btn is-compact ${hud.isKnifeActive ? 'is-shield' : 'is-primary'}`}
                        disabled={hud.isKnifeActive}
                        onClick={() => onSelectSlot(3)}
                      >
                        <span>{hud.isKnifeActive ? '✓ 手持中' : '设为手持'}</span>
                      </button>
                      <button
                        type="button"
                        className={`bl-btn is-compact ${knifeSkinsOpen ? 'is-shield' : ''}`}
                        aria-expanded={knifeSkinsOpen}
                        onClick={() => setKnifeSkinsOpen((v) => !v)}
                      >
                        <span>{knifeSkinsOpen ? '收起刀皮 ▴' : '换刀皮 ▾'}</span>
                      </button>
                    </div>

                    {knifeSkinsOpen && (
                      <div className="knife-pill-row">
                        {KNIFE_SKINS.map((k) => {
                          const active = k.id === hud.knifeSkin;
                          const col =
                            theme === 'light' ? RARITY_TABLE[k.rarity].lightHex : k.accentHex;
                          return (
                            <button
                              key={k.id}
                              type="button"
                              className={`knife-pill ${active ? 'is-selected' : ''}`}
                              style={{ '--knife-color': col } as CSSProperties}
                              onClick={() => onSelectKnifeSkin(k.id)}
                            >
                              <span style={{ color: col, fontWeight: 900 }}>
                                {k.name.split(' · ')[0]}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Slot 4: Dedicated Sidearm Card (weapons[2]) */}
                  {!isJiahao &&
                    hud.weapons[2] &&
                    (() => {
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
                                  <span>← 换 2</span>
                                </button>
                                {altElem && (
                                  <button
                                    type="button"
                                    className="bl-btn is-compact is-shield"
                                    onClick={() => onToggleSlotElement(idx)}
                                  >
                                    <span>⇄ {altElem.shortName}</span>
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

              {/* RIGHT COLUMN: 4 Clean Equal Tabs */}
              <div className="inv-col">
                <div className="inv-tabs is-quad" role="tablist" aria-label="背包管理分区">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'backpack'}
                    className={`inv-tab ${activeTab === 'backpack' ? 'is-active' : ''}`}
                    onClick={() => setActiveTab('backpack')}
                  >
                    <span>行囊</span>
                    <span className="inv-tab-count bl-tabular">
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
                    <span>附近掉落</span>
                    <span className="inv-tab-count bl-tabular">{hud.nearbyGroundLoots.length}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'chips'}
                    className={`inv-tab ${activeTab === 'chips' ? 'is-active' : ''}`}
                    onClick={() => setActiveTab('chips')}
                  >
                    <span>动作芯片</span>
                    <span className="inv-tab-count bl-tabular">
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
                    <span>构筑属性</span>
                    <span className="inv-tab-count bl-tabular">{hud.appliedUpgrades.length}</span>
                  </button>
                </div>

                {hud.gameMode === 'extraction-delve' && (
                  <div
                    className="v13-secure-case-bar bl-tabular"
                    role="region"
                    aria-label="1 格量子安全箱"
                  >
                    <div className="v13-secure-case-info">
                      <span className="v13-secure-case-badge">安全箱 1/1</span>
                      {hud.secureCaseItem ? (
                        <span className="v13-secure-case-item">
                          {hud.secureCaseItem.kind === 'weapon'
                            ? `${hud.secureCaseItem.weapon.name} (${hud.secureCaseItem.weapon.itemScore})`
                            : hud.secureCaseItem.chip.name}
                        </span>
                      ) : (
                        <span className="v13-secure-case-empty">
                          空置 · 锁入装备阵亡保底入库
                        </span>
                      )}
                    </div>
                    {hud.secureCaseItem && (
                      <button
                        type="button"
                        className="bl-btn is-compact"
                        onClick={onUnlockSecureCase}
                      >
                        <span>取出</span>
                      </button>
                    )}
                  </div>
                )}

                {activeTab === 'backpack' && (
                  <div className="inv-list">
                    {hud.backpack.length > 0 && compareWeapon && (
                      <div className="inv-compare-banner">
                        <span>对比：{getGunSlotLabel(compareSlot).short}</span>
                        <strong
                          style={{
                            color:
                              theme === 'light'
                                ? RARITY_TABLE[compareWeapon.rarity].lightHex
                                : RARITY_TABLE[compareWeapon.rarity].hex,
                          }}
                        >
                          {compareWeapon.name}
                        </strong>
                        <span className="bl-tabular">({compareWeapon.itemScore})</span>
                        {isJiahao && (
                          <span className="inv-compare-hint">· 1 号 AWM 锁死，拆解直接淬炼经验</span>
                        )}
                      </div>
                    )}

                    {hud.backpack.length === 0 ? (
                      <div className="inv-empty">
                        <div className="inv-empty-title">
                          行囊为空（0/{hud.backpackCapacity}）
                        </div>
                        <div className="inv-empty-desc">
                          {isJiahao
                            ? '附近掉落可直接拆解喂给 AWM 升阶并返还碎片。'
                            : '在「附近掉落」可将 14m 内战利品收入行囊或直接替换装备。'}
                        </div>
                        {hud.nearbyGroundLoots.length > 0 && (
                          <button
                            type="button"
                            className="bl-btn is-compact is-primary"
                            onClick={() => setActiveTab('ground')}
                          >
                            <span>查看附近 {hud.nearbyGroundLoots.length} 件掉落 ▶</span>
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
                                {!isJiahao && (
                                  <>
                                    <button
                                      type="button"
                                      className="bl-btn is-compact is-primary"
                                      onClick={() => onEquipFromBackpack(bIdx, 0)}
                                    >
                                      <span>装 1</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="bl-btn is-compact is-primary"
                                      onClick={() => onEquipFromBackpack(bIdx, 1)}
                                    >
                                      <span>装 2</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="bl-btn is-compact is-primary"
                                      onClick={() => onEquipFromBackpack(bIdx, 2)}
                                    >
                                      <span>装 4</span>
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  className={`bl-btn is-compact ${isJiahao ? 'is-primary' : 'is-shield'}`}
                                  onClick={() => onSalvageFromBackpack(bIdx)}
                                >
                                  <span>
                                    {isJiahao
                                      ? `拆解淬炼 (+${getJiahaoSalvageXp(w.rarity, hud.meta.jiahaoRanks?.dragonParry ?? 0)}XP)`
                                      : '拆解'}
                                  </span>
                                </button>
                                {hud.gameMode === 'extraction-delve' && (
                                  <button
                                    type="button"
                                    className="bl-btn is-compact"
                                    onClick={() => onLockWeaponToSecureCase(bIdx)}
                                    title="锁入 1 格量子安全箱，阵亡也不会丢失"
                                  >
                                    <span>锁安全箱</span>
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
                    {hud.nearbyGroundLoots.length > 0 && compareWeapon && (
                      <div className="inv-compare-banner">
                        <span>对比：{getGunSlotLabel(compareSlot).short}</span>
                        <strong
                          style={{
                            color:
                              theme === 'light'
                                ? RARITY_TABLE[compareWeapon.rarity].lightHex
                                : RARITY_TABLE[compareWeapon.rarity].hex,
                          }}
                        >
                          {compareWeapon.name}
                        </strong>
                        <span className="bl-tabular">· 14m 内</span>
                        {isJiahao && (
                          <span className="inv-compare-hint">· 拆解直接淬炼 AWM</span>
                        )}
                      </div>
                    )}

                    {hud.nearbyGroundLoots.length === 0 ? (
                      <div className="inv-empty">
                        <div className="inv-empty-title">附近 14m 内暂无掉落</div>
                        <div className="inv-empty-desc">
                          清波、悬赏或击败 Boss 掉落光柱后，走近按 [{kInv}] 即可对比、收囊或拆解。
                        </div>
                      </div>
                    ) : (
                      hud.nearbyGroundLoots.map((entry) => (
                        <div key={entry.id}>
                          {renderWeaponCard(entry.weapon, {
                            badgeText: `地面 ${entry.distance.toFixed(1)}m`,
                            compareTo: compareWeapon,
                            actions: (
                              <>
                                <button
                                  type="button"
                                  className="bl-btn is-compact is-shield"
                                  disabled={isBackpackFull}
                                  onClick={() => onStowGroundLoot(entry.id)}
                                >
                                  <span>{isBackpackFull ? '行囊已满' : '收入行囊'}</span>
                                </button>
                                {!isJiahao && (
                                  <>
                                    <button
                                      type="button"
                                      className="bl-btn is-compact is-primary"
                                      onClick={() => onEquipGroundLootDirect(entry.id, 0)}
                                    >
                                      <span>装 1</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="bl-btn is-compact is-primary"
                                      onClick={() => onEquipGroundLootDirect(entry.id, 1)}
                                    >
                                      <span>装 2</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="bl-btn is-compact is-primary"
                                      onClick={() => onEquipGroundLootDirect(entry.id, 2)}
                                    >
                                      <span>装 4</span>
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  className={`bl-btn is-compact ${isJiahao ? 'is-primary' : 'is-danger'}`}
                                  onClick={() => onSalvageGroundLoot(entry.id)}
                                >
                                  <span>
                                    {isJiahao
                                      ? `拆解淬炼 (+${getJiahaoSalvageXp(entry.weapon.rarity, hud.meta.jiahaoRanks?.dragonParry ?? 0)}XP)`
                                      : '拆解'}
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
                      <div className="inv-col-head">
                        <span>
                          已装芯片（{hud.equippedChips.length}/{MAX_EQUIPPED_CHIPS}）
                        </span>
                        <span className="inv-col-sub">动作自动联动</span>
                      </div>
                      <div className="v13-chip-slot-grid">
                        {[0, 1, 2].map((slotIdx) => {
                          const chip = hud.equippedChips[slotIdx] ?? null;
                          if (!chip) {
                            return (
                              <div key={slotIdx} className="v13-chip-slot is-empty">
                                <span className="inv-chip-empty-label">槽 #{slotIdx + 1} · 空</span>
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
                                <span
                                  className="bl-tag"
                                  style={{ borderColor: col, color: col, fontSize: 10, padding: '0 5px' }}
                                >
                                  #{slotIdx + 1} {rar.name}
                                </span>
                                <span className="bl-tabular" style={{ fontSize: 10, color: 'var(--bl-text-muted)' }}>
                                  {chip.cooldown}s
                                </span>
                              </div>
                              <div className="v13-chip-formula">
                                <span style={{ color: tMeta.accentHex }}>{tMeta.shortLabel}</span>
                                <span style={{ color: 'var(--bl-text-muted)' }}>→</span>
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
                      <div className="inv-col-head">
                        <span>
                          芯片备用仓（{hud.chipInventory.length}/{MAX_CHIP_INVENTORY}）
                        </span>
                        <span className="inv-col-sub">精英 / 魔方 / 深潜掉落</span>
                      </div>
                      {hud.chipInventory.length === 0 ? (
                        <div className="inv-empty is-compact">
                          <div className="inv-empty-title">备用仓暂无芯片</div>
                          <div className="inv-empty-desc">
                            击败精英、破坏魔方外甲或清完逃生塔/深潜房间后掉落。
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
                                    <span
                                      className="bl-tag"
                                      style={{ borderColor: col, color: col, fontSize: 10, padding: '0 5px' }}
                                    >
                                      {rar.name}
                                    </span>
                                    <span style={{ color: tMeta.accentHex }}>{tMeta.shortLabel}</span>
                                    <span style={{ color: 'var(--bl-text-muted)' }}>→</span>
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
                                      <span>+ 装配</span>
                                    </button>
                                  ) : (
                                    [0, 1, 2].map((sIdx) => (
                                      <button
                                        key={sIdx}
                                        type="button"
                                        className="bl-btn is-compact is-primary"
                                        onClick={() => onEquipChip(chip.id, sIdx)}
                                      >
                                        <span>换 #{sIdx + 1}</span>
                                      </button>
                                    ))
                                  )}
                                  {hud.gameMode === 'extraction-delve' && (
                                    <button
                                      type="button"
                                      className="bl-btn is-compact"
                                      onClick={() => onLockChipToSecureCase(chip.id)}
                                    >
                                      <span>锁安全箱</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="bl-btn is-compact is-shield"
                                    onClick={() => onSalvageChip(chip.id)}
                                  >
                                    <span>拆解 +{salvageAmt}</span>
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
                      <div className="inv-col-head">
                        <span>
                          {isJiahao
                            ? `战术投掷 · 磁吸 C4 [${formatKeyCode(kb.grenade)}]`
                            : `战术手雷 [${formatKeyCode(kb.grenade)}]`}
                        </span>
                        {isJiahao && <span className="inv-col-sub">投掷后再次按键引爆</span>}
                      </div>
                      {!isJiahao && (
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
                                <span style={{ color: g.accentHex, fontWeight: 900 }}>{g.name}</span>
                                <span style={{ fontSize: 10, color: 'var(--bl-text-muted)' }}>
                                  {g.tag} · {g.cooldown}s
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="inv-build-box">
                      <div className="inv-col-head">
                        <span>实战属性</span>
                        <span className="inv-col-sub bl-tabular">
                          风格 {hud.styleRank} (增伤 ×{hud.styleDamageMult.toFixed(2)} · 冷却 ×
                          {hud.styleCooldownRate.toFixed(2)})
                        </span>
                      </div>
                      <div className="inv-stats-grid bl-tabular">
                        <div className="inv-stat-cell">
                          <span>护盾</span>
                          <strong style={{ color: 'var(--bl-shield)' }}>
                            {hud.shield}/{hud.maxShield}
                          </strong>
                        </div>
                        <div className="inv-stat-cell">
                          <span>生命</span>
                          <strong style={{ color: 'var(--bl-danger-text)' }}>
                            {hud.hp}/{hud.maxHp}
                          </strong>
                        </div>
                        <div className="inv-stat-cell">
                          <span>移速</span>
                          <strong>{hud.playerStats.moveSpeed.toFixed(1)} m/s</strong>
                        </div>
                        <div className="inv-stat-cell">
                          <span>全伤害</span>
                          <strong style={{ color: 'var(--bl-accent)' }}>
                            ×{hud.playerStats.damageMult.toFixed(2)}
                          </strong>
                        </div>
                        <div className="inv-stat-cell">
                          <span>射速</span>
                          <strong>×{hud.playerStats.fireRateMult.toFixed(2)}</strong>
                        </div>
                        <div className="inv-stat-cell">
                          <span>换弹</span>
                          <strong>×{hud.playerStats.reloadSpeedMult.toFixed(2)}</strong>
                        </div>
                        <div className="inv-stat-cell">
                          <span>暴击</span>
                          <strong style={{ color: 'var(--bl-warn-text)' }}>
                            +{Math.round(hud.playerStats.critChanceBonus * 100)}% / +
                            {hud.playerStats.critMultBonus.toFixed(2)}×
                          </strong>
                        </div>
                        <div className="inv-stat-cell">
                          <span>元素 / 穿透</span>
                          <strong style={{ color: 'var(--bl-echo)' }}>
                            ×{hud.playerStats.elementBonus.toFixed(2)} / +{hud.playerStats.pierceBonus}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <div className="inv-build-box">
                      <div className="inv-col-head">
                        <span>本局强化（{hud.appliedUpgrades.length}）</span>
                      </div>
                      {upgradeCounts.length === 0 ? (
                        <div className="inv-empty-inline">
                          尚未装配强化，清波后三选一强化将显示在此。
                        </div>
                      ) : (
                        <div className="inv-mod-grid is-two-col">
                          {upgradeCounts.map(({ def, count }) => {
                            const rar = RARITY_TABLE[def.rarity];
                            const col = theme === 'light' ? rar.lightHex : rar.hex;
                            return (
                              <div
                                key={def.id}
                                className={`inv-mod-chip ${def.isChaos ? 'is-chaos' : ''}`}
                                style={{ '--mod-color': col } as CSSProperties}
                              >
                                <div className="inv-mod-head">
                                  <span
                                    className="inv-mod-name"
                                    style={{ color: def.isChaos ? 'var(--bl-accent)' : col }}
                                  >
                                    {def.isChaos ? '⚠ ' : ''}
                                    {def.name}
                                    {count > 1 ? ` ×${count}` : ''}
                                  </span>
                                  <span className="inv-mod-tag">{def.tag}</span>
                                </div>
                                <div className="inv-mod-desc">{def.desc}</div>
                                {def.isChaos && def.penaltyDesc && (
                                  <div className="inv-mod-penalty">⚠ {def.penaltyDesc}</div>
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
