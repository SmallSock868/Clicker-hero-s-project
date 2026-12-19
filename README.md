# Emberwake

Open index.html to play the browser edition. Download Emberwake.zip for the Godot 4.8 project. Both editions have independent local saves.

Open project.godot in Godot 4.8 and press F5. No plugins required.

Auto attacks run immediately. Strike for extra damage. Toggle Auto forge to buy blade levels and Flare on bosses to spend a full 10-second charge for eight seconds of damage. Spend each boss point on Force or Bounty. Rekindle after defeating stage 30 or push farther for a larger payout. Only embers and automation switches survive a reset. Saves every five seconds and on normal exit in user://ember.cfg. No offline earnings yet.

## Tuning
For stage s, base HP = 30 × 1.12^(s−1), multiplied by five every tenth stage. Gold = 6 × 1.095^(s−1) × 1.32^Bounty, quadrupled on bosses and rounded up. Blade level b costs ceil(12 × 1.22^b) to advance. DPS = 6 × 1.18^b × 1.35^floor(b/10) × 1.22^Force × (1 + 0.25 × embers). Rekindling awards floor((cleared stages / 30)^1.5) embers.

Run godot --headless --script test.gd to simulate both automation switches enabled and all points in Force, with zero or two strikes per second. Initial balance covers the first reset only. Artwork is procedural placeholder geometry.
