# Wilson’s Arcade

[Open the arcade](https://wilsonwu-ai.github.io/wilsons-arcade/)

Play the Union Cup on a Toronto rooftop, swing to a union job site or race across the city. Both games run in a browser and support touch, keyboard, and private two-player invites.

## Skyline Strikers · Union Cup

[Play soccer](https://wilsonwu-ai.github.io/wilsons-arcade/soccer.html)

Your first **Quick match** opens a solo tutorial. Dribble right with the right arrow or stick, tap Space or Dash, then hold D or Shoot and release to score. There’s no clock or opposition. Choose **Skip tutorial** to go straight to kickoff. To replay, open **How to play** and select **Play tutorial**. During a match the bottom of the screen shows the keyboard controls for each player or the touch controls.

Open **Union kits** on the title screen or from the pause menu. Choose a player and tap the jersey to turn it over. The left and right arrow keys change players. Up shows the front and Down shows the back.

All eight players wear different uniforms. The large number on each player’s shirt identifies their local. The smaller number on the shorts identifies the player. Select **New York** beside Bolts to switch the four blue uniforms and the corresponding pitch banners. Each browser remembers its own choice.

| Team | Outfield players | Goalkeeper |
| --- | --- | --- |
| Rivets | Local 30, ATU 113, SMART 540 | Ironworkers 721 |
| Bolts · Home | IBEW 103, SMART 17, Ironworkers 7 | CUPE 79 |
| Bolts · New York | IBEW 3, SMART 28, Ironworkers 40 | TWU 100 |

Rio’s red jersey adapts Union Made Apparel’s 2026 Toronto Labour Day design for Sheet Metal Workers & Roofers Local 30. The other eleven designs are unofficial arcade concepts.

Wilson wears number 8 and takes the first kickoff for the blue Bolts. Score three goals or lead when the 90 seconds run out. A tie goes to golden goal. Free practice removes the opposing outfielders and clock.

| Action | Solo or online | Local blue | Local red |
| --- | --- | --- | --- |
| Move | Arrows | WASD | Arrows |
| Pass or hold to press | S | F | K |
| Charge and release shot | D | G | L |
| Lob | A | H | J |
| Through ball | W | T | I |
| Dash | Space | Left Shift | Enter |
| Switch defender | C | Q | O |

Aim with movement. For a bicycle kick, lob to a teammate and hold Shoot while the ball is in flight. Press V for a wider view, N to change the lights, or R to reset practice. Select the sliders on the title screen to set CPU difficulty. Local 2P shares a keyboard.

## Neon Tether · Union jobs and racing

[Play the Spiderverse selection](https://wilsonwu-ai.github.io/wilsons-arcade/tether.html)

Your first solo race or swing to a job opens a three-step tutorial. Try holding a line, releasing on the upswing and steering into a gold ring. You can skip it or replay it from **Tutorial** on the main menu. The controls stay on screen during play. At the finish, click or tap **Race again** or press Enter with it selected. Holding or releasing Space on the results screen won’t start a new race.

Choose Toronto, New York City or Boston with **C**, change the time of day with **T** and switch couriers with **V**. The Local 30 courier wears a spiked red mask, a webbed suit and studded cuffs under the grey fleece vest. Open **View vest** to see the [front](https://wilsonwu-ai.github.io/wilsons-arcade/tether.html#vest-front), [back](https://wilsonwu-ai.github.io/wilsons-arcade/tether.html#vest-backside) or [profile](https://wilsonwu-ai.github.io/wilsons-arcade/tether.html#vest-profile). Use Left and Right to switch views and Esc to return. The full embossed Toronto seal uses the supplied vest artwork. At racing distance, the crest shows the skyline and a large 30.

**Union jobs** offers four assignments per city. Connect HVAC ducts, raise beams, fit roof panels or help a bus driver navigate a detour. Choose **Swing to site** for a 330–630 m approach. Each gold ring widens the target. **Start at site** skips the approach. Tap or press Space as the moving line enters the green zone. Make all three placements without a miss to earn three stars.

**Union hall** lets you search by local number, trade or organization and choose a group to ride for in each city. The [directory and sources](UNION-SOURCES.md) cover 74 Toronto-area entries, 86 New York-area entries and 61 Boston-area entries, including regional councils and the Hammer Heads training program. These are selected groups across the three regions. The cityscapes are stylized and the assignments are fictional. No union endorsement is implied.

Select **Start race** to guide a grappling courier through a two-kilometer city course with 19 speed rings and five computer riders. Hold Space, a mouse button, or a finger on the screen to swing. Release to dive. Steer with A and D, arrows, or a horizontal drag. Release while rising for a trick boost. WebGL 2 is required.

## Inviting a friend

Use the friend option in either game. Create a room, then give one trusted friend the invite link or eight-character code. The host keeps the tab open. The public PeerJS service introduces the two browsers, which exchange gameplay data over WebRTC. Direct connections can expose network addresses to the other player and may fail behind restrictive firewalls. No account is required. This is casual play without server-side adjudication. Both sides need an active tab. Live games keep running while the menu is open.

Press Esc for the in-game menu or M to toggle audio. Sound, match preferences, kit selection, city, light, suit, supported crews, job stars and fastest race time are kept in local browser storage.

## Development

Run these commands in the project folder using Node 22 or newer and Python 3.

```sh
npm test
npm start
```

Open [the local arcade](http://127.0.0.1:8746/). GitHub Pages serves the root of main. All play assets use relative paths. No package installation or build is required.

The soccer simulator and the racing physics use 120 Hz steps. Canvas 2D draws the pitch and articulated soccer players. Three.js renders the recycled city blocks and jointed riders. Audio cues use Web Audio. The graphic menu chevrons come from the editable Rive project in `strike/`. Run `rive strike` for a live preview or `sh strike/render.sh` with the Rive CLI and FFmpeg to rebuild the sprite sheet.

The illustrated covers and soccer skyline are original AI-generated art. Third-party browser libraries and fonts are bundled in `assets/vendor` alongside their licenses. Three.js r170 and PeerJS 1.5.5 use MIT licenses. Barlow and Barlow Condensed use the SIL Open Font License.
