# Kuaifall (落塊)

**English** | [繁體中文](README.zh-TW.md)

Kuaifall (said "kwai-fall") takes its name from 落塊, Chinese for "falling blocks". It is a falling-block puzzle arcade you play right in the browser. No install, no sign-up, works on phones and desktops.

**[Play now](https://victoryoyoyoo.github.io/kuaifall/)**

<p>
  <img src="assets/screenshot.png" alt="Desktop view: hold and score on the left, upcoming pieces on the right, FEVER meter beside the board" width="640">
  <img src="assets/mobile.png" alt="Mobile view: the board fills most of the screen with a row of keys below" width="180">
</p>

## Four modes

| Mode | How it plays |
| --- | --- |
| Endless | Play until the stack reaches the top. Every 10 lines raises the level and the pieces fall faster. No special blocks, pure skill. |
| 40-line sprint | After a 3-2-1 countdown the clock starts and stops when you clear 40 lines. No special blocks and no FEVER. A dashed finish line shows up on the board as you near the end. |
| Item frenzy | Marked special blocks show up at random and can set off chain reactions. |
| Daily challenge | Today's date (on your own device) decides the piece order, so everyone gets exactly the same pieces that day. Hit "Copy result" when you finish and paste it into your group chat. |

Scoring follows modern rules: back-to-back quads and T-twists (a T piece rotated into a slot before the clear) earn a streak bonus, consecutive clears build a combo, and clearing the whole board gives a perfect-clear bonus. Each mode keeps its own best score in your browser; the daily challenge only remembers today.

## FEVER

The vertical meter to the right of the board. Line clears, quads, T-twists and combos all charge it. When it is full, press `E` (or the FEVER button in the middle on mobile): the bottom row is knocked out, scores are doubled for 8 seconds, and the board frame glows gold. FEVER is off in the 40-line sprint to keep times fair.

## Special blocks (item frenzy)

About one piece in six carries a white mark on one of its cells. Clear the row that cell sits in and its effect fires:

| Mark | Name | Effect |
| --- | --- | --- |
| Starburst | Bomb | Also clears the rows directly above and below |
| Up-down arrow | Laser | Clears its entire column |
| Diamond | Prism | Removes every block of the same color on the board |

If a blast hits another special block, that one goes off too, and longer chains score more. While a marked piece is falling, the status bar above the board explains its effect. Marks also show in the hold slot and the next queue.

## Play against friends

When a game ends, the result card offers "Copy result" and "Challenge a friend". Copy result turns your score, lines and a link into a short message ready to paste. Challenge a friend makes a link: on phones it opens the share sheet, on desktop it copies to the clipboard. Your friend gets the exact same piece order and special-block positions you had, and at the end the game tells them how far ahead or behind they are. No accounts and no server; the score lives only in the link.

## Feel

Controls follow current mainstream conventions:

- Modern rotation with full wall-kick tables, including a separate table for the long bar
- Shuffled bag of seven: every 7 pieces contain each shape once, so you never wait forever for a long bar
- 0.5 s lock delay after landing, so you can still slide or rotate; the piece fades to warn you
- DAS and ARR on held left and right keys for fast repeated movement
- Hold one piece and preview the next three

## Controls

| Key | Action |
| --- | --- |
| `←` `→` or `A` `D` | Move left and right |
| `↑` `W` `X` | Rotate clockwise |
| `Z` | Rotate counterclockwise |
| `↓` or `S` | Soft drop |
| `Space` | Hard drop |
| `C` or `Shift` | Hold |
| `E` | Trigger FEVER |
| `P` or `Esc` | Pause |
| `R` | Restart |
| `Enter` | Start |
| `M` | Sound effects on/off |
| `B` | Music on/off |
| `1` to `4` | Switch mode (before a game or while paused) |

On phones and tablets you play with gestures right on the board: swipe left or right to move, tap to rotate, flick down to hard drop, drag down slowly to soft drop, and flick up to hold. A row of keys below offers FEVER, Hold and Drop. Prefer buttons? Tap "改用按鈕" (use buttons) to switch to classic on-screen buttons, and "改用手勢" to switch back; your choice is remembered. The "Mode" button at the top opens the mode menu at any time and pauses a running game first. The game also pauses itself when you switch tabs.

## Look and sound

A cleared row flashes with a sweep of light, folds toward the center and bursts into small particles while the blocks above slide down to fill the gap. Hard drops flash and kick up a little dust. Once the stack reaches row 14, the top of the board glows red and the music speeds up about 15% with a heartbeat bass. Finishing a sprint or beating your best score sends confetti up from the bottom. Quads, T-twists and perfect clears each have their own color and callout, and level-ups get their own banner. If your system has "reduce motion" turned on, these animations switch off and only the essential state changes remain.

There are two looks: a midnight-indigo arcade cabinet with faint scanlines on the board, and a white cabinet. The game starts in whichever matches your system's light or dark setting; the button at the top right switches between them, and your choice is remembered. Line clears play a soft swish plus a chime that climbs a pentatonic scale (C, D, E, G, A, high C) as your combo grows; a hard drop is a low kick with a short tick. All sound effects and music are synthesized live with Web Audio, with no audio files. The music is an original 8-bar loop that speeds up with your level and runs faster in sprint mode; music and sound effects toggle separately.

## Run it locally

Three code files, no packages and no build step. The heading and number fonts load from Google Fonts; without a connection the game falls back to system fonts and still plays. Double-click `index.html`, or start a static server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

```text
index.html         page structure
style.css          cabinet layout, both themes, mobile layout
game.js            rules, input, rendering, sound and music
assets/            app icons, README screenshots and the share preview image
manifest.webmanifest  home screen name and icons
robots.txt         search engine settings
sitemap.xml        site map
README.zh-TW.md    Traditional Chinese README
```

## License

MIT License, see [LICENSE](LICENSE). Feel free to remix it; please keep the original author credit.

Designed and built by [github.com/victoryoyoyoo](https://github.com/victoryoyoyoo).
