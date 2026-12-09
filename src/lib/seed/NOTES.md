# Seed reader: how it's built and what isn't confirmed

The reader ports Balatro's RNG (`functions/misc_functions.lua`: pseudohash, pseudoseed,
pseudorandom, pseudorandom_element) and LuaJIT's `math.random` (TW223) to TypeScript, then
applies what Steamodded 26.1002.0, MultiplayerAPI (The Order: `api/the_order/`,
`lovely/TheOrder.toml`, `lovely/pool_gating.toml`) and MultiplayerPvP 1.0.5 (the Balanced
ruleset) change. 1.0.6 and later are patches of their own; see their sections below.

## 1.0.9

BalatroMultiplayerPvP and MultiplayerAPI v1.0.8..v1.0.9, same Steamodded (26.1002.0).

- Reserved Parking is vanilla again in every ruleset. `layers/balanced.lua` no longer bans
  `j_reserved_parking` or lists `j_mp_reserved_parking`; both moved to
  `layers/balanced_parking.lua`, which no ruleset lists. MPAPI auto-gates a joker listed in a
  layer's `reworked_jokers` on those layers (`api/layers/pool_gating.lua`), so the mod's one is
  removed from the Commons, and the pools are back to 1.0.5's jokers (with 1.0.6's tags, packs
  and Manhunt vouchers).
- Small World's first shop (`layers/smallworld.lua`, a `Game:start_run` hook, fresh runs only):
  the ante-1 vouchers that the cull banned are removed (and their `spawn` cleared), and if any
  were, `SMODS.get_next_vouchers(offers)` tops the shop up from the culled pool, drawing more
  `Voucher0` rolls. Every later voucher moves on by those rolls. `RulesetDef.firstShopCulled`.
  The ante-1 tags are still swapped as in 1.0.6.
- Everything else is lobby options (`lib/lobby_settings.lua`; `ranked` locks The Order through
  `lobby_settings` instead of `force_lobby_options`), the timer, the queue HUD and the score
  preview. Smallerworld and per-player seeds are unchanged. No new log opcodes.

Not checked against a real 1.0.9 match yet.

## 1.0.7 and 1.0.8

One patch (`pvp-1.0.8`, `versions` 1.0.7 and 1.0.8) with 1.0.6's pools: the diff of both repos
v1.0.6..v1.0.8 (Steamodded still 26.1002.0) changes nothing in `api/the_order/`, the layers'
cards or bans, the game mode, or the lovely patches the reader follows. Not checked against a
1.0.7 or 1.0.8 match yet.

- Seeds: the server now picks match seeds, and they're longer than the game's 8 letters
  (MPAPI 960e373 sizes the end screen for 16). pseudohash takes any length, so only the page's
  input changed (16 letters and digits). Lobbies can set a seed (still 8, the text box) or give
  each player their own (`different_seeds`, in `lobby_info.options`); the replay reads each
  log's own `run_info` seed either way.
- Small World: the legacy option is gone (the voucher count always starts at 2) and the
  private-lobby option Smallerworld culls the survivors a second time, shuffled on
  "<pool>_mp_smallworld2", before the upgrade and Cavendish bans (`ReaderSettings.smallerWorld`,
  a checkbox on the page). The log doesn't record it, so `findBlocksMatch` replays a 1.0.7+
  Small World match both ways and keeps Smallerworld when it gives fewer misses over both logs.
- Joker tokens (`play`, `joker_hit`) carry the stickers after the edition:
  `key|edition|eternal|perishable|rental|pinned`, each part only when it applies. The replay
  takes the edition from the parts that are editions.
