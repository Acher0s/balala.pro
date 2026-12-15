# Small Blind in one hand: discard flowcharts

How to beat the first Small Blind (300 chips) with a single played hand, using only discards. There are two flowcharts, one per deck, and each works the same with 2 or 3 discards. Both are simple enough to run at the table, and both win far more often than chasing a single hand type.

| Setup | Your first 8 cards already win | **Flowchart** | Solver (near-optimal) | Chase flush only¹ | Chase straight only | Chase pairs only |
|---|---|---|---|---|---|---|
| Standard deck, 3 discards | 9.3% | **83.6%** | 86.1% | 77.5% | 77.5% | 58.2% |
| Standard deck, 2 discards | 9.3% | **66.7%** | 69.3% | 58.0% | 58.5% | 45.4% |
| Abandoned deck, 3 discards | 6.9% | **84.2%** | ≈85.5% | 44.8% | can't win | 56.6% |
| Abandoned deck, 2 discards | 6.9% | **64.3%** | ≈65% | 31.8% | can't win | 44.3% |

¹ Chasing a flush that also drops suited cards too low to reach 40 chips. Keeping every suited card wins only 66.3% / 50.2% on the standard deck.

## What wins

With no jokers or upgrades, only these hands score 300:

- **Four of a kind** and **any straight flush**: always.
- **Straight** from 8-Q, 9-K or 10-A. A 7-J straight scores 296 and loses. On the Abandoned deck no straight can win, because 6-10 is the highest and scores 280.
- **Flush** whose five cards add up to **40+ chips** (A = 11, 10/J/Q/K = 10, others face value).
- **Full house** worth **35+ chips**: 3 × (trips card) + 2 × (pair card) ≥ 35.

You'll spot a winning hand when you see one. The thresholds matter for the next step, counting outs.

### Which full houses reach 35 chips

| Your trips | Pair needed |
|---|---|
| A | any |
| 10, J, Q, K | 3 or higher |
| 9 | 4 or higher |
| 8 | 6 or higher |
| 7 | 8 or higher |
| 6 | 9 or higher |
| 5 | 10 or higher |
| 2, 3, 4 | none: only four of a kind can win |

For two pair, check the full house built with trips of the higher pair.

## The one skill: count outs, multiply by cards discarded

A **4-card draw** is a keep that is one card away from a winner. There are four kinds:

| Draw | What you keep | Outs (cards still in the deck that finish it) |
|---|---|---|
| Flush | 4 cards of one suit | Cards of that suit that bring the five to 40+ chips |
| Straight | 4 of 8-Q, 9-K or 10-A | The missing rank: 4 cards, or 8 if open at both ends |
| Trips + kicker(s) | Trips + 1 or 2 high single cards | The 4th card of the trips (1) + the 3 cards matching each kicker, but only kickers whose full house reaches 35 chips |
| Two pair | Both pairs | The 4 cards of either rank, if that full house reaches 35 chips |

Open the deck view to count outs: discarded cards and cards in your hand don't count.

**Score = outs × cards you discard.** Keep the highest-scoring draw if it scores **12 or more**. Exactly 12 counts: a 4-card flush with 3 outs left (3 × 4 discarded = 12) is a keep. In practice you need 3+ outs when you keep 4 cards, or 4+ outs when you keep 5.

Two keeps worth knowing:

- **Double straight draws.** A-Q-J-10-8 is two straights at once (A-K-Q-J-10 and 8-9-10-J-Q). Keep all five: outs = every K and 9 (8) × 3 discarded = 24.
- **Trips with two kickers.** 5-5-5 + K + Q has 1 + 3 + 3 = 7 outs × 3 discarded = 21. That beats 5-5-5 + K (4 × 4 = 16).

## Flowchart: standard deck (2 or 3 discards)

```mermaid
flowchart TD
    S([Draw 8 cards]) --> W{Winning hand?}
    W -- yes --> P([Play it])
    W -- no --> D{Discards left?}
    D -- no --> X([Play your best hand: no win])
    D -- yes --> O[Score every 4-card draw:<br/>outs × cards you discard]
    O --> O2{Best score 12 or more?}
    O2 -- yes --> K1[Keep that draw]
    O2 -- no --> H{Three or more cards<br/>10 or higher?}
    H -- yes --> K2[Keep 3 of them,<br/>as many of one suit as possible]
    H -- no --> K3[Keep your 3 highest cards]
    K1 --> R[Discard the rest]
    K2 --> R
    K3 --> R
    R --> W
```

