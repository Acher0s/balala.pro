"use client";

import { Ban, Check } from "lucide-react";
import { createContext, type ReactNode, useContext, useState } from "react";
import { EditionCard } from "@/components/edition-card";
import { colourOf, EffectText } from "@/components/effect-text";
import type { EditionId } from "@/data/game-types";
import type { ArtItem, SeedArt } from "./art";

export const ArtContext = createContext<SeedArt | null>(null);

export function useArt(): SeedArt {
  const art = useContext(ArtContext);
  if (!art) throw new Error("useArt outside <ArtContext>");
  return art;
}

/** Card width on the page: the game's 2× sprites at half size, so a queue fits on screen. */
const CARD_W = 71;
const CARD_H = 95;

const RARITY_NAME = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  legendary: "Legendary",
};

function Tooltip({
  colour,
  title,
  badges,
  children,
  hidden,
}: {
  colour: string;
  title: string;
  badges: { label: string; colour: string }[];
  children?: ReactNode;
  /** Kept closed even while hovered (e.g. right after the card was clicked). */
  hidden?: boolean;
}) {
  return (
    <span
      role="tooltip"
      className={`pointer-events-none invisible absolute bottom-full left-1/2 z-30 mb-2 flex w-56 -translate-x-1/2 flex-col items-center gap-1.5 rounded-xl border-2 bg-[#3a5055] p-2.5 text-center opacity-0 shadow-xl transition-opacity ${
        hidden
          ? ""
          : "group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
      }`}
      style={{ borderColor: colour }}
    >
      <span className="text-sm font-bold text-white">{title}</span>
      {children}
      <span className="flex flex-wrap justify-center gap-1">
        {badges.map((b) => (
          <span
            key={b.label}
            className="rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white"
            style={{ background: b.colour }}
          >
            {b.label}
          </span>
        ))}
      </span>
    </span>
  );
}

const EDITION_COLOUR = "#4f6367";

/** A sprite, or a stack of full-card layers, at card size. */
function Layers({ layers, alt }: { layers: string[]; alt: string }) {
  return (
    <span
      className="relative block"
      style={{ width: CARD_W, height: CARD_H }}
      role="img"
      aria-label={alt}
    >
      {layers.map((src, i) => (
        // biome-ignore lint/performance/noImgElement: tiny static pixel art
        <img
          // biome-ignore lint/suspicious/noArrayIndexKey: layers are positional
          key={i}
          src={src}
          alt=""
          width={CARD_W}
          height={CARD_H}
          className="absolute inset-0"
          style={{ margin: 0, maxWidth: "none" }}
          loading="lazy"
        />
      ))}
    </span>
  );
}

function Picture({
  layers,
  overlays,
  edition,
  alt,
}: {
  layers: string[];
  overlays: string[];
  edition?: string;
  alt: string;
}) {
  if (edition)
    return (
      <EditionCard
        layers={layers}
        overlays={overlays}
        edition={edition as EditionId}
        alt={alt}
        width={CARD_W}
        height={CARD_H}
        pixelated={false}
      />
    );
  return <Layers layers={[...layers, ...overlays]} alt={alt} />;
}