- New opcodes `final_jokers` and `final_vouchers` (end of run, for the site's viewer): not read.

## 1.0.6

Read from the diff of BalatroMultiplayerPvP and BalatroMultiplayerAPI v1.0.5..v1.0.6 (both
tagged 2026-11-19; Steamodded is still 26.1002.0). Not checked against a 1.0.6 match yet.

- Unchanged: MPAPI `api/the_order/`, `api/layers/`, `api/ruleset/`, every `lovely/` patch, the
  Attrition bans and the log's `schema_version` (1).
- Balanced (and so Expanded and Small World) bans Reserved Parking for the mod's
  (`objects/jokers/standard/reserved_parking.lua`): a Common, loaded after Hanging Chad, so the
  Common pool gains a card at its end and every Common draw moves. It rolls "parking", which no
  queue shows.
- The mod's own content is now the `multiplayer_content` layer (Expanded and Small World list
  it, Balanced doesn't) and the catch-all gate in `layers/_layers.lua` is always off. The
  layer lists the same jokers, Asteroid and the Manhunt vouchers as before, but not the Ward
  Tag or the Giga Standard Pack, so both are out of the pools (the tag pool is one shorter)
  and out of Small World's cull (it skips what `MPAPI.should_exclude_from_pool` drops), which
  changes the Tag and Booster shuffles. Orange Deck still makes the Giga pack by key.
- Small World's `Tag:init` now writes a culled blind tag's replacement back into
  `round_resets.blind_tags`, so a skip gives the tag that was shown (in 1.0.5 it rolled
  `Tagreplace10` again). The reader's one swap per tag is now what the game does.
- The lobby avatar bug is fixed (MPAPI 34ceb7e, "keep Lobby Info from hiding avatar jokers
  from the shop"): Lobby Info fills its cards once its overlay is up, and a grid leaves its
  cards alone once its UIBox is gone. `AVATAR_BUG` stays 1.0.5 only.
- New opcode `joker_hit` (`api/replay/generic_codes.lua`): `[source, created, destroyed]`, with
  source `wraith`, `judgement`, `soul`, `riffraff`, `ankh` or `invisible` and joker tokens,
  logged just after the effect. The replay checks the jokers it made for Wraith, Judgement, The
  Soul and Riff-raff there, and takes the game's in place of a wrong one (Ankh and Invisible
  aren't modelled). Without it they're checked at the next hand, as before.

## Confirmed against the game

`pseudo.test.ts` checks the port against a real save (seed 94VJ9P47, no Order): the hashed
seed, four streams' saved states, the ante-1 voucher, both blind tags (with the exact resample
streams the save used), the first shop's two cards and its second pack. `lua-random.test.ts`
checks the 32-bit generator against a BigInt port of LuaJIT's C code.

## Read from the mod's code, not checked against an Order game

No save or log with The Order on and known shop contents was at hand, so the Order-specific
keys and logic come from reading the code:

- The seed gets a leading `*` (TheOrder.toml), so `ABC` is hashed as `*ABC`.
- Card creation runs with the ante set to 0. Consumables use `key_append` = their set
  (`TarotTarot0`) in the shop, or `<set>_pack` (`TarotTarot_pack0`) in packs. Jokers drop their
  key_append, so every joker rolls rarity on `rarity0` and draws from `Joker<r>0`; legendaries
  from `Joker4`.
- A shop or pack joker rolls `_etperJoker<r>0` (and `_rentJoker<r>0` on Gold Stake) first, and
  takes it from `Joker<r>0_sticker` if it got a sticker. Its edition is `ediJoker<r>0[_sticker]`,
  which moves on even when the pick is unavailable.
- Judgement on Black Stake and up rolls its rarity from `order_jud_rarity`.
- Vouchers use the culled pair pool and `Voucher0`; skip tags are unchanged (`Tag<ante>`).
- Packs are `shop_pack0`; shop types are `cdt0`.
- Base and Enhanced cards keep `key_append = 'sho'` (`frontsho0`, `Enhancedsho0`).

## Bans and reworks

- Bans come from the ruleset and the game mode (MPAPI.ApplyBans). Attrition, the only PvP game
  mode, bans Mr. Bones, Luchador, Matador, Chicot, Hieroglyph, Petroglyph, Director's Cut,
  Retcon and the Boss Tag. Balanced adds Hanging Chad, Bloodstone and Justice. A banned card
  keeps its slot in its pool as UNAVAILABLE: a roll that lands on it takes the next entry of
  the same queue (for jokers, the sticker roll is redone and the edition queue moves on too).
  Banned voucher pairs become one UNAVAILABLE slot that's rolled past; the Boss Tag's slot
  retries on its "Tag<ante>_resample<n>" stream.
- Reworks live in Balanced: Glass (numbers only), the mod's Hanging Chad (no RNG) and
  Bloodstone (its own "bloodstone" streams), and The Order's Uncommon/Rare Tags (still a forced
  rarity from the stickerless queue). None of them draws from a stream the reader shows. The
  Wraith and Ouija reworks belong to other layers, not Balanced.
- Consumables made outside packs share the shop queues under The Order (their key_append
  becomes the set): The Emperor, Purple Seals, Cartomancer and Hallucination take Tarots from
  "TarotTarot0"; The High Priestess and Blue Seals take Planets from "PlanetPlanet0"; Sixth
  Sense and Séance take Spectrals from "SpectralSpectral0".

