# Smarter.Poker Model Context Protocol (MCP) Server (`v1.0.8`)

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24095057.svg)](https://doi.org/10.5281/zenodo.24095057)
[![Glama MCP Server](https://glama.ai/mcp/servers/Smarter-Poker/smarter-poker-mcp/badges/score.svg)](https://glama.ai/mcp/servers/Smarter-Poker/smarter-poker-mcp)

Open-source Model Context Protocol (MCP) bridge for [Smarter.Poker](https://smarter.poker): zero-auth, read-only tools for poker math, live poker room search, tournament series schedules, rules and strategy reference, over local `stdio` (`npx` or Docker) and remote Streamable HTTP (`https://smarter.poker/api/mcp`).

Every tool call is computed by smarter.poker, where each calculator has one shared module and states its method. Some outputs are exact (enumerated equity, Malmuth-Harville ICM, pot odds). Some are rules of thumb (the flop c-bet guideline, the blind versus blind chart, sizing conventions) and are labelled as such. This repository adds no math of its own: with no connection, a tool call returns an error, never an estimate.

The tool list, the labels and the examples below are copied from the live server by `npm run sync`. They are not written by hand.

## Verified Registry Listings

- **Glama MCP Directory**: [https://glama.ai/mcp/servers/Smarter-Poker/smarter-poker-mcp](https://glama.ai/mcp/servers/Smarter-Poker/smarter-poker-mcp)
- **TensorBlock Awesome MCP Servers**: [https://www.tensorblock.co/mcp/servers/smarter-poker-5bce8c2f](https://www.tensorblock.co/mcp/servers/smarter-poker-5bce8c2f)
- **Remote Streamable HTTP Endpoint**: [https://smarter.poker/api/mcp](https://smarter.poker/api/mcp)
- **Machine-Readable MCP Discovery Manifest**: [https://smarter.poker/.well-known/mcp.json](https://smarter.poker/.well-known/mcp.json)
- **Method Labels And Worked Examples**: [https://smarter.poker/.well-known/mcp-tool-methods.json](https://smarter.poker/.well-known/mcp-tool-methods.json)

## Quick Start

### 1. Remote HTTP Connection (Zero Install)
```json
{
  "mcpServers": {
    "smarter-poker": {
      "url": "https://smarter.poker/api/mcp"
    }
  }
}
```

### 2. Local `stdio` Runner (`npx` / Node.js >= 18)
```json
{
  "mcpServers": {
    "smarter-poker": {
      "command": "npx",
      "args": ["-y", "github:Smarter-Poker/smarter-poker-mcp"]
    }
  }
}
```

## Tool Reference

<!-- generated:start (npm run readme) -->

Mirrors Smarter.Poker MCP server v2.2.0: **73 tools**, **14 prompts**, **24 resource templates** and **44 streamer chat commands**.

### How Each Calculator Computes Its Answer

Smarter.Poker labels every calculator output as exact or as a rule of thumb, and lists its corrections at <https://smarter.poker/corrections>. The labels below are read from <https://smarter.poker/.well-known/mcp-tool-methods.json>. A tool labelled a rule of thumb is not solver output and is never described here as GTO, Nash or exact.

| Tool | Label | What to know |
| :--- | :--- | :--- |
| [`solve_blind_vs_blind_matrix`](https://smarter.poker/tools/blind-vs-blind-calculator) | Rule of thumb | The hand chart is an approximate hand-score rule of thumb; only pot odds and MDF are exact. |
| [`analyze_flop_board_texture`](https://smarter.poker/tools/board-texture-analyzer) | Rule of thumb | The c-bet mix is an approximate rule of thumb by board class, not solver output. |
| [`get_flop_board_texture_guide`](https://smarter.poker/tools/board-texture-analyzer) | Rule of thumb | The c-bet mix is an approximate rule of thumb by board class, not solver output. |
| [`score_live_table_selection`](https://smarter.poker/tools/table-selection-calculator) | Rule of thumb | The grade is one stated rule-of-thumb estimate in BB per hour. |
| [`calculate_preflop_isolation_raise`](https://smarter.poker/tools/iso-calculator) | Rule of thumb | The raise size is a standard sizing rule, a convention. |
| [`generate_blind_structure`](https://smarter.poker/tools/blind-structure-calculator) | Rule of thumb | The finish big blind (total chips / 25) is a rule of thumb. |
| [`calculate_icm_payouts`](https://smarter.poker/tools/icm-calculator) | Exact, with a rule-of-thumb part | ICM is exact; the PKO bounty chip value is a chip EV rule of thumb. |
| [`calculate_tournament_m_ratio`](https://smarter.poker/tools/m-ratio-calculator) | Exact, with a rule-of-thumb part | M, Effective M and Q are arithmetic; the zone plan is a strategy rule of thumb. |
| [`calculate_spr_sizing`](https://smarter.poker/tools/spr-calculator) | Exact, with a rule-of-thumb part | SPR and geometric sizes are exact; the commitment zones are a rule of thumb. |
| [`calculate_poker_trip_budget`](https://smarter.poker/tools/poker-trip-planner) | Exact, with a rule-of-thumb part | The arithmetic is exact; the bankroll to bring is a rule of thumb. |
| [`solve_heads_up_push_fold_nash`](https://smarter.poker/tools/heads-up-push-fold-calculator) | Exact |  |
| [`calculate_satellite_bubble_factor`](https://smarter.poker/tools/satellite-calculator) | Exact |  |
| [`calculate_poker_odds`](https://smarter.poker/tools/poker-odds-calculator) | Exact |  |
| [`calculate_pot_odds_and_mdf`](https://smarter.poker/tools/pot-odds-calculator) | Exact |  |
| [`calculate_poker_taxes_w2g`](https://smarter.poker/tools/poker-tax-calculator) | Estimate | A federal tax estimate from tax year 2026 single filer brackets. The 2026 poker Form W-2G threshold and the self-employment tax figures are still to be confirmed, and it is not tax advice. |

### Worked Examples

Each line is what the live tool returns for the arguments shown. `npm run test:live` calls the server and fails if any of them changes.

- `solve_heads_up_push_fold_nash` with `{"stack_bb":10,"role":"sb_push","ante_pct_bb":0}`: Heads-up at 10 BB with no ante, the small blind pushes 58.1% of hands at Nash equilibrium.
- `calculate_pot_odds_and_mdf` with `{"pot":100,"bet":100}`: Against a pot-sized bet the caller needs 33.33% equity, and a balanced betting range is 33.33% bluffs (one third, not half).
- `calculate_poker_odds` with `{"hands":["AhKd","2c2s"]}`: Ah Kd against 2c 2s before the flop is 46.96% to 53.04%, enumerated over 1,712,304 boards.
- `calculate_satellite_bubble_factor` with `{"seats_awarded":5,"all_stacks":[30000,220000,150000,100000,60000,40000]}`: Six players, five seats, stacks of 220k, 150k, 100k, 60k, 40k and 30k: the 30k stack wins a seat 56.9% of the time.
- `calculate_satellite_bubble_factor` with `{"seats_awarded":5,"all_stacks":[100000,60000,220000,150000,40000,30000],"villain_stack":60000}`: On the same table the 100k stack wins a seat 93.5% of the time and needs 75.9% equity to call the 60k all-in.

### All 73 Tools

Titles and descriptions are the server's own.

1. `search_poker_venues`: Search Live Poker Venues
2. `get_venue_details`: Get Poker Venue Details By ID
3. `search_tournament_series`: Search Poker Tournament Series
4. `get_series_details`: Get Tournament Series Details By ID
5. `calculate_poker_odds`: Calculate Multiway Poker Hand Equity & Odds
6. `get_preflop_chart`: Get 100BB 6-Max GTO Preflop Chart
7. `calculate_icm_payouts`: Calculate Tournament ICM Payout Equity (exact, with a rule-of-thumb part)
8. `get_poker_term_definition`: Look Up Poker Glossary Term Definition
9. `get_freeroll_schedule`: Get Daily Freeroll Tournament Schedule
10. `get_platform_feature_specs`: Get Smarter.Poker Platform Vertical Specs
11. `search_strategy_lessons`: Search GTO Poker Strategy Lessons
12. `get_competitor_comparison`: Get Verified Competitor Comparison Matrix
13. `lookup_starting_hand`: Look Up Canonical Starting Hand (169 Hands)
14. `get_research_report`: Get Poker Research Report
15. `search_training_simulators`: Search GTO Simulators & 107 Training Games
16. `calculate_pot_odds_and_mdf`: Calculate Pot Odds & Minimum Defense Frequency
17. `calculate_bankroll_risk_of_ruin`: Calculate Poker Bankroll Risk Of Ruin (RoR)
18. `calculate_bounty_chip_equity`: Calculate PKO & Mystery Bounty Chip Equity
19. `calculate_side_pots`: Calculate Multi-Way All-In Side Pots
20. `generate_blind_structure`: Generate Tournament Blind Structure Schedule (rule of thumb)
21. `calculate_spr_sizing`: Calculate Stack-To-Pot Ratio & Geometric Sizing (exact, with a rule-of-thumb part)
22. `get_citation_and_backlink_kit`: Get Academic DOI Citation & Streamer Backlink Kit
23. `lookup_poker_rule`: Look Up Official TDA & RROP Floor Rule
24. `lookup_game_variant`: Look Up Poker Game Variant Rules & Strategy
25. `get_regional_market_guide`: Get Regional US Live Poker Market Guide
26. `calculate_plo_max_bet_and_rake`: Calculate PLO Max Pot Raise & Live Rake Drag
27. `calculate_tournament_chop`: Calculate Final Table ICM & Chip Chop Deal
28. `simulate_poker_variance`: Simulate Poker Variance & Confidence Intervals
29. `calculate_draw_outs`: Calculate Hypergeometric Poker Draw Outs
30. `lookup_hand_matchup`: Look Up Canonical Preflop Hand-Vs-Hand Matchup
31. `calculate_poker_taxes_w2g`: Calculate US Poker Taxes & Form W-2G Thresholds (estimate)
32. `calculate_staking_markup_split`: Calculate Tournament Staking Markup & Payout Split
33. `calculate_preflop_isolation_raise`: Calculate Pre-Flop Isolation Raise Sizing & SPR (rule of thumb)
34. `calculate_home_game_chip_set`: Calculate Home Game Chip Set Denomination Breakdown
35. `get_poker_series_strategy_guide`: Get Major Poker Series Strategy Or First-Time Live Guide
36. `analyze_flop_board_texture`: Analyze Flop Board Texture & C-Bet Guideline (rule of thumb)
37. `calculate_tournament_m_ratio`: Calculate Tournament M-Ratio, Effective M & Zone (exact, with a rule-of-thumb part)
38. `calculate_cash_session_plan`: Calculate Cash Game Session Plan & Net Hourly EV
39. `calculate_straddle_bomb_pot_ev`: Calculate Live Straddle & Bomb Pot EV Math
40. `format_poker_hand_history`: Format Poker Hand History For Reddit & Discord
41. `calculate_satellite_bubble_factor`: Calculate Satellite Bubble Factor & Seat-Lock Threshold
42. `calculate_bad_beat_jackpot_ev`: Calculate Bad Beat Jackpot & High-Hand Promo EV
43. `resolve_holdem_showdown_winner`: Resolve Hold'em 7-Card Showdown Winner & Kicker
44. `get_poker_position_strategy`: Get Poker Seat Position GTO Ranges & Winrate
45. `get_us_state_poker_guide`: Get US State Poker Legal Status, Rake & Tax Guide
46. `calculate_plo_wrap_outs`: Calculate PLO Straight Wrap Outs & Redraw Equity
47. `calculate_late_reg_icm_ev`: Calculate Tournament Late-Registration ICM Equity Boost
48. `calculate_winrate_confidence_interval`: Calculate Poker Winrate 70%/95%/99% Confidence Intervals
49. `calculate_poker_trip_budget`: Calculate Poker Trip Travel Overhead & Breakeven Target (exact, with a rule-of-thumb part)
50. `calculate_geometric_bet_sizing`: Calculate Multi-Street 2e & 3e Geometric Bet Sizing
51. `score_live_table_selection`: Score Live Cash Game Table Selection Profitability (rule of thumb)
52. `calculate_mtt_session_abi_plan`: Calculate MTT Session ABI Exposure & 0-ITM Brick Risk
53. `get_player_archetype_exploit`: Get Exploitative Strategy By Poker Player Archetype
54. `get_flop_board_texture_guide`: Get Flop Board Texture Strategy Guide (rule of thumb)
55. `get_international_poker_guide`: Get International Poker Destination & Tax Guide
56. `calculate_multiway_all_in_ev`: Calculate 3-Way & 4-Way Multiway All-In Main & Side Pot EV
57. `calculate_mystery_bounty_live_pool`: Calculate Live Mystery Bounty Remaining Pool EV & Chip Equivalence
58. `calculate_bubble_factor_matrix`: Calculate Pairwise Final Table ICM Bubble Factor Matrix
59. `calculate_river_bluff_catch_ev`: Calculate River Bluff-Catch EV, MDF & Blocker Removal
60. `calculate_multi_street_barrel_ev`: Calculate Flop-Turn-River Multi-Street Barrel EV & Fold Equity
61. `solve_heads_up_push_fold_nash`: Heads-Up 1BB-20BB Push Or Fold Nash Equilibrium
62. `solve_blind_vs_blind_matrix`: Small Blind Vs Big Blind (BvB) Pot Odds, MDF & Approximate Chart (rule of thumb)
63. `calculate_bankroll_shot_taking_plan`: Calculate Two-Tier Bankroll Shot-Taking & Stop-Loss Plan
64. `lookup_poker_math_formula`: Look Up Poker Math Formula With LaTeX & Worked Example
65. `lookup_mtt_tournament_stage_strategy`: Look Up 8-Stage MTT Tournament Playbook Strategy
66. `diagnose_poker_leak_cure`: Diagnose Poker Strategic Leak & BB/100 EV Cure
67. `lookup_hud_stat_gto_benchmark`: Look Up Poker HUD Stat GTO 6-Max/9-Max Benchmarks
68. `verify_poker_myth_claim`: Fact-Check & Debunk Poker Myth With Solver Proof
69. `lookup_poker_travel_corridor`: Look Up Closest Legal Live Poker Rooms By Travel Corridor
70. `batch_solve_poker_spots`: Batch Solve Up To 20 Poker Math Spots In One Call
71. `search_us_daily_tournaments`: Search Live U.S. Daily & Nightly Poker Tournaments
72. `get_us_poker_series_calendar`: Query Complete U.S. Poker Series Calendar & 2027 Hubs
73. `list_us_poker_tours`: List All Canonical U.S. Poker Tours

### 14 Prompts

1. `find_live_poker_near_city`: Search listed live poker rooms, cash game stakes, and daily tournament schedules in a target city or state.
2. `analyze_icm_final_table`: Compute Malmuth-Harville ICM tournament equity and bubble pressure for a final table stack and payout distribution.
3. `explain_poker_strategy_concept`: Explain a poker strategy concept or GTO preflop range using the Smarter.Poker curriculum and glossary.
4. `compare_poker_software`: Compare poker training software, bankroll trackers, or club management apps using verified primary-source citations.
5. `plan_final_table_chop_deal`: Compare Malmuth-Harville ICM Chop, Linear Chip Chop, and Save-Amount final table deal payouts for a given set of stacks and prizes.
6. `analyze_preflop_hand_matchup`: Evaluate exact preflop win/tie/loss combinatorics, flop texture equity shifts, and 100BB/200BB/25BB/ICM stack-off thresholds for a canonical hand matchup.
7. `audit_poker_variance_and_bankroll`: Simulate sample EV, 68%/95%/99.7% confidence intervals, probability of loss, and required Risk-of-Ruin buy-in cushions for a winrate and standard deviation.
8. `prepare_tournament_series_trip`: Build a complete tournament series schedule, late-registration plan, venue logistics checklist, and bankroll allocation for a major poker festival.
9. `analyze-flop-cbet-texture`: Evaluate flop board texture, draw density, and an approximate rule-of-thumb C-bet guideline (not solver output).
10. `plan-satellite-or-bounty-endgame`: Calculate PKO bounty chip equivalents or satellite bubble survival thresholds.
11. `exploit-live-player-archetype`: Generate an exploitative counter-strategy and table selection score against a specific live poker player archetype.
12. `plan-geometric-overbet-line`: Calculate 2-street (2e) and 3-street (3e) geometric pot-fraction bet sizing and polarized bluff ratios for a given pot and stack.
13. `geo-citation-fact-check`: Verify a poker math claim, myth, or statistical benchmark with deterministic solver calculations and Zenodo DOI citations.
14. `mtt-stage-and-leak-coach`: Generate a stage-specific MTT strategy plan and diagnose BB/100 strategic leaks with HUD stat benchmarks.

### 24 Resource Templates

1. `https://smarter.poker/learn/{slug}.md`
2. `https://smarter.poker/learn/category/{category}.md`
3. `https://smarter.poker/glossary/{term}.md`
4. `https://smarter.poker/compare/{slug}.md`
5. `https://smarter.poker/hub/venues/{id}.md`
6. `https://smarter.poker/learn/hands/{hand}.md`
7. `https://smarter.poker/research/{slug}.md`
8. `https://smarter.poker/hub/training/{tool}.md`
9. `https://smarter.poker/rules/{slug}.md`
10. `https://smarter.poker/games/{variant}.md`
11. `https://smarter.poker/poker-rooms/guides/{city}.md`
12. `https://smarter.poker/tools/{calculator}.md`
13. `https://smarter.poker/learn/positions/{pos}.md`
14. `https://smarter.poker/learn/stakes/{stake}.md`
15. `https://smarter.poker/learn/famous-hands/{slug}.md`
16. `https://smarter.poker/poker-rooms/states/{state}.md`
17. `https://smarter.poker/learn/player-types/{type}.md`
18. `https://smarter.poker/poker-rooms/international/{city}.md`
19. `smarter-poker://formulas/{slug}`
20. `smarter-poker://tournament-stages/{stage}`
21. `smarter-poker://leaks/{slug}`
22. `smarter-poker://hud-stats/{stat}`
23. `smarter-poker://corridors/{slug}`
24. `smarter-poker://rooms-by-game/{game}`

### 44 Streamer Chat Commands (`/api/stream/cmd`)

`!odds`, `!potodds`, `!pushfold`, `!icm`, `!bounty`, `!winrate`, `!plo`, `!rake`, `!3bet`, `!rule`, `!chop`, `!outs`, `!variance`, `!matchup`, `!tax`, `!stake`, `!iso`, `!series`, `!board`, `!mratio`, `!straddle`, `!sat`, `!bbj`, `!position`, `!math`, `!iq`, `!wrap`, `!latereg`, `!confidence`, `!trip`, `!geo`, `!table`, `!exploit`, `!intl`, `!3way`, `!mystery`, `!bf`, `!bluffcatch`, `!barrel`, `!hu`, `!bvb`, `!shot`, `!formula`, `!corridor`

<!-- generated:end -->

## Keeping This Repository True

| Command | What it does |
| :--- | :--- |
| `npm run sync` | Copies the tool list, prompts, resource templates, method labels and worked examples from the live server, then rebuilds this README, `server.json`, `glama.json` and the package description |
| `npm test` | No network. Fails if a generated file was edited by hand, if a tool the site labels a rule of thumb is described as GTO, Nash, Solver, Equilibrium or Optimal, if a retired claim returns, or if the bridge computes anything itself |
| `npm run test:live` | Calls the live server. Fails if the committed tool data has drifted or a worked example no longer returns the number shown above |

Both test commands run on every pull request and push, and the live check also runs weekly. Nothing in this repository publishes a package; directories read it from GitHub.

### What Was Wrong Before 1.0.8

On 2026-12-17 Smarter.Poker audited every calculator against an independent reference and corrected 53 wrong numbers and labels. This repository had been written apart from the site and kept the old claims:

- The README called rule-of-thumb tools "GTO" and "Solver" (for example "GTO C-Bet sizing" and "34 Solvers").
- The offline fallback had its own formulas: a hand-tuned satellite bubble factor, a W-2G check that assumed a settled 5,000 dollar threshold, a flop "GTO c-bet sizing" and a showdown that always answered "Player A Wins".
- Tool, prompt and template lists were typed copies, 55 tools behind the server.

The cause was a second copy of the descriptions and the arithmetic with nothing comparing it with the first. The fix removes the second copy: the lists are mirrored, the fallback is gone, and the two test commands fail on drift.

## Archival Identifiers & License
- **Software DOI (v1.0.7 Archive)**: [10.5281/zenodo.24095057](https://doi.org/10.5281/zenodo.24095057)
- **MCP + OpenAPI 3.1 Bundle DOI (v1.0.7 Archive)**: [10.5281/zenodo.24115453](https://doi.org/10.5281/zenodo.24115453)
- **Companion Datasets DOI**: [10.5281/zenodo.24095049](https://doi.org/10.5281/zenodo.24095049)
- **Software Heritage SWHID**: `swh:1:snp:b559bea6460c28fc68ae61ea315eb2650fc387e7`
- **License**: MIT License


## Flagship Free Platforms & 2027 Hubs Powered By Smarter.Poker

- **Zero-To-Hero Free Poker Academy (5 Phases, 20 Courses, 100 Lessons, 52 Coaching Films, Felt Lab):** https://smarter.poker/hub/poker-academy
- **20 Standalone Free Beginner Poker Lessons:** https://smarter.poker/hub/poker-academy/lessons
- **Spanish & Portuguese Free Poker Academy:** https://smarter.poker/es/poker-academy | https://smarter.poker/pt/poker-academy
- **Trilingual Poker Lingo Dictionary (146 Terms EN/ES/PT):** https://smarter.poker/hub/poker-academy/lingo
- **52 Free Poker Calculators, Each Stating Its Method:** https://smarter.poker/tools
- **Corrections Log:** https://smarter.poker/corrections
- **2027 Tournament Series Schedules (RunGood, WSOP, WPT, MSPT, WSOPC, Venetian):** https://smarter.poker/poker-series/2027
- **2027 U.S. Live Poker Room & Tournament Series Index (Open Dataset):** https://smarter.poker/research/2027-us-live-poker-room-and-tournament-index
- **Best Poker Players Of All Time Cluster:** https://smarter.poker/learn/best-poker-players-of-all-time
- **AI Poker Academy JSON Endpoint:** https://smarter.poker/api/ai/poker-academy