/** A label under a card: its place in the queue, and a note such as "skipped". */
function Caption({ index, note }: { index?: number; note?: ReactNode }) {
  if (index === undefined && !note) return null;
  return (
    <span className="flex flex-col items-center text-[11px] leading-tight text-fd-muted-foreground">
      {index !== undefined && <span className="font-mono">#{index}</span>}
      {note}
    </span>
  );
}

/**
 * One rolled item, drawn like the game: the card, its edition's shine and its stickers, with
 * its name and effect on hover.
 */
export function ItemCard({
  itemKey,
  edition,
  stickers = [],
  index,
  note,
  dim,
  highlight,
  onBlock,
  ring,
  extra,
}: {
  itemKey: string;
  edition?: string;
  stickers?: string[];
  index?: number;
  note?: ReactNode;
  /** Faded art, e.g. a joker the pool flags keep out for now. */
  dim?: boolean;
  /** Ringed, e.g. the joker the seek box looks for. */
  highlight?: boolean;
  /** Clicking blocks the card at this position (that slot rolls again). */
  onBlock?: () => void;
  /** An outline around the card, in this colour; dashed for something less certain. */
  ring?: { colour: string; dashed?: boolean };
  /** More in the hover card, under the effect. */
  extra?: ReactNode;
}) {
  const art = useArt();
  // After a click blocks the card, its hover card stays closed until the pointer leaves it.
  const [quiet, setQuiet] = useState(false);
  const item: ArtItem | undefined = art.items[itemKey];
  if (!item)
    return (
      <span className="flex w-[71px] flex-col items-center gap-1">
        <span className="flex h-[95px] w-[71px] items-center justify-center rounded border text-[10px]">
          {itemKey}
        </span>
        <Caption index={index} note={note} />
      </span>
    );
  const stickerItems = stickers.flatMap((s) => art.items[s] ?? []);
  const colour = colourOf(item);
  const ed = edition ? art.editions[edition] : undefined;
  const badges = [
    { label: item.rarity ? RARITY_NAME[item.rarity] : item.kind, colour },
    ...(ed ? [{ label: ed.name, colour: EDITION_COLOUR }] : []),
    ...stickerItems.map((s) => ({
      label: s.name,
      colour: s.colour ?? "#6b7f84",
    })),
    ...(item.source !== "vanilla"
      ? [{ label: "Multiplayer", colour: "#ac3232" }]
      : []),
  ];
  const small = item.w < 100;
  return (
    <span
      data-index={index}
      className={`group relative flex w-[71px] flex-col items-center gap-1 rounded-md ${highlight ? "outline outline-2 outline-offset-2 outline-fd-primary" : ""}`}
      style={
        // The seek box's ring wins over the card's own.
        ring && !highlight
          ? {
              outline: `3px ${ring.dashed ? "dashed" : "solid"} ${ring.colour}`,
              outlineOffset: 3,
            }
          : undefined
      }
    >
      <button
        type="button"
        onClick={
          onBlock &&
          ((e) => {
            // Close the hover card: the card under the pointer is now a different one.
            e.currentTarget.blur();
            setQuiet(true);
            onBlock();
          })
        }
        onMouseLeave={() => setQuiet(false)}
        aria-label={onBlock ? `Block ${item.name}` : undefined}
        className={`relative flex h-[95px] w-[71px] items-center justify-center rounded transition-transform ${dim ? "opacity-60 grayscale-[40%]" : ""} hover:-translate-y-1 focus:-translate-y-1 ${onBlock ? "cursor-pointer" : ""}`}
      >
        {onBlock && (
          <span
            aria-hidden
            className={`pointer-events-none absolute -top-1.5 -right-1.5 z-10 hidden size-5 items-center justify-center rounded-full bg-[#fe5f55] text-white shadow ${quiet ? "" : "group-hover:flex"}`}
          >
            <Ban className="size-3.5" />
          </span>
        )}
        {small ? (
          // biome-ignore lint/performance/noImgElement: tiny static pixel art
          <img
            src={item.image}
            alt={item.name}
            width={item.w}
            height={item.h}
            style={{ imageRendering: "pixelated", margin: 0 }}
          />
        ) : (
          <Picture
            layers={[item.image]}
            overlays={stickerItems.flatMap((s) =>
              s.overlay ? [s.overlay] : [],
            )}
            edition={edition}
            alt={[item.name, ed?.name, ...stickerItems.map((s) => s.name)]
              .filter(Boolean)
              .join(", ")}
          />
        )}
      </button>
      <Caption index={index} note={note} />
      <Tooltip colour={colour} title={item.name} badges={badges} hidden={quiet}>
        <EffectText lines={item.text} />
        {ed && (
          <span className="mt-1 border-t border-white/20 pt-1">
            <EffectText lines={ed.text} />
          </span>
        )}
        {extra && (
          <span className="mt-1 border-t border-white/20 pt-1 text-xs text-white">
            {extra}
          </span>
        )}
        {onBlock && (
          <span className="mt-1 border-t border-white/20 pt-1 text-xs font-semibold text-[#ff9a00]">
            Click to block it here: this slot rolls again, as if you had it now.
            Later copies stay.
          </span>
        )}
      </Tooltip>
    </span>
  );
}

/** A playing card from the shop (Magic Trick / Illusion). */
export function PlayingCardCard({
  card,
  enhancement,
  edition,
  seal,
  index,
  note,
}: {
  card: string;
  enhancement?: string;
  edition?: string;
  /** Seal key: "Gold", "Red", "Blue" or "Purple". */
  seal?: string;
  index?: number;
  note?: ReactNode;
}) {
  const art = useArt();
  const front = art.cards[card];
  const enh = enhancement ? art.items[enhancement] : undefined;
  const ed = edition ? art.editions[edition] : undefined;
  const sl = seal ? art.items[seal] : undefined;
  const layers = [
    enh?.image ?? art.base,
    ...(enhancement === "m_stone" || !front ? [] : [front.image]),
  ];
  const name = [front?.name ?? card, enh?.name, ed?.name, sl?.name]
    .filter(Boolean)
    .join(", ");
  return (
    <span className="group relative flex w-[71px] flex-col items-center gap-1">
      <button
        type="button"
        className="flex h-[95px] w-[71px] items-center justify-center rounded transition-transform hover:-translate-y-1 focus:-translate-y-1"
      >
        <Picture
          layers={layers}
          overlays={sl?.overlay ? [sl.overlay] : []}
          edition={edition}
          alt={name}
        />
      </button>
      <Caption index={index} note={note} />
      <Tooltip
        colour="#6b7f84"
        title={front?.name ?? card}
        badges={[
          { label: "Playing card", colour: "#6b7f84" },
          ...(enh ? [{ label: enh.name, colour: "#6b7f84" }] : []),
          ...(ed ? [{ label: ed.name, colour: EDITION_COLOUR }] : []),
          ...(sl ? [{ label: sl.name, colour: colourOf(sl) }] : []),
        ]}
      >
        {enh && <EffectText lines={enh.text} />}
        {sl && <EffectText lines={sl.text} />}
      </Tooltip>
    </span>
  );
}

/**
 * A voucher you can mark as bought, drawn like the Shop slot odds tool's toggles: bought has
 * the game's orange (attention) border and a check; not bought is dashed, faded and grey.
 */
export function VoucherTile({
  itemKey,
  on,
  onClick,
  children,
}: {
  itemKey: string;
  on: boolean;
  onClick: () => void;
  /** Extra controls under the tile (e.g. which shop slot it was bought at). */
  children?: ReactNode;
}) {
  const art = useArt();
  const item = art.items[itemKey];
  const name = item?.name ?? itemKey;
  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        aria-pressed={on}
        title={`${name}: ${on ? "bought. Click to unbuy." : "not bought. Click if you bought it."}`}
        onClick={onClick}
        className={`relative flex w-24 flex-col items-center gap-1 rounded-lg border-2 p-1.5 text-center text-xs leading-tight transition ${
          on
            ? "border-[#ff9a00] bg-[#ff9a00]/15 font-semibold"
            : "border-dashed text-fd-muted-foreground hover:border-fd-muted-foreground hover:bg-fd-accent"
        }`}
      >
        {item && (
          // biome-ignore lint/performance/noImgElement: small pixel-art card
          <img
            src={item.image}
            alt=""
            className={`h-[95px] w-[71px] transition ${on ? "" : "opacity-35 grayscale"}`}
            style={{ imageRendering: "pixelated", margin: 0 }}
          />
        )}
        {on && (
          <span
            aria-hidden
            className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-[#ff9a00] text-white shadow"
          >
            <Check className="size-3.5" />
          </span>
        )}
        <span>{name}</span>
      </button>
      {children}
    </div>
  );
}