## Expanded

Expanded (`rulesets/expanded.lua`) is the Balanced, Expanded and Expanded Draft layers, with
`multiplayer_content = true`, so every PvP card that no layer owns is in the pools (the mod's
isolation gate in `layers/_layers.lua`). Mod cards go after the vanilla ones in the order
Steamodded injects them: the order they register, which is the order `core.lua` loads the
folders (`objects/jokers`, then `jokers/sandbox`, `jokers/standard`, …) with files sorted by
name. Cards a ruleset can't use (sandbox, experimental, traps, Wraith rework) are removed.

- Common: Defensive Joker (banned), Pacifist, Penny Pincher, Pizza, Taxes, Hanging Chad.
- Uncommon: Conjoined Joker (banned), Let's Go Gambling, Skip-Off, Speedrun (banned),
  Bloodstone, Seltzer, Ticket, Turtle Bean.
- Planet: Asteroid. Spectral: the mod's Ouija (vanilla Ouija is banned).
- Banned vanilla: Ticket, Seltzer, Turtle Bean, Ouija, plus Balanced's and Attrition's.
- Penny Pincher's `in_pool` is `PVP.GAME.pincher_unlock`, set at the first PvP blind, so its
  slot is skipped until then. The page lets you say when that happened.
- The Manhunt vouchers and the Ward Tag are in the pools but their `in_pool` is false: they're
  slots that are never picked. The vouchers make the folded voucher list 17 slots instead of 16,
  and the Ward makes the tag pool 25, so Expanded's voucher and tag rolls differ from Balanced's.
- Stakes are Expanded Draft's: White, Green, Black, Purple, Gold and the mod's Spectral+, which
  has Eternals, Perishables and Rentals like Gold.
- Pizza, Seltzer and Turtle Bean can't be Eternal; Taxes can't be Perishable.

## Small World

Small World (`rulesets/smallworld.lua`) is Expanded's layers plus `layers/smallworld.lua`, so its
pools, bans and stakes start as Expanded's. On `apply_bans` (`MPAPI.ApplyBans`, which runs after
`start_run`) the layer culls:

- It builds one list per pool from `G.P_CENTERS` and `G.P_TAGS`: each joker rarity (`Joker1` to
  `Joker4`), Tarot, Planet, Spectral, Voucher, Booster and Tag. It leaves out cards already in
  `G.GAME.banned_keys`, cards with `requires` (upgrade vouchers) or `hidden` (The Soul, Black
  Hole), Cavendish, and mod cards the ruleset excludes. Cards whose `in_pool` is false are kept
  (Penny Pincher, the Manhunt voucher, the Ward Tag): the ruleset lists them in `closed`. Orange
  Deck's Giga Standard Pack is a Booster with weight 0, so it counts too (`added.boosters`).
- It sorts each list by key, then runs `pseudoshuffle(list, pseudoseed("<pool>_mp_smallworld"))`.
  The Order only takes over shuffles of playing cards, so this is vanilla's: `math.randomseed`,
  then a swap of each i with `math.random(i)` from the end.
- It bans the first `floor(0.5 + n * 0.75)`, or one fewer for vouchers (the count starts at 2
  unless the lobby's `legacy_smallworld` is on, which the reader doesn't support). An upgrade is
  banned when its base is, and Cavendish when Gros Michel is.
- `SMODS.showman` is always true, so duplicates are allowed: cards you have are never skipped,
  and the page turns blocking off.
- The ante-1 tags and voucher are rolled inside `start_run`, before the cull
  (`lovely/ban_timing.toml` applies only the declared bans there), so they can be cards that
  are culled. A culled tag is swapped when `Tag:init` makes it (the blind screen makes the
  Small Blind's, then the Big Blind's) for `get_next_tag_key("replace")` with the ante set to 10
  under The Order: stream `Tagreplace10`. In 1.0.5, if the same tag is made again (when you
  skip, for one), it rolls again, which the reader doesn't follow; 1.0.6 keeps the first
  swap. A culled ante-1 voucher is shown
  as is up to 1.0.8; 1.0.9 takes it out after `start_run` and tops the shop up with
  `SMODS.get_next_vouchers` on the culled pool (more `Voucher0` rolls), see "1.0.9".
