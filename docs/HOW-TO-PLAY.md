# How to Play Omega Ratrace

You are **Colby**, a marbled orange-and-white cat, and your ship is the cat. Stay in the ring corridor between the outer force-field walls and the central **Mouse Hole** box, shoot the rats and mice before they shoot you, and don't get caught.

## Goal

Clear every wave. A wave ends when all its enemies are gone; you get a wave-clear bonus of `wave number × 250` points and a short pause before the next wave. Waves 1 to 24 are hand-authored and get harder; after that they are generated from a seed and keep escalating.

## Flight

- **Rotate** left and right. Your heading is where the cat's ears point.
- **Thrust** to accelerate in that direction. Motion has inertia: you keep drifting when you stop thrusting, and there is a little drag.
- **Walls don't hurt you.** The outer edge of the playfield and the Mouse Hole box are force fields. Hitting one bounces you back (with a little energy loss) and sends off a spark. Use them to change direction.
- **Fire** a hairball in the direction you face. Up to 4 of your hairballs can be in the air at once. Each hairball bounces off a wall once before it expires, so you can shoot around corners.
- **Yarn bomb** (X or Shift) clears every enemy within a 170-pixel radius of Colby, except the Death Rat, and removes enemy pellets. You start with 1 bomb and can carry up to 3.

Your shots inherit half of your ship's velocity, so firing while moving forward adds speed to them.

## Enemies

| Enemy | Points | What it does |
|---|---|---|
| Droid mouse | 100 | Drifts in straight lines and bounces off walls. |
| Chaser rat | 250 | Homes in on Colby, steering around walls. Takes 2 hits. |
| Commander Cheddar | 500 | Slow, fires bursts of cheese pellets, drops tuna. Takes 3 hits. |
| Cheese mine | 150 | Drifts slowly, arms after about a second, and bursts into 6 crumbs when shot. Armed mines hurt on contact. |
| Death Rat | 0 | Cannot be killed by shots or bombs. Fast, and hunts you 42 seconds into a wave. Keep moving. |

Enemy cheese pellets hurt on contact. They die when they hit a wall and are cleared by bombs.

## Scoring

- Each kill adds its points, multiplied by your **combo**.
- A combo chains kills that happen within 2 seconds of each other. The multiplier rises with the chain: ×1 for the first two kills, ×2 for kills 3 and 4, and so on, up to **×5** from the 9th kill on. Once the chain times out, it resets.
- **Tuna** pickups (dropped by Commander Cheddar) are worth 500 points and give you one yarn bomb, up to 3. They expire after 8 seconds.
- **Extra lives** arrive at 10,000 and 30,000 points, then every 30,000 points after that.
- The **high-score table** keeps the top 8 scores. When you make it, enter your 3-letter initials. Scores are saved in your browser's local storage.

## Lives and dying

You start with **3 lives**. Colby has a **hull** of several hits per life, shown as cheese-wedge pips beside your lives (they flash red at 1 left). Touching an enemy, a cheese pellet or an armed mine costs 1 hull (the Death Rat costs 2), knocks you back and gives about 1.2 seconds of invulnerability. Pellets, mines and crumbs are destroyed by the hit; mice and rats bounce off. Tuna restores 1 hull. At 0 hull you lose a life and respawn with a full hull and a brief spell of invulnerability. You respawn after a short death animation with a brief spell of invulnerability. The game ends when you run out of lives; then you enter your initials if the score qualifies.

## Controls

| Action | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Rotate | ← → or A D | D-pad left/right; left stick aims the ship | Left virtual stick (aim) |
| Thrust | ↑ or W | D-pad up; push the left stick (further = more thrust) | Left virtual stick magnitude |
| Fire | Space or Z | A or RT | FIRE button (right) |
| Yarn bomb | X or Shift | B, X or LB | BOMB button (right) |
| Pause | P or Esc | Start | Pause menu |
| Select / confirm | Enter | A | Tap |
| Mute | M | | |
| CRT scanlines on or off | C | | |
| VIC-20 retro mode on or off | V | | |
| Fullscreen | F | | |

The touch controls appear automatically on touch devices. The page never needs pointer lock.

### Options

The options menu (reached from the pause menu) sets:

- Master, sound-effect and music volumes
- CRT filter on or off (default on)
- Autofire and mute
- VIC-20 mode on or off (also the **V** key)

Settings are saved in your browser's local storage.

### VIC-20 retro mode

Press **V** (or use the options row) to draw the whole game, HUD and menus included, at a low 232x130 resolution restricted to the 16-colour VIC-I palette, then scale it up with hard pixel edges. The CRT and glow effects are off in this mode. Gameplay is identical; only the rendering changes. The choice is saved.

![VIC-20 mode](site/img/vic.png)

## URL options for testing

These are for demos and debugging. Append them to the game URL:

- `?autostart=1` skips the title screen.
- `?seed=N` fixes the random seed, so a run is repeatable.
- `?wave=N` starts at wave N.
- `?bot=1` lets the autopilot play.
- `?debug=1` shows FPS and entity count.
- `?difficulty=hard|normal|easy|kitten` sets the difficulty (HARD 3 hull hits, NORMAL 5, EASY 8, KITTEN 13); also an Options row.
- `?vic=1` starts in VIC-20 retro mode.

Example: `index.html?autostart=1&seed=1`.

## Tips

- Keep the Death Rat moving: it is fast, so stay on the far side of a wall and bounce around the ring.
- Chain kills within 2 seconds to keep the multiplier high.
- Save a bomb for a crowded wave, not for a single mouse.
- Use ricochets: a hairball fired at a wall at an angle can come back and hit something behind you.
