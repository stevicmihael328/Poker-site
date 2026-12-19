# Aurelia Poker Club

Play-money / testnet **prototype** of a dual-currency sweepstakes poker club built with Expo (React Native + Web).

This is **not** a licensed gambling product, **not** legal advice, and **not** connected to live mainnet wallets, private keys, or real-money payouts.

## Flagship experience

- Texas Hold'em **cash games** at multiple stake levels
- **Sit & Go** and **multi-table tournament** lobbies with registration, blind levels, prize-pool breakdown, and a fully automated playable table
- Secondary house games: Blackjack, European Roulette, Dice, Crash
- **Zero slot games**

## Dual-currency sweepstakes model

| Balance | Role |
| --- | --- |
| Entertainment Coins (EC) | Play-only virtual currency with no cash value |
| Sweeps Coins (SC) | Simulated redeemable / withdrawable play-money balance |

Players can toggle EC / SC in the header. All games use the selected currency.

### No purchase necessary (AMOE)

- Daily free coin claim
- Free Sweeps entry instructions
- Official Rules page labeled as a **prototype template requiring attorney sign-off**

## Poker economics (disclosed)

- **Cash games:** 5% pot rake, **no-flop-no-drop**, with stake-based per-hand caps. Rake is collected automatically into the Operator Treasury ledger.
- **Tournaments:** 5% house fee on every buy-in, routed to the same Operator Treasury.
- Cash tables and tournaments run automatically: dealing, turn timers, AI seats, pot resolution, blind progression, eliminations, and prize-pool payouts.

## House games

- Blackjack: 6-deck shoe, dealer stands on 17, blackjack pays 3:2, Hit / Stand / Double / Split. Fair fixed odds.
- Roulette: European single-zero (0–36) with standard mathematical payouts.
- Dice: transparent 0.00–99.99 RNG, adjustable target, **1% house edge**.
- Crash: animated multiplier, manual / auto cash-out, **3% house edge**.

## Single Operator Treasury (play-money / testnet)

All simulated coin-package purchases route into **one configurable Operator Treasury account**:

- 5% retained as operator revenue
- 95% credited to the player's Entertainment Coins
- Promotional Sweeps Coins credited alongside the purchase
- Entries are internal ledger records, not segregated player accounts

Simulated Sweeps redemptions / withdrawals are paid automatically **out of that same Operator Treasury**, updating the player ledger and treasury balance in real time.

The default `WalletAdapter` is a mock play-money / testnet implementation. It does **not** request private keys or connect to live mainnet wallets.

## Compliance warning

> **Holding all player redeemable funds in a single operator account makes the operator a custodian of those funds and likely triggers money transmitter licensing (MTL) plus sweepstakes / gaming compliance obligations. An attorney must review the Official Rules, custody model, and payment / payout flows before any real-money launch.**

The same warning is shown on the Operator Treasury screen.

Additional prototype gates:

- 21+ age verification on first entry
- U.S. geo-block **on by default**, with a labeled Demo / Reviewer Override for local testing
- Prototype notices throughout: not legal advice

## Pluggable adapters

- `src/adapters/WalletAdapter.ts` — wallet, treasury, ledger
- `src/adapters/GameAggregatorAdapter.ts` — future licensed B2B game providers (mock in-house studio only)

No Pragmatic Play or Hacksaw Gaming branding, assets, or integrations.

## Run locally

```bash
npm install
npm run web
```

Typecheck and math checks:

```bash
npm run typecheck
npm run verify:math
npm run build
```

## Attorney sign-off required

Official Rules, AMOE, geo / age gates, treasury custody, rake, purchase split, and redemption flows in this repository are **prototype templates**. They require qualified attorney review before any real launch.