- A culled `p_buffoon_normal_1` turns off the first shop's guaranteed Buffoon Pack.
- Decks with starting vouchers (Nebula, Zodiac, Magic, …) swap a culled one through
  `get_next_voucher_key` and reroll the ante-1 voucher (`PVP.apply_fake_back_vouchers`). None
  of the reader's decks have them, so this isn't modelled.

Checked against a real Small World match (seed UXYM3NVF, Green Stake, Anaglyph Deck). None of
the 42 cards the two players bought, picked, opened or used is culled; with another seed's cull,
28 of them would be. The shop's first ten slots and the first two shops' packs (two Standard,
because the Buffoon Pack was culled, then Arcana) match the log, as does the ante-3 voucher
(Grabber). Not checked: the ante-1 tag swap (nobody skipped a culled tag).

## Assumptions

- Mod cards the ruleset doesn't use are removed from the pools (MPAPI's pool_gating, unlike
  0.5.x, which kept them as UNAVAILABLE). The Balanced pools are vanilla, with Hanging Chad,
  Bloodstone and Justice UNAVAILABLE, and `j_mp_hanging_chad` / `j_mp_bloodstone` appended to
  the Common / Uncommon pools.
- Everything is unlocked and discovered (Rare Tag needs Blueprint discovered, the upgrade
  vouchers need unlocking); the mod's matchmaking checks for a full unlock.
- No other mod adds jokers, consumables, editions, tags or packs to the pools, and Steamodded's
  optional `object_weights` feature is off.
- Each queue is read as if nothing else draws from it. In the game a card that's already owned
  or on screen is skipped (and for jokers the sticker roll is redone), and the shop's jokers
  share their queues with Buffoon Packs, Judgement, Riff-raff, the Uncommon and Rare Tags and so on.
- Planet X, Ceres and Eris are read as unlocked (their hand already played), like the
  enhancement-gated jokers and Penny Pincher are read as in the pool.
- In packs a Soul or Black Hole already in the pack isn't modelled (the game skips that roll
  while one exists).
- The first shop's forced Buffoon Pack is shown as `p_buffoon_normal_1`; whether it's art 1 or 2
  comes from an unseeded `math.random`.

## Playing cards

- Standard Packs (MultiplayerAPI `api/the_order/standard_pack.lua`): edition on
  `standard_edition0` (mod 2, no Negative, Hone/Glow Up apply), seal on `stdseal0` (over 0.8)
  and `stdsealtype0`, Enhanced on `stdset0` (over 0.6), then `Enhancedsta0` and `frontsta0`.
- Shop: `frontsho0`, `Enhancedsho0`; with Illusion, `illusion` is rolled on every shop slot,
  so the Illusion queue is read from the shop itself.
- Certificate: `cert_fr`, then Steamodded's guaranteed `poll_seal` with type key `certsl`
  (under The Order a guaranteed seal skips its chance roll). Seal types: the seal pool in order
  (Gold, Red, Blue, Purple), weight 10 each.

## Checked against a real match

