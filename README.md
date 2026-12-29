<p align="center"><img src="public/assets/my-logo.png" alt="SpicyFalcon logo: a hooded little figure in a blue ring" width="110"></p>

<h1 align="center">SpicyFalcon OS</h1>

<p align="center">
  <b>A portfolio you boot into.</b><br>
  A Windows 7 PC from about 2010, rebuilt in the browser. My projects and my resume are files and programs on it.
</p>

<p align="center">
  <a href="https://github.com/SpicyFalcon619/spicyfalcon-os/actions/workflows/ci.yml"><img alt="Build and test" src="https://github.com/SpicyFalcon619/spicyfalcon-os/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="React 19" src="https://img.shields.io/badge/React-19-20232a?logo=react&logoColor=61DAFB">
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white">
  <img alt="Zustand" src="https://img.shields.io/badge/state-Zustand-433e38">
  <img alt="Sounds made with Web Audio" src="https://img.shields.io/badge/sounds-Web%20Audio-0b7285">
  <img alt="Hosted on Vercel" src="https://img.shields.io/badge/hosted%20on-Vercel-000000?logo=vercel&logoColor=white">
</p>

<p align="center">
  <a href="https://spicyfalcon-os.vercel.app"><b>Turn it on</b></a> ·
  <a href="https://spicyfalcon-os.vercel.app/resume.pdf">Resume (PDF)</a> ·
  <a href="https://spicyfalcon619.github.io">Classic portfolio</a>
</p>

![The desktop with the Start menu open, an Explorer window and Windows Media Player playing](docs/screenshot.png)

---

## Contents

