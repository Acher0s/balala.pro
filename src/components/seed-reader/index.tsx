import {
  baseCardImage,
  getEdition,
  listItemEntries,
  listPlayingCards,
} from "@/data/game";
import type { ArtItem, SeedArt } from "./art";
import { ART_ALIASES, ART_KINDS, wantedKeys } from "./art-keys";
import { SeedReader as SeedReaderClient } from "./seed-reader";

/** Card art and text for the reader, keyed the way the game names things, from the site's data. */
export function seedArt(): SeedArt {
  const wanted = wantedKeys();
  const items: Record<string, ArtItem> = {};
  for (const kind of ART_KINDS)
    for (const [, item] of listItemEntries(kind)) {
      if (
        !wanted.has(item.key) &&
        !(kind === "stake" && item.source === "vanilla")
      )
        continue;
      items[item.key] = {
        name: item.name,
        kind: item.kind,
        image: item.image,
        w: item.w,
        h: item.h,
        text: item.text,
        rarity: item.rarity,
        overlay: item.overlay,
        colour: item.colour,
        source: item.source,
      };
    }
  for (const [key, alias] of Object.entries(ART_ALIASES)) {
    const from = items[alias.from];
    if (!wanted.has(key) || !from) continue;
    items[key] = {
      ...from,
      name: alias.name ?? from.name,
      text: alias.text ?? from.text,
    };
  }
  return {
    items,
    cards: Object.fromEntries(
      listPlayingCards().map(([key, c]) => [
        key,
        { image: c.image, name: `${c.value} of ${c.suit}` },
      ]),
    ),
    base: baseCardImage,
    editions: Object.fromEntries(
      ["foil", "holo", "polychrome", "negative"].map((e) => [e, getEdition(e)]),
    ),
  };
}

/** The seed reader (its own page, /seed-reader). Everything is worked out in the browser. */
export function SeedReader() {
  return <SeedReaderClient art={seedArt()} />;
}