`replay.test.ts` replays one player of a ranked Expanded match (seed FZZUAJBR, Violet Deck,
White Stake; the fixture holds their shops, rerolls, packs, buys and sells through Ante 4 from
the site's match log). Rolling the shop slot by slot as they rerolled, with their Buffoon Packs
and Riff-raff's jokers taken from the same queues in between, every joker they bought or picked
is where the reader puts it; every pack they opened was offered in that shop; and the vouchers
they bought are the reader's two-per-ante offers. That match also showed three things the
reader now models:

- **Enhancement-gated jokers.** Glass Joker, Steel Joker, Stone Joker, Lucky Cat and Golden
  Ticket are only in the pool while the deck has a card with that enhancement
  (`enhancement_gate`); otherwise their slot is skipped. The page has a setting for it.
- **Violet Deck** adds a voucher to every shop (`SMODS.change_voucher_limit(1)`, before the
  first ante's roll). Vouchers are rolled when an ante starts, so the shop after a boss already
  offers the next ante's.
- **Orange Deck** opens the mod's Giga Standard Pack (10 cards) first, from the same edition,
  Enhanced, enhancement and card streams as Standard Packs. Assumed: the Giga Pack keeps its own
  `create_card` (MultiplayerAPI's Standard take-over runs before PvP registers it), so its seal
  streams are `stdseal00` / `stdseal0type0`.

Later in that match the replay drifts, from things the log doesn't record: how full the joker
row was (Riff-raff and Judgement need room) and consumables made by The Emperor, High Priestess,
Vagabond and the like, which take from the shop's Tarot and Planet queues.

## What did I block? (`blocks.ts`, /what-did-i-block)

The match log on balatromp.com (`/api/proxy/runs/<id>/replay`, one gzipped event list per
player, readable once the player clicks Share) records what the player did, not what the shop
showed. The tool rolls the shop, packs and made cards again in the log's order, with what the
player held at each point, and reports every card a roll landed on and passed by: because the
player had it (orange), or because its `in_pool` wasn't met yet (blue): a gated joker, Penny
Pincher before the first PvP blind, Planet X / Ceres / Eris before their hand, Cavendish before
Gros Michel goes extinct. Cards only on screen (the shop's other slots, a pack) are skipped too,
but aren't reported. Vouchers: a roll that lands on a pair the player owns.

- Held jokers come from buys, pack picks and sells, corrected by the joker list every `play`
  event carries (that's how Riff-raff's jokers and destroyed jokers show up). Held consumables
  come from buys, from the cards the replay makes and from the deck; the log confirms a made
  one the first time it's used, sold or moved.
- A log the player hasn't shared still comes back from the API, cut down to the blinds played
  (no `run_info`). Logged in, a player sees both sides of their own matches: the page can open
  the replay file they save from `/api/proxy/runs/<id>/replay` (read in the browser, not
  uploaded). Not yet checked that the logged-in file has the other side's full events.
- Riff-raff (at the blind), Judgement, Wraith, The Soul and Top-up Tag roll from the stickerless
  queue (`Joker<r>0`); shop and pack jokers roll their stickers first and take the joker from
  `Joker<r>0_sticker` when one hits, even a joker that can't wear it (Invisible Joker rolled
  Eternal looks stickerless but came from the sticker queue: `lovely/TheOrder.toml`, "stable
  shop"). Uncommon / Rare Tags make their joker in `G.shop_jokers`, so they roll stickers too.
- Made consumables are rolled when the game makes them, with the game's room check (held +
  made in the same event < 2, +1 Crystal Ball, +negatives): Vagabond (money ≤ $4 before the
  hand; money is $4 plus every `money_delta`), Cartomancer, Séance (Straight Flush),
  Superposition, Sixth Sense, Hallucination (`halu0`), Purple Seals on discard, The Emperor and
  The High Priestess (min(2, free slots), the used card already out of its slot). Blueprint and
  Brainstorm copies count, in the joker order of the next hand. The Fool's copy, a Blue Seal's
  planet and a deck's starting consumables are made by key, without a roll. A made card the log
  shows is checked against what the replay made; if the replay made another card there, the
  queue is moved on by as many draws as it takes to make the shown one from where it was rolled.
- Decks: starting vouchers and consumables (`DECK_START`: Magic, Nebula, Ghost, Zodiac, Orange,
  Oracle, …); the log names the deck by key or by name ("Magic Deck").
- An Uncommon or Rare Tag fills every opening slot of the next shop with its joker. That's from
  a real match (stake 6, Magic Deck: both slots were the tag's, the rerolls the usual cards; 10
  of 48 shop buys matched with only the first slot, 48 of 48 with both). The Lua says the tag
  triggers once, so how it does this isn't understood; a match with Overstock and one of these
  tags would show whether it's every slot or two.
- A made joker sold or moved before the next hand counts as shown.
- The card being used still exists while it makes cards (it leaves its slot in
  `G.FUNCS.use_card`, but is destroyed only after its use), so The Emperor never makes an
  Emperor and The High Priestess never a High Priestess: its key is skipped like a held card's.
  Seen in a real match (QGISUR8I), where it fixed every Tarot after Ante 1.
- Hands are evaluated in full (`evaluateHand`: vanilla's hand order and scoring cards, with
  Four Fingers, Shortcut, Smeared, Wild, Stone and Splash). That gives the softlocked planets,
  Séance's Straight Flush, Superposition's Ace in a Straight, the last hand (a Blue Seal's
  planet is the last hand's, by key, so a matching planet with a Blue Seal in the deck takes no
  roll), and 8 Ball: each scoring 8, again for each retrigger (Red Seal, Seltzer, the mod's
  Hanging Chad on the first two scoring cards), rolls `8ball` < odds/4 while there's room.
- A joker that leaves between two hands without being sold (Gros Michel going extinct, Popcorn
  or Turtle Bean running out, Ankh or Hex, Ceremonial Dagger, Madness) is taken off at the first
  point it could have gone: an Ankh or Hex used in between, else the end of the round, else the
  next blind. The log only shows it gone at the next hand, which was too late for Riff-raff's
  room (4T4U9DGU: Gros Michel went extinct, Riff-raff made two jokers, not one) and for
  Cavendish being in the next shop.
- Gros Michel's extinction is rolled, not read off the log: at each round's end, every Gros
  Michel held rolls `pseudorandom("gros_michel")` (the plain key, no ante) below odds/6 (Oops!
  All 6s doubles it). That predicted all 81 rounds a held Gros Michel ended in, across 22 logs
  (7 extinctions). So Cavendish opens exactly then, even when the log ends before the next hand,
  and a Gros Michel destroyed some other way (Madness, Ceremonial Dagger, Hex) doesn't open it.
- Certificate's cards stay in the deck after it's sold, so a Blue Seal's planet (the last hand's,
  by key) is possible from the first blind Certificate was held at, not only while it's held
  (9DGIEJUR: an Eris after a Flush Five, Certificate sold rounds before; reading it as a rolled
  planet moved the Planet queue 6 on and missed the next shop).
- Each hand's joker list sets the held jokers' editions too: an edition given unlogged (Ectoplasm,
  Wheel of Fortune, Hex) changes the joker slots. 9DGIEJUR: Photograph turned Negative after it
  was bought, so Judgement had room and made To Do List (sold before the next hand, so only its
  sale shows it). A made joker the log contradicts is an avatar suspect, like a missed shop slot
  (here Abstract Joker, which Judgement's roll passed by).
- The rulesets' own jokers and planets have their rarity and set (Asteroid is a Planet).
- A Blue Seal's planet is made at the round's end and often not seen until it's used or sold,
  after the shop, where it already counted as held. At each cashout the replay looks ahead,
  through the shop and the next round up to its last hand, for the last hand's planet showing up
  unbought, and makes it then (0d60c738: a Pluto kept Pluto out of the shop; a Saturn kept
  through hands before its sale; b15803f7: Ceres). The look stops at a High Priestess or a Fool
  used (by id too), whose planets would look the same (FZZUAJBR), and doesn't count a planet
  seen after the next round's last hand: that one is that round's Blue Seal's.
- Only a Blue Seal held at the round's end makes a planet: one played in the last hand doesn't
  (7IQJDV91), so the count is the Blue Seals not in that hand, plus Certificate's cards.
- A banned planet can't be made by key: `create_card` drops a banned forced key and draws from
  the Planet pool, which under The Order is the shop's "PlanetPlanet0". Small World culls most
  planets, so there a Blue Seal often rolls the shop's planet queue instead (RGTANXN2 #174: a
  culled Mercury, the draw gave the Neptune the log has). The look-ahead then counts any planet
  showing up unbought, and each one made is a checked roll.
- A made joker the log contradicts also makes the cards of its queue rolled in shops since the
  queue was last in line avatar suspects (4ef1445c: Baron, passed by in a shop at stake 3, where
  shop Rares come from Wraith's stickerless queue, so the Wraith gave the next Rare).
- Perishable jokers (reader stake 7+): the log has no stickers, so a bought or picked joker takes
  them from the replay's roll of that slot (none when the replay had another card there). Its 5
  rounds count down at each round's end, before the jokers' end-of-round effects; at 0 it's
  debuffed and does nothing: no Gros Michel roll, no Oops! All 6s, nothing made (Riff-raff,
  Cartomancer, Vagabond, …), not copied by Blueprint or Brainstorm, no hand-shape joker.
- Double Tags (from a skip, or the Anaglyph Deck's after each Boss Blind) copy the next tag
  taken, so a pack tag can open several packs in a row (MDFAJQQM: three Spectral packs from one
  Ethereal Tag with two Doubles). Each opens after the last one's picks.
- Certificate adds a card with a random seal each round, often never seen: with it held, a
  planet that is the last hand's counts as a Blue Seal's (no roll), like with a Blue Seal seen.
- A buy of a card the log already showed bought is the same card again: the first buy didn't go
  through (no room), and the player sold something and bought it again.
- Skip tags that open a pack (Buffoon: Mega Buffoon, Charm: Mega Arcana, Meteor: Mega
  Celestial, Ethereal: Spectral, Standard: Mega Standard) open it when the blind is skipped,
  with no `open_pack` in the log: the picks follow right after the `skip_blind`. The replay
  rolls that pack then (IUY9B53E: a Buffoon Tag's pack, whose two jokers had been read as lobby
  avatars before).
- NKRWQ99V (Magic Deck), both logs from about 40% of shop buys to all of them:
  - Omen Globe: each Arcana Pack card is a Spectral when "omen_globe" rolls over 0.8
    (Steamodded's Arcana Pack create_card), from the Spectral pack queue.
  - A skipped Standard Pack's playing cards never join the deck: its Glass Card had opened
    Glass Joker.
  - A consumable bought to keep that the log never shows again, while the same card is later
    bought or picked again without Showman, wasn't counted as held by the game (it offered that
    Lovers four more times), so the replay drops it at the buy. Not on Small World (duplicates).
  - The jokers' order is followed through buys, sales, made jokers and rearranging, for
    Blueprint and Brainstorm at a blind's start (Blueprint moved next to Cartomancer for the
    PvP Blind and back before the first hand). It used to come from the next hand.
  - A softlocked planet the log shows proves its hand was played before the roll that showed it
    (Ouija turns the hand into one rank without naming the cards, so a Flush House can be
    missed): the hand counts as played from that shop's cashout or reroll, or the pack's opening.
  - The match's avatar found in one log needs only one miss less in the other.
- Overstock (and Overstock Plus) redeemed in a shop goes through `change_shop_size`: the shop
  grows by one and every empty slot is filled (`joker_max - #cards`), so a slot bought before
  the voucher is rolled again too. The replay used to add one slot; with that fixed, FZZUAJBR
  went from 37/56 and 33/61 shop buys to all of them, and Expanded from 237 misses to 130.
- Cards made unseen: Incantation, Familiar, Grim and Cryptid add playing cards the log shows
  only once they're drawn (Marble Joker's Stone Cards likewise). A card first shown already
  enhanced (not picked, bought, skipped in a pack, or used on) counts from the last such card's
  use, or from the start, for the enhancement-gated jokers. Seen in IUY9B53E: an Incantation's
  Steel Card put Steel Joker in the pool long before the card was drawn.
- Only logs from Multiplayer PvP 1.0.5 to 1.0.8 are read. Older logs (1.0.3, 1.0.4) have no blind key
  on `select_blind`, no joker list on `play`, and open packs through `use`.
- The log numbers the mod's stakes after Gold (Planet 9, Spectral 10, Spectral+ 11). For the
  stickers, Planet is the reader's Orange (7), Spectral its Gold (8), Spectral+ its 9.
- Lobby avatars (a bug in Multiplayer 1.0.5, fixed in 1.0.6): a player who looks at
  the lobby info, at any time in the run, leaves both players' avatar jokers in
  `G.GAME.used_jokers`, so their own shop and packs skip both from then on. The other player
  isn't affected unless they look too. The log records neither the avatars nor the look, so
  `findBlocksAuto` only speculates where nothing else explains a miss: the jokers the replay had
  where the player bought something else, or in a pack that showed a joker the replay didn't
  have, among the 63 the avatar picker offers (`AVATARS`;
  Obelisk, Bloodstone, Cloud 9 and the like can't be avatars), are tried as the avatars, one or
  two, blocked together from the first shop either of them missed in (or from the start). A
  guess is kept when it takes away a miss (three in a log with over 20, where one could be
  chance). `findBlocksMatch` does both logs of a match: the jokers either log points to are
  tried as the match's avatars (each one and each pair) in every log, from each log's own
  moment, and the set with the fewest misses over the whole match wins (on a tie, over the logs'
  separate guesses: one pair explains both). Suspects are the jokers in a missed slot or pack,
  and those of the missed card's rarity the replay rolled since that queue last showed in line
  (FZZUAJBR: Chaos the Clown, rolled in shops nobody bought from). The page says it's a guess. Confirmed by a player: their avatar is Burglar (found in four of their logs),
  and FD54Z7XN's was Hiker. Only 1.0.5 logs get this (`AVATAR_BUG`).
- MultiplayerAPI's phantom cards (`api/synced/phantom.lua`): a copy of the opponent's Let's Go
  Gambling, Pizza, Conjoined Joker or Speedrun sits in your game while they hold it. Not
  modelled (it needs the opponent's log), and not confirmed to make the pools skip it.
- When a card the log shows isn't where the replay put it, its queue is rolled on until it comes
  up, and the replay goes on from there. The held cards passed over on the way (within three
  draws) are reported as blocked, using what was held when the shop was rolled (FZZUAJBR: the
  second Campfire, skipped while the first was held, which was sold right before Brainstorm was
  bought from that shop). Each reported card is "sure" when the next card the log showed from
  that queue matched, or when that queue (each joker rarity is one) was just shown in line in
  the same shop or blind, or, after the last card its queue showed, when that last check was in
  line; otherwise "maybe".
- Played hands are read from the cards (rank and suit from their first sighting, then Strength,
  Death, the suit Tarots), for the three softlocked planets. Enhancements for the gated jokers
  come from the cards' refs and the enhancing Tarots.

Not modelled: Dusk's retrigger for 8 Ball (needs hands left), Perkeo, tags other than Top-up /
Uncommon / Rare and the pack tags,
the Voucher Tag's extra voucher roll, Omen Globe, Glass Cards breaking, which planet Telescope
gives, the Cocktail and Gradient Decks' effects.

Agreement (`npx tsx scripts/check-replays.ts`): four ranked Expanded matches (VIWLATIT Magic
Deck stake 6, DKH5GTRX Orange Deck, X3UF2AUH Cocktail Deck, 63MG6TIQ Red Deck stake 6) replay
with no miss; FD54Z7XN (Plasma Deck, stake 4) misses two Uncommon shop jokers in Ante 4, not
explained yet. FZZUAJBR holds through Ante 4, then a Penny Pincher bought in Ante 5 comes two
Common rolls later than the replay has it.

Across one player's whole history (87 matches pulled while logged in, both sides of each, all
on 1.0.5 except 36 older logs that can't be read): Expanded 42 logs, 20 with no miss, 1,855 of
2,125 checks matched; Balanced 6 logs, 4 with no miss, 176 of 236; Small World 85 logs, 33
with no miss, 5,579 of 7,089 (its deck vouchers swapped by the cull aren't modelled). The most
common first miss in Expanded was a shop Uncommon, Burglar in five logs: the lobby-avatar bug
above (Burglar is that player's avatar). With avatars worked out per match: Expanded 24 of 43
logs with no miss (with FD54Z7XN), 1,984 of 2,230 checks; Balanced 180 of 236. Guessed
avatars: Burglar, Hiker, Baron (in both logs of its match), Joker, Fortune Teller, Chaos. With
packs searched too (Buffoon Packs showed avatars as well): Expanded 28 of 43 logs with no miss,
1,989 of 2,230; pairs found in both logs of a match: Lucky Cat and Showman, Joker and Stone Joker.

## Gros Michel's pool flag in the seed reader

There's no "Gros Michel extinct" toggle: the reader reads Gros Michel as not extinct, and where a
joker roll lands on Cavendish (kept out by the pool flag) it shows Cavendish there, faded and
dashed, before the card the game gives instead (`ShopJoker.flagged`, from `Pools.flagged`). With
Gros Michel extinct by then, Cavendish is in that place, and the stickers and editions after it
come one roll later. A late start from a log uses the replay's extinction, and then marks where
Gros Michel would have been instead.

## Late start and the log walkthrough (seed reader)

The seed reader can read on from any point of a match log instead of from the first roll.
"Read on from a match log" (or `/seed-reader?match=<id>`) replays the log with `replaySteps`
(`findBlocks` with a `steps` collector, the lobby avatars from `findBlocksMatch`) and the
walkthrough steps through it: each step lists what its rolls gave, the cards they passed by
and what kept each one out (held, on screen, being used, a lobby avatar, not unlocked), and
the replay's checks against the log (a miss means the reader may be off from there on).

- A step's `settings.start` (`ReaderStart`, made by `ShopSim.lateStart`) holds every stream's
  pseudoseed state after the event (`SeedRng.snapshot`), the cards that exist then (held, in
  use, a pack on screen, avatars; not the shop on screen, since reading on means rerolling,
  which replaces it), the shop vouchers redeemed, the ante and the shops entered. The locks
  (enhancements, softlocked planets, Gros Michel, Penny Pincher) are the replay's at that point.
- `Game` starts its `SeedRng` from those states and its `owned` from `start.owned`; the
  queues' click-to-block keeps them (`applyBlocks(…, held)`), so every tab reads on.
- Streams the replay doesn't roll start fresh: the shop's packs (`shop_pack0`, skipped by
  `start.shops` instead), tags (per ante, shown from `start.ante`) and vouchers (whole run).
- Checked: reading on from the step before a reroll gives the replay's reroll (41 of 42 in the
  9DGIEJUR match; the miss is the reader listing a repeat within one shop).