Notes:

- **Throwing 5 is normal.** With no draw scoring 12, keep only 3 cards and discard 5. Most losing plans keep too many cards.
- **Pairs are not a plan on this deck.** Keeping pairs or trips without a draw that scores 12 wins less than keeping high cards.
- **A low flush is not a draw.** J♦ 10♦ 7♦ 2♦ adds up to 29, so only A♦ finishes 40 chips. That is 1 out × 4 = 4, so let it go. K♥ Q♥ 9♥ 6♥ (35) is finished by any heart 5 or higher (6 outs × 4 = 24), but 2♥, 3♥ and 4♥ don't count.
- **Check every discard.** The draw you kept may pick up a second draw. Re-score everything each time.

## Flowchart: Abandoned deck (2 or 3 discards)

```mermaid
flowchart TD
    S([Draw 8 cards]) --> W{Winning hand?}
    W -- yes --> P([Play it])
    W -- no --> D{Discards left?}
    D -- no --> X([Play your best hand: no win])
    D -- yes --> O[Score every 4-card draw:<br/>outs × cards you discard<br/>no straights on this deck]
    O --> O2{Best score 12 or more?}
    O2 -- yes --> K1[Keep that draw]
    O2 -- no --> T{Trips of 5s or higher?}
    T -- yes --> K2[Keep the trips + up to 2 kickers<br/>that make a 35-chip full house]
    T -- no --> PR{Pair of 5s or higher?}
    PR -- yes --> K3[Keep the highest such pair<br/>+ your highest other card]
    PR -- no --> K4[Keep your 3 highest cards]
    K1 --> R[Discard the rest]
    K2 --> R
    K3 --> R
    K4 --> R
    R --> W
```

Notes:

- **Straights are dead.** Without face cards no straight reaches 300, so never keep cards for one. Straight *flushes* still win, but the flush outs already cover them.
- **Pairs carry this deck.** With 10 ranks in 40 cards, pairs and trips show up often. "Pair + best card, throw 5" is the default plan when no draw scores 12.
- **Pairs and trips of 2s, 3s and 4s are junk.** Their full houses can't reach 35 chips, so only four of a kind would win.
- **Flushes are worth more than on the standard deck.** Each suit has 10 cards, and A-10-9-8 plus any card of that suit makes 40.
- **Trips: 1 or 2 kickers, never none.** Two kickers is slightly better for winning in one hand. Once more hands count, 1 kicker does just as well. Keeping the trips alone costs about 2 points either way.

## If you miss

You have 4 hands, and the chips from each hand carry over. So a miss usually just means one more hand.

**Play the cards you'd discard, not your best cards.** A played hand also works as a discard. Keep what the flowchart would keep (your best draw), and play everything else, up to 5 cards. The played cards still score whatever they make, which lowers your target for the next hand.

**Your new target is lower, so more hands win.** A hand wins if mult × (base chips + card chips) ≥ chips still needed. Base chips/mult: flush 35/4, straight 30/4, full house 40/4, trips 30/3, two pair 20/2. Recheck what counts as an out against the new target. For example, with 200 still needed, any straight wins and so does any flush.

**Don't hold discards back for later hands.** You could keep a discard for hand 2 in case hand 1 misses, but it costs far more first-hand wins than it saves. These are solver figures on the standard deck, over 20,000 deals per row:

| Before hand 1… | Out in 1 hand | Out within 2 | Out within 3 | Average hands |
|---|---|---|---|---|
| **Use all 3 discards** | **85.9%** | **95.9%** | **98.9%** | **1.20** |
| Save 1 discard | 68.9% | 96.6% | 99.2% | 1.36 |
| Save 2 discards | 40.4% | 97.4% | 99.4% | 1.63 |
| Play hand 1 at once, discard for hand 2 | 8.9% | 98.0% | 99.6% | 1.94 |

