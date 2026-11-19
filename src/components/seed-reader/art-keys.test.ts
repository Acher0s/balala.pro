import { describe, expect, it } from "vitest";
import { listItemEntries } from "@/data/game";
import { ART_ALIASES, ART_KINDS, wantedKeys } from "./art-keys";
import { seedArt } from "./index";

describe("seed reader art", () => {
  it("has art for every card the pools and rulesets can show", () => {
    const have = new Set(
      ART_KINDS.flatMap((kind) =>
        listItemEntries(kind)
          .filter(([, item]) => item.image)
          .map(([, item]) => item.key),
      ),
    );
    for (const [key, alias] of Object.entries(ART_ALIASES))
      if (have.has(alias.from)) have.add(key);
    // "UNAVAILABLE" is a pool placeholder, not a card.
    const missing = [...wantedKeys()].filter(
      (k) => k !== "UNAVAILABLE" && !have.has(k),
    );
    expect(missing).toEqual([]);
  });

  it("gives the aliased cards the art and their own names", () => {
    const { items } = seedArt();
    expect(items.j_mp_reserved_parking.image).toBe(
      items.j_reserved_parking.image,
    );
    expect(items.tag_mp_ward.image).toBe(items.tag_ethereal.image);
    expect(items.tag_mp_ward.name).toBe("Ward Tag");
  });
});
