# Kuaifall (落塊)

<details>
<summary><b>繁體中文說明（點這裡展開）</b></summary>

英文名 Kuaifall 唸作「kwai-fall」，取自「落塊」。在瀏覽器裡就能玩的方塊消除遊戲。不用安裝、不用登入，手機和電腦都能直接開。

**[直接開始玩](https://victoryoyoyoo.github.io/kuaifall/)**


## 四種模式

| 模式 | 玩法 |
| --- | --- |
| 經典無盡 | 疊到頂端才結束，每消 10 行升一級，方塊越掉越快。沒有特殊方塊，純比技術。 |
| 40 行競速 | 3、2、1 倒數完開始計時，消滿 40 行就停，看你花了幾秒。沒有特殊方塊也沒有 FEVER，最後 20 行盤面上會出現終點虛線。 |
| 道具狂熱 | 會隨機出現帶記號的特殊方塊，能連鎖引爆。 |
| 每日挑戰 | 用當天日期決定出塊順序，同一天所有人抽到的方塊完全一樣。打完按「複製戰績」貼到群組，看誰最高。 |

分數照現代規則計算：一次消四行和 T-Spin 連續打出來有 Back-to-Back 加成，連續消行有連擊加分，把整個盤面清空還有全消獎勵。各模式的最佳紀錄分開存在瀏覽器裡，每日挑戰只記當天的。

## FEVER

棋盤右邊那條直立的能量條。消行、四消、T-Spin、連擊都會充能，集滿之後按 `E`（手機按中間的 FEVER 鈕）發動：最底下一行直接被震掉，接下來 8 秒得分變 2 倍，棋盤外框會發金光。40 行競速為了保持公平，不開放 FEVER。

## 特殊方塊（道具狂熱）

大約每六個方塊，會有一個方塊的其中一格帶著白色記號，把那一格所在的那一行消掉，就會觸發它的效果：

| 記號 | 名稱 | 效果 |
| --- | --- | --- |
| 放射星 | 炸彈 | 上下兩行一起炸掉 |
| 上下箭頭 | 貫穿 | 它所在的整條直行全部清空 |
| 菱形 | 稜鏡 | 盤面上和它同顏色的方塊全部消失 |

被波及的格子裡如果還有特殊方塊，會接著引爆，連鎖越長分數越高。正在落下的方塊帶記號時，棋盤上方的狀態列會寫出它的效果；保留區和「接下來」也看得到記號。

## 跟朋友比

每一局結束後，結果卡片下方有「複製戰績」和「用這局下戰帖」。複製戰績會把分數、行數和連結整理成一段文字，直接貼到群組。下戰帖則會產生一條連結，手機會直接跳出分享選單，電腦則是複製到剪貼簿。朋友打開連結，拿到的方塊順序和特殊方塊位置都和你那局一模一樣，結束時畫面會直接告訴他贏你多少、或還差多少。不用註冊，也不用伺服器，成績只寫在連結裡。

## 手感

操作規則照現在主流版本的做法：

- SRS 旋轉系統，包含完整的踢牆表，I 方塊另外一套
- 7-bag 出塊，每 7 個方塊裡七種形狀各出現一次，不會連續等不到長條
- 落地後有 0.5 秒緩衝，這段時間還能移動或旋轉，方塊會慢慢變淡提醒你快鎖住了
- 按住左右鍵有 DAS 與 ARR，長按會加速連續移動
- 可以保留一個方塊，也看得到後面三個

## 操作

| 按鍵 | 動作 |
| --- | --- |
| `←` `→` 或 `A` `D` | 左右移動 |
| `↑` `W` `X` | 順時針旋轉 |
| `Z` | 逆時針旋轉 |
| `↓` 或 `S` | 加速下落 |
| `空白鍵` | 直接落到底 |
| `C` 或 `Shift` | 保留方塊 |
| `E` | 發動 FEVER |
| `P` 或 `Esc` | 暫停 |
| `R` | 重新開始 |
| `Enter` | 開局 |
| `M` | 音效開關 |
| `B` | 背景音樂開關 |
| `1`～`4` | 切換模式（開局前或暫停時） |

手機和平板預設用手勢操作，直接在棋盤上：左右滑動移動、點一下旋轉、快速往下滑直接落下、慢慢往下拖加速落下、往上滑保留。下方另有 FEVER、保留、落三顆按鍵。不習慣手勢的話，按下方的「手勢」可以切成傳統按鈕（左下移動、右下旋轉），選擇會記在瀏覽器裡。上方的「模式」按鈕隨時能叫出模式選單，遊戲中按會先暫停。切到別的分頁時遊戲會自動暫停。

## 畫面細節

消行時那一列會先亮起一道掃光，再往中間收起來，方塊碎成小顆粒往外噴，上面的方塊接著順順地滑下來補位。直接落下時方塊會閃一下、揚起一點灰塵；疊到第 14 行以上時，棋盤頂端會透出紅光，背景音樂加快約 15% 並加入心跳般的低音。跑完 40 行或打破最高分時，會有一陣彩色碎片從底部噴上來。四消、T-Spin、全消各有自己的顏色和提示，升級時會另外跳出等級提示。如果系統有開「減少動態效果」，這些動畫會自動關掉，只保留必要的狀態變化。

介面有兩種：深夜靛藍的街機框體（棋盤上有很淡的掃描線）和白色街機。一開始會跟著你電腦或手機的深淺色設定；右上角的按鈕可以切換，選擇會記在瀏覽器裡。消行時是一聲柔和的刷聲加上鈴聲，連擊越長鈴聲就沿著五聲音階往上爬（C、D、E、G、A、高音 C）；直落是一記低頻鼓點加一聲很短的敲擊聲。音效和背景音樂全部用 Web Audio 即時合成，沒有載入任何音檔。背景音樂是一段原創的 8 小節循環，等級越高節奏越快，競速模式會用比較快的版本；音樂和音效可以分開關。

## 在自己電腦上跑

程式只有三個檔案，沒有任何套件或建置步驟。標題與數字用的字型從 Google Fonts 載入，沒有網路時會自動換成系統字型，遊戲照樣能玩。直接雙擊 `index.html` 就能玩，或是開一個靜態伺服器：

```bash
python3 -m http.server 8000
```

然後打開 `http://localhost:8000`。

```text
index.html   頁面結構
style.css    機台版面、兩套配色與手機版排版
game.js      遊戲規則、輸入、繪圖、音效與音樂
assets/      說明文件截圖與分享預覽圖
robots.txt   搜尋引擎設定
sitemap.xml  網站地圖
README.md    這份說明
```

## 授權

MIT License，詳見 [LICENSE](LICENSE)。歡迎拿去改，轉用時請保留原作者標示。

由 [github.com/victoryoyoyoo](https://github.com/victoryoyoyoo) 設計與製作。

</details>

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
| 40-line sprint | After a 3-2-1 countdown the clock starts and stops when you clear 40 lines. No special blocks and no FEVER. A dashed finish line appears for the last 20 lines. |
| Item frenzy | Marked special blocks show up at random and can set off chain reactions. |
| Daily challenge | Today's date decides the piece order, so everyone gets exactly the same pieces that day. Hit "Copy result" when you finish and paste it into your group chat. |

Scoring follows modern rules: back-to-back quads and T-Spins earn a Back-to-Back bonus, consecutive clears build a combo, and clearing the whole board gives a perfect-clear bonus. Each mode keeps its own best score in your browser; the daily challenge only remembers today.

## FEVER

The vertical meter to the right of the board. Line clears, quads, T-Spins and combos all charge it. When it is full, press `E` (or the FEVER button in the middle on mobile): the bottom row is knocked out, scores are doubled for 8 seconds, and the board frame glows gold. FEVER is off in the 40-line sprint to keep times fair.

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

- SRS rotation with full wall-kick tables, including the separate I-piece table
- 7-bag randomizer: every 7 pieces contain each shape once, so you never wait forever for a long bar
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

On phones and tablets you play with gestures right on the board: swipe left or right to move, tap to rotate, flick down to hard drop, drag down slowly to soft drop, and flick up to hold. A row of keys below offers FEVER, Hold and Drop. Prefer buttons? Tap "手勢" (gestures) to switch to classic on-screen buttons; your choice is remembered. The "Mode" button at the top opens the mode menu at any time and pauses a running game first. The game also pauses itself when you switch tabs.

## Look and sound

A cleared row flashes with a sweep of light, folds toward the center and bursts into small particles while the blocks above slide down to fill the gap. Hard drops flash and kick up a little dust. Once the stack reaches row 14, the top of the board glows red and the music speeds up about 15% with a heartbeat bass. Finishing a sprint or beating your best score sends confetti up from the bottom. Quads, T-Spins and perfect clears each have their own color and callout, and level-ups get their own banner. If your system has "reduce motion" turned on, these animations switch off and only the essential state changes remain.

There are two looks: a midnight-indigo arcade cabinet with faint scanlines on the board, and a white cabinet. The game starts in whichever matches your system's light or dark setting; the button at the top right switches between them, and your choice is remembered. Line clears play a soft swish plus a chime that climbs a pentatonic scale (C, D, E, G, A, high C) as your combo grows; a hard drop is a low kick with a short tick. All sound effects and music are synthesized live with Web Audio, with no audio files. The music is an original 8-bar loop that speeds up with your level and runs faster in sprint mode; music and sound effects toggle separately.

## Run it locally

Just three files, no packages and no build step. The heading and number fonts load from Google Fonts; without a connection the game falls back to system fonts and still plays. Double-click `index.html`, or start a static server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

```text
index.html         page structure
style.css          cabinet layout, both themes, mobile layout
game.js            rules, input, rendering, sound and music
assets/            README screenshots and the share preview image
robots.txt         search engine settings
sitemap.xml        site map
```

## License

MIT License, see [LICENSE](LICENSE). Feel free to remix it; please keep the original author credit.

Designed and built by [github.com/victoryoyoyoo](https://github.com/victoryoyoyoo).
