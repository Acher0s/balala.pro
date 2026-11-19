import type { ItemKind } from "@/data/game";
import type { EffectLine } from "@/data/game-types";
import pools from "@/lib/seed/pools.generated.json";
import { PATCHES } from "@/lib/seed/rulesets";

/** Every key the reader can show: the pools, the rulesets' own cards, and stickers. */
export function wantedKeys(): Set<string> {
  const keys = new Set<string>([
    ...Object.values(pools.jokers).flat(),
    ...pools.tarots,
    ...pools.planets.map((p) => p.key),
    ...pools.spectrals.map((s) => s.key),
    ...pools.vouchers.map((v) => v.key),
    ...pools.boosters.map((b) => b.key),
    ...pools.enhancements,
    ...Object.keys(pools.enhancementGates),
    ...pools.tags.map((t) => t.key),
    "eternal",
    "Gold",
    "Red",
    "Blue",
    "Purple",
    "perishable",
    "rental",
    "b_ghost",
    "stake_white",
  ]);
  for (const patch of PATCHES)
    for (const ruleset of patch.rulesets) {
      for (const list of Object.values(ruleset.added.jokers ?? {}))
        for (const key of list ?? []) keys.add(key);
      for (const key of [
        ...(ruleset.added.Planet ?? []),
        ...(ruleset.added.Spectral ?? []),
        ...(ruleset.added.boosters ?? []),
        ...(ruleset.added.tags ?? []),
        ...(ruleset.added.vouchers ?? []).map((v) => v.key),
      ])
        keys.add(key);
    }
  return keys;
}

export const ART_KINDS: ItemKind[] = [
  "joker",
  "tarot",
  "planet",
  "spectral",
  "voucher",
  "booster",
  "enhancement",
  "tag",
  "sticker",
  "seal",
  "stake",
  "deck",
];

/** A mod card shown with another card's art, and its own name and text when it has them. */
export interface ArtAlias {
  from: string;
  name?: string;
  text?: EffectLine[];
}

/**
 * Mod cards drawn with a vanilla card's sprite: no atlas of their own (so the vanilla sheet at
 * the same position). They have no entry of their own in the site's data:
 * scripts/import-game.ts only imports mod cards that have their own text, from the mod
 * installed in Balatro's Mods folder.
 */
export const ART_ALIASES: Record<string, ArtAlias> = {
  // 1.0.6 (objects/jokers/standard/reserved_parking.lua): pos 6,13 on the Jokers sheet, and
  // loc_vars returns j_reserved_parking, so the game shows the vanilla card.
  j_mp_reserved_parking: { from: "j_reserved_parking" },
  // objects/vouchers/manhunt_vouchers.lua: pos 5,2 and 5,3 on the Vouchers sheet, no text of
  // their own. Never offered (in_pool is false outside Manhunt), but Small World lists them.
  v_mp_hieroglyph_manhunt: { from: "v_hieroglyph" },
  v_mp_petroglyph_manhunt: { from: "v_petroglyph" },
  // objects/tags/ward.lua: the Ethereal Tag's sprite (pos 3,3), with its own text.
  tag_mp_ward: {
    from: "tag_ethereal",
    name: "Ward Tag",
    text: [
      [{ t: "Gives a free" }],
      [{ t: "Jumbo Spectral Pack", c: "spectral" }],
    ],
  },
};
