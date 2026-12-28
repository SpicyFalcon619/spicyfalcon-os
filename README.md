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
4. Open **Internet Explorer**. It never left 2010.
5. Say hello in **Messenger**.
6. Type a cheat code from a game you know, right on the desktop.
7. Click the speaker next to the clock and move the slider. Watch the green bar.
8. Press <kbd>F1</kbd> and put the mouse away.

There are **27 hidden things**. *Start > Games > Hidden Things* keeps count and gives hints. Old habits help.

---

## The desktop

| Part | What works |
|---|---|
| **Windows** | Drag, resize from every edge, minimise, maximise, Snap to the sides and the top, Shake to clear the rest, Peek, Flip 3D |
| **Taskbar** | Pinned programs, live window previews, jump lists, green progress on the buttons, network, battery, clock with calendar, notifications |
| **Start menu** | Search across programs, files and settings, All Programs, Run, shut down, restart, sleep, lock and log off |
| **Sound** | A volume slider and a Volume Mixer with live level meters: green is what you hear, grey is how loud a program would be with its slider at the top |
| **Desktop** | Icons you can move, copy, rename and delete, right-click menus, a Recycle Bin, sticky notes, gadgets |
| **Personalisation** | Themes, wallpapers, glass colours, sound schemes, a screen saver |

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
| **Everyday** | Explorer, Internet Explorer, Notepad, Paint, Calculator, Photo Viewer, Command Prompt, Control Panel, Device Manager, Messenger |
| **Music** | Windows Media Player with four tunes written for this desktop, and Spicetify, which plays a Spotify playlist through Spotify's own embed |
| **Games** | Minesweeper, Solitaire, a 3D cube you can turn, Flappy Falcon |

Messenger answers questions about my projects. The replies are written in advance, and it says so.

| A small web of its own, as it looked around 2010 | Solitaire, Minesweeper and the cube |
|---|---|
| ![Internet Explorer on SpicyNet, with Messenger in front](docs/web.jpg) | ![Solitaire, Minesweeper and the cube](docs/games.jpg) |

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
- **No sound files.** Every sound and all four tunes are made in the browser with the Web Audio API ([`sounds.js`](src/lib/sounds.js), [`tunes.js`](src/lib/tunes.js)). System sounds, the player and the games each have a channel with its own fader and meter, and the mixer reads the real signal.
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

179 checks use the built desktop the way a visitor does, in a real Chrome: starting up, moving and snapping windows, listening to the level meters, working without a mouse, searching, deleting and restoring files, playing the games, finding hidden things, and opening the page on a phone.

```bash
npm run build
npm test                  # everything, about half a minute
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
  lib/           launching, keyboard, sounds, tunes, copying, power, hidden things
  store/         windows, desktop, settings and finds (Zustand)
  data/          programs, files, portfolio content, playlist
  styles/        Aero, keyboard and sound, programs, effects
public/          icons, wallpapers, album covers, resume.pdf
tests/           the desktop, used by a robot
```

[TUTORIAL.md](TUTORIAL.md) tells how the first version was built, phase by phase.

---

## Privacy

Where you left your windows, icons and settings is remembered in your own browser only. There are no accounts and no form that sends anything anywhere.

---

## Credits

Made by **Ahmad Maruf Hossain** ([@SpicyFalcon619](https://github.com/SpicyFalcon619)), CSE undergraduate at United International University, Dhaka.

The Windows 7 look is a tribute; this project is not connected to Microsoft. The icons are the real ones and stay the property of their owners: Microsoft for Windows, Adobe for the PDF file, Spotify for its logo. *Grand Theft Auto: Vice City* and its icon belong to Rockstar Games and Take-Two; the setup on the desktop is a joke and installs nothing. Music in the player belongs to its artists.