The Abandoned deck shows the same pattern: saving 1 discard drops out-in-1 from 84% to 64%.

**What the after-miss play is worth.** These figures use the flowchart for hand 1, over 20,000 deals each:

| After a miss, play… | Standard: within 2 / average hands | Abandoned: within 2 / average hands |
|---|---|---|
| Your highest-scoring cards | 88.9% / 1.39 | 90.5% / 1.31 |
| **Everything except your best draw** | **93.3% / 1.27** | **94.4% / 1.24** |
| Solver's choice | 94.4% / 1.24 | 95.4% / 1.22 |

## Worked examples

1. **Standard: K♥ Q♥ 9♥ 6♥ J♠ 8♣ 4♦ 2♣.**
   - Flush draw: K♥ Q♥ 9♥ 6♥ = 35 chips. Hearts of 5 or higher finish it: A, J, 10, 8, 7, 5 = 6 outs × 4 = **24**.
   - Straight draws: K-Q-J-9 or Q-J-9-8 each need a 10 (4 × 4 = 16). Keeping K-Q-J-9-8 still only needs a 10 (4 × 3 = 12).
   - Keep the four hearts.
2. **Standard: A♠ K♦ 7♣ 7♥ 5♠ 4♦ 3♥ 2♣.** There's no draw, and only two cards are 10 or higher. Keep A♠ K♦ and a 7, and throw 5.
3. **Standard: 5♠ 5♥ 5♦ K♣ Q♦ 8♥ 4♣ 2♠.** Fives need a 10+ pair. Trips + K + Q has 7 outs × 3 = 21, so keep 5-5-5-K-Q.
4. **Abandoned: 9♠ 9♦ 6♣ 6♥ A♦ 8♣ 4♠ 2♥.** The two pair makes 9-9-9-6-6 = 39 chips, so the full house wins. That's 4 outs × 4 = 16: keep both pairs.
5. **Abandoned: 7♣ 7♦ A♥ 10♠ 8♦ 5♣ 3♥ 2♠.** There's no draw and no trips. Keep 7-7-A (7-7-7-A-A = 43 chips) and throw 5.

## How much simpler plans lose

These are win chances on 1,000,000 deals each. The "Flowchart (lite)" row uses the outs rule only, then keeps your 3 highest cards.

| Plan | Std, 3 | Std, 2 | Aband., 3 | Aband., 2 |
|---|---|---|---|---|
| Flowchart | 83.6% | 66.7% | 84.2% | 64.3% |
| Flowchart (lite) | 83.4% | 66.5% | 81.9% | 60.6% |
| Chase a 40-chip flush | 77.5% | 58.0% | 44.8% | 31.8% |
| Chase a high straight | 77.5% | 58.5% | n/a | n/a |
| Chase pairs/trips | 58.2% | 45.4% | 56.6% | 44.3% |
| "4 suited → flush, 4 straight → straight, else pairs, else flush" | 66.5% | 52.5% | n/a | n/a |

## Assumptions and method

- **Rules:** vanilla Balatro, no jokers, enhancements, editions, seals or levelled hands. Hand size 8; each discard throws 1–5 cards; one hand is played. The Order's shuffle is treated as random.
- **Scoring:** the list of winning hands was checked against a full Balatro scoring routine. It matched on all 2,598,960 five-card hands and on 400,000 random eight-card hands.
- **Solver:** on the last discard it tries every legal keep (up to 218) against 2,000 shared random draws. With 2 discards left it simulates each candidate keep forward and plays the last discard as above. With 3 discards it does the same with lighter rollouts. Solver figures: standard/3 from 12,000 deals (±0.3%); standard/2 from 6,000 deals (±0.6%); Abandoned/2 averages two runs (64.2% and 65.7%, ±0.6% each); Abandoned/3 combines the full solver on 3,000 deals (85.0% ±0.65%) with the last-discard-optimal solver on 10,000 deals (85.7% ±0.35%).
- **Flowcharts:** found by a greedy search over ordered rule lists (add, drop or swap a rule), scored on 50,000–150,000 paired deals. Rules that gained under 0.1 percentage point were dropped. Final figures come from 1,000,000 fresh deals (±0.05%).
