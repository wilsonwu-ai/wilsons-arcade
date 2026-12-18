# Wilson’s Arcade

[Open the arcade](https://wilsonwu-ai.github.io/wilsons-arcade/)

Choose a rooftop soccer match or a 3D swing race. Both games run in a browser and support touch, keyboard, and private two-player invites.

## Skyline Strikers

[Play soccer](https://wilsonwu-ai.github.io/wilsons-arcade/soccer.html)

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

## Neon Tether

[Play the Spiderverse selection](https://wilsonwu-ai.github.io/wilsons-arcade/tether.html)

Race a grappling courier through a two-kilometer city course with 19 speed rings and five computer riders. Hold Space, a mouse button, or a finger on the screen to swing. Release to dive. Steer with A and D, arrows, or a horizontal drag. Release while rising for a trick boost. WebGL 2 is required.

## Inviting a friend

Use the friend option in either game. Create a room, then give one trusted friend the invite link or eight-character code. The host keeps the tab open. The public PeerJS service introduces the two browsers, which exchange gameplay data over WebRTC. Direct connections can expose network addresses to the other player and may fail behind restrictive firewalls. No account is required. This is casual play without server-side adjudication. Both sides need an active tab. Live games keep running while the menu is open.

Press Esc for the in-game menu or M to toggle audio. Sound, match preferences, and fastest race time are kept in local browser storage.

## Development

Run these commands in the project folder using Node 22 or newer and Python 3.

```sh
npm test
npm start
```

Open [the local arcade](http://127.0.0.1:8746/). GitHub Pages serves the root of main. All play assets use relative paths. No package installation or build is required.

The soccer simulator and the racing physics use 120 Hz steps. Canvas 2D draws the pitch and articulated soccer players. Three.js renders the recycled city blocks and jointed riders. Audio cues use Web Audio. The graphic menu chevrons come from the editable Rive project in `strike/`. Run `rive strike` for a live preview or `sh strike/render.sh` with the Rive CLI and FFmpeg to rebuild the sprite sheet.

The illustrated covers and soccer skyline are original AI-generated art. Third-party browser libraries and fonts are bundled in `assets/vendor` alongside their licenses. Three.js r170 and PeerJS 1.5.5 use MIT licenses. Barlow and Barlow Condensed use the SIL Open Font License.