- [Why a desktop](#why-a-desktop)
- [Things to try](#things-to-try)
- [The desktop](#the-desktop)
- [Without the mouse](#without-the-mouse)
- [The programs](#the-programs)
- [The games](#the-games)
- [The original games](#the-original-games)
- [How it works](#how-it-works)
- [Run it locally](#run-it-locally)
- [Tests](#tests)
- [Project structure](#project-structure)
- [Privacy](#privacy)
- [Credits](#credits)

---

## Why a desktop

A portfolio is usually a page you scroll past. This one is a place you look around in. Between 2009 and 2014 a lot of us grew up on this screen: the glass, the startup sound, the cousin who was "good with computers", the game that needed the second disc. I wanted that feeling back, and I wanted my work to live inside it, not beside it.

It is also an honest engineering exercise: a window manager, a taskbar, a file explorer, a dozen and more programs and a sound system, without a UI kit underneath.

<p align="center"><img src="docs/boot.gif" alt="The start-up animation: four lights meet and become the SpicyFalcon logo" width="480"></p>

---

## Things to try

1. Open **My Projects** on the desktop, or type a project's name in the Start menu.
2. Drag a window to the edge, or grab its title bar and shake it.
3. Open four windows and press <kbd>Ctrl</kbd> + <kbd>`</kbd>.
4. Open **Internet Explorer**. It never left 2010. Read the headlines and sign the guestbook.
5. Say hello in **Messenger**.
6. Type a cheat code from a game you know, right on the desktop.
7. Click the speaker next to the clock and move the slider. Watch the green bar.
8. Press <kbd>F1</kbd> and put the mouse away.
9. Play **DOOM**. It is the real one from 1993, running in the browser.
10. Open **GTA Vice City**, survive the installer, and drive through **Palm City**.
11. Still have the games from a real Windows 7? Open **Original Games** and [play those](#the-original-games).

There are **33 hidden things**. *Start > Games > Hidden Things* keeps count and gives hints. Old habits help.

---

## The desktop

| Part | What works |
|---|---|
| **Windows** | Drag, resize from every edge, minimise, maximise, Snap to the sides and the top, Shake to clear the rest, Peek, Flip 3D |
| **Taskbar** | Drag the buttons into your order, pin what you like, hide it, make it small or put names on the buttons. Live window previews, jump lists, green progress on the buttons, network, battery, clock with calendar, notifications |
| **Start menu** | Search across programs, files and settings, All Programs, Run, shut down, restart, sleep, lock and log off |
| **Sound** | A volume slider and a Volume Mixer with live level meters: green is what you hear, grey is how loud a program would be with its slider at the top |
| **Desktop** | Icons you can move, copy, rename and delete, right-click menus, a Recycle Bin, sticky notes, gadgets |
| **Sounds** | A scheme written for this site, or the original Windows ones from the visitor's own PC |
| **Personalisation** | Themes, wallpapers, glass colours, and screen savers: Bubbles, Mystify, 3D Pipes and one from a film |

![Flip 3D with four open windows](docs/flip3d.jpg)

<p align="center"><img src="docs/mixer.gif" alt="The Volume Mixer while the media player plays: green bars move for the speakers and for the player" width="420"></p>

---

## Without the mouse

The desktop, its windows, menus and folders all work from the keyboard. Only Paint and some of the games still want a mouse. <kbd>F1</kbd> shows the full list and ticks off what you have used.

| Keys | What happens |
|---|---|
| <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + arrow | Snap left or right, fill the screen, put away |
| <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>D</kbd>, <kbd>E</kbd>, <kbd>R</kbd>, <kbd>L</kbd>, <kbd>P</kbd>, <kbd>X</kbd> | Desktop, Computer, Run, lock, projector, Mobility Center |
| <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>1</kbd> to <kbd>9</kbd> | The programs on the taskbar |
| <kbd>Alt</kbd> + <kbd>Q</kbd> | Switch windows, with live pictures |
| Arrows, <kbd>Enter</kbd>, first letters | Icons, folders, menus and the Start menu |
| <kbd>Ctrl</kbd> + <kbd>C</kbd>, <kbd>Ctrl</kbd> + <kbd>V</kbd> | Copy a file to the desktop, with an estimate of the time left that nobody should trust |

A web page does not get the Windows key, so <kbd>Ctrl</kbd> + <kbd>Alt</kbd> stands in for it. *Use the whole keyboard* (in the <kbd>F1</kbd> window) goes full screen and asks the browser for the rest. Chrome and Edge agree, and then the real Windows key and <kbd>Alt</kbd> + <kbd>Tab</kbd> work too. There is also an On-Screen Keyboard, which lights up as you type.

---

## The programs

| Kind | Programs |
|---|---|
| **About me** | About Me, Resume.pdf, My Projects, Task Manager with a GitHub tab |
| **Everyday** | Explorer, Internet Explorer, Notepad, Paint, Calculator, Photo Viewer, Command Prompt, Control Panel, Device Manager, Character Map, Messenger |
| **Music** | Windows Media Player with six tunes written for this desktop, and Spicetify, which plays a Spotify playlist through Spotify's own embed |
| **Games** | The Windows 7 line-up, DOOM, and six of my own, listed below |

Messenger answers questions about my projects. The replies are written in advance, and it says so.

![Internet Explorer on SpicyNet, a small web of its own as it looked around 2010, with Messenger in front](docs/web.jpg)

---

## The games

<p align="center"><img src="docs/palm-city.webp" alt="Palm City: a pink car drives through a neon city at night, seen from above" width="640"></p>

The *Games* folder has the same line-up as on a Windows 7 PC. Microsoft's own programs are not mine to give away, so these are written from scratch to play like them.

| Windows 7 | What is in it |
|---|---|
| **Chess Titans** | A 3D board that turns, with porcelain, wooden or frosted glass pieces, and ten levels. The computer thinks in a Web Worker, so the desktop never stops |
| **Mahjong Titans** | Six layouts of 144 tiles, and every deal can be solved |
| **Purble Place** | All three houses: Purble Pairs, Comfy Cakes and Purble Shop |
| **Solitaire, FreeCell, Spider Solitaire** | Dragging, double-click, undo, and *Change Appearance* for the deck and the table. FreeCell deals the same numbered games as in 1995, so an old favourite number still gives the same cards |
| **Hearts** | Against Cousin, Grandma and Room 204 |
| **Minesweeper** | Three levels |
| **Internet Backgammon, Checkers, Spades** | They still look for players. Microsoft closed the servers on January 22, 2020, and they say so |

**DOOM** is the original shareware version 1.9, unchanged, on a DOS machine in the browser. It loads (about 4 MB) only when somebody opens it.

| My own | What is in it |
|---|---|
| **Palm City** | A small open city from above, in the mood of 1986: traffic, people, police with five stars, timed jobs, a paint shop, a radio, ten hidden cassettes, and the old cheat codes |
| **Space Falcon Pinball** | Flippers, bumpers, a multiplier, a wormhole and ranks |
| **Brick Breaker** | Five levels and things that fall from the bricks |
| **Slope Falcon** | Skiing. Something lives below 1000 metres |
| **Flappy Falcon, the cube** | Ten pipes are harder than they look |

*Game Statistics* keeps the best scores, in your browser only.

![Chess Titans in 3D, DOOM, Mahjong Titans and Solitaire](docs/games.jpg)

---

## The original games

<img src="docs/originals.webp" alt="The Original Games window: all eight games found, each marked Original" width="400" align="right">

If you own the games that came with Windows 7, the real programs run here too, in the same windows: Solitaire, Spider Solitaire, FreeCell, Hearts, Minesweeper, Mahjong Titans, Chess Titans and Purble Place.

1. Open *Start > Games > Original Games*.
2. Choose the folder. On a 64-bit Windows 7 it is `C:\Program Files\Microsoft Games`.
3. Start a game as usual. Untick *Play the originals* to go back to mine.

They keep their own menus, sounds, statistics and saved games. The files stay in your browser and are never uploaded, and this repository has none of them.

It needs a recent Chrome or Edge on a computer with 8 GB of memory. One game takes about 2.5 GB while it is open, so only one runs at a time. The first start downloads the part that runs them.

<br clear="right">

---

## How it works

```mermaid
flowchart TB
    subgraph Shell["The shell"]
        D["Desktop and icons"]
        T["Taskbar and tray"]
        S["Start menu"]
    end
    D & T & S --> L["launch.js<br/>opens a program, file or link"]
    L --> W[("useWindowStore<br/>place, size, order, state")]
    W --> F["Window.jsx<br/>drag, resize, Snap, Shake"]
    W --> T
    F --> R["AppRouter<br/>loads a program when it is first opened"]
    R --> A["Programs"]
    P["portfolioData.js<br/>bio, skills, projects"] --> A
    P --> S
    P --> M["Phone page"]
    A & F --> X["sounds.js, tunes.js<br/>Web Audio"]
```

- **Window manager.** A Zustand store ([`useWindowStore`](src/store/useWindowStore.js)) holds every window's place, size, order and state. [`Window.jsx`](src/components/window/Window.jsx) drags with pointer capture, so a window never drops when the mouse moves fast.
- **Own Aero stylesheet.** The glass, buttons, menus and controls are plain CSS in [`win7.css`](src/styles/win7.css). Whoever asks their system for less motion gets less motion.
- **No sound files.** Every sound of the desktop and all six tunes are made in the browser with the Web Audio API ([`sounds.js`](src/lib/sounds.js), [`tunes.js`](src/lib/tunes.js)). System sounds, the player and the games each have a channel with its own fader and meter, and the mixer reads the real signal.
- **Your own Windows sounds.** Microsoft's recordings are not in this repository. A visitor with a Windows PC can choose the files from `C:\Windows\Media` in *Control Panel > Change system sounds*; each file finds its event by name, or takes the one it is given. The files stay in that browser (IndexedDB) and are never uploaded ([`ownSounds.js`](src/lib/ownSounds.js)).
- **Games in two halves.** The rules live in plain modules in [`src/games`](src/games) that know nothing about the screen, so they can be tested without a browser. The ones that move run at a steady 60 steps a second on a canvas ([`stage.js`](src/lib/stage.js)) and pause when another window is in front.
- **Chess in 3D.** The board is drawn with three.js, and the pieces are turned on a lathe from a handful of points, so there are no model files ([`chessScene.js`](src/lib/chessScene.js)). The same 64 squares are real buttons underneath, for the keyboard and for screen readers.
- **DOOM in DOSBox.** [`Doom.jsx`](src/components/apps/Doom.jsx) starts DOSBox, compiled to WebAssembly by the js-dos project, in a worker. It passes keys and mouse in and takes pictures and sound out, and the sound goes through the same mixer as everything else.
- **Windows programs in a browser.** The original games run on [gex](https://github.com/HeyPuter/gex): a 64-bit processor in WebAssembly with Wine on top, drawing through WebGPU. [`play.js`](public/win7/play.js) starts one game, fits it into its window, puts the desktop's volume in front of its sound and keeps its scores. Before that, [`words.js`](src/lib/words.js) joins the program with its language file, which Wine would not find. The engine needs shared memory, so its page is isolated on its own ([`vercel.json`](vercel.json)); if it runs out of memory, only that window stops.
- **Programs load when opened**, so the desktop itself stays light.
- **One source of content.** Bio, skills, education and projects live in [`portfolioData.js`](src/data/portfolioData.js). About Me, Explorer, Messenger, the retro web pages and the phone page all read from it.
- **Phones get a page, not a tiny desktop.** On a small screen the same content appears as one simple Windows 7 style window.

---

## Run it locally

You need Node.js 20.19 or newer.

```bash
git clone https://github.com/SpicyFalcon619/spicyfalcon-os.git
cd spicyfalcon-os
npm install
npm run dev        # http://localhost:5173
npm run build      # static output in dist/
```

No keys are needed. The song list for Spicetify (titles, artists, covers and one Spotify link per song) is saved in `src/data/playlist.json`. Visitors signed in to Spotify hear full songs, everyone else hears 30-second previews.

---

## Tests

323 checks. 29 of them test the rules without a browser: the known opening counts for chess, known FreeCell deals, all six Mahjong layouts, whole days in the cake kitchen, hundreds of rounds of Hearts, a robot at the pinball table, a minute of rush hour in Palm City. The other 294 use the built desktop the way a visitor does, in a real Chrome: starting up, moving and snapping windows, rearranging the taskbar, following every kind of link, listening to the level meters, working without a mouse, searching, deleting and restoring files, playing the games (DOOM too), handing over a folder of originals, finding hidden things, and opening the page on a phone.

```bash
npm run build
npm test                  # everything, a few minutes
npm test -- start,games   # only these parts
SLOW=4 npm test           # on a computer four times slower
```

GitHub runs them on every push.

---

## Project structure

```text
src/
  components/
    apps/        one file per program
    desktop/     icons, taskbar, tray, Start menu, gadgets, window switchers, On-Screen Keyboard
    window/      the window frame
    shared/      boot, logon and shutdown screens, screen saver, blue screen, effects
  games/         the rules: cards, chess, Mahjong, Purble Place, pinball, the city
  lib/           launching, keyboard, sounds, tunes, screen savers, scores, power, hidden things
  store/         windows, desktop, settings and finds (Zustand)
  data/          programs, files, portfolio content, playlist
  styles/        Aero, keyboard and sound, programs, effects
public/          icons, wallpapers, playing cards, album covers, resume.pdf
  doom/          the shareware files and the DOS machine, with their own licences
  win7/          the page that runs a visitor's own Windows 7 games, and its engine with its own licences
tools/           how the engine was made smaller
tests/           the rules, and the desktop used by a robot
```

[TUTORIAL.md](TUTORIAL.md) tells how the first version was built, phase by phase.

---

## Privacy

Where you left your icons and settings, what you wrote in the guestbook and any sound files or games you chose are remembered in your own browser only. There are no accounts and no form that sends anything anywhere.

---

## Credits

Made by **Ahmad Maruf Hossain** ([@SpicyFalcon619](https://github.com/SpicyFalcon619)), CSE undergraduate at United International University, Dhaka.

The Windows 7 look is a tribute; this project is not connected to Microsoft. The icons are the real ones and stay the property of their owners: Microsoft for Windows, Adobe for the PDF file, Spotify for its logo. *Grand Theft Auto: Vice City* and its icon belong to Rockstar Games and Take-Two; the setup on the desktop is a joke and installs nothing. *Palm City* is my own small game with its own city, code, pictures and music. Only the cheat codes are borrowed.

*DOOM* is © 1993-1995 id Software; the shareware version is included unchanged, as its installer asks. It runs in DOSBox through [js-dos](https://github.com/caiiiycuk/js-dos) (GPL-2.0, see [`public/doom`](public/doom)). The original games run on [gex](https://github.com/HeyPuter/gex) by Puter Technologies (AGPL-3.0) and [Wine](https://www.winehq.org) (LGPL-2.1 or later); [`public/win7/engine`](public/win7/engine) lists what was changed. The games themselves belong to Microsoft and are not included. The kings, queens and jacks are Byron Knoll's [public domain cards](https://github.com/hayeah/playing-cards-assets). The 3D board uses [three.js](https://threejs.org) (MIT).

Music in the player belongs to its artists.
