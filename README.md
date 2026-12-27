# SpicyFalcon OS

**A portfolio you boot into.** It is a Windows 7 PC from about 2010, rebuilt in the browser: glass windows, the glowing Start orb, the startup sound, gadgets, a messenger, a toolbar problem. My projects and my resume are files and programs on it.

**[spicyfalcon-os.vercel.app](https://spicyfalcon-os.vercel.app)** · [Resume (PDF)](https://spicyfalcon-os.vercel.app/resume.pdf) · [Classic portfolio](https://spicyfalcon619.github.io)

![The desktop with the Start menu open, an Explorer window and Windows Media Player playing](docs/screenshot.png)

## The desktop

| Part | What works |
|---|---|
| **Windows** | Drag, resize from every edge, minimise, maximise, Snap to the sides and the top, Shake to clear the rest, Peek, Flip 3D with Ctrl and the backtick key |
| **Taskbar** | Pinned programs, live window previews, jump lists, volume, network, battery, clock with calendar, notifications |
| **Start menu** | Search across programs, files and settings, All Programs, Run, shut down, restart, sleep, lock and log off |
| **Desktop** | Icons you can move, rename and delete, right-click menus, a Recycle Bin, sticky notes, gadgets |
| **Personalisation** | Themes, wallpapers, glass colours, sound schemes, a screen saver |

Everything is remembered between visits, in your own browser only.

## The programs

| Kind | Programs |
|---|---|
| **About me** | About Me, Resume.pdf, My Projects, Task Manager with a GitHub tab |
| **Everyday** | Explorer, Internet Explorer, Notepad, Paint, Calculator, Photo Viewer, Command Prompt, Control Panel, Messenger |
| **Music** | Windows Media Player with four tunes written for this desktop, and Spicetify, which plays a Spotify playlist through Spotify's own embed |
| **Games** | Minesweeper, Solitaire, a 3D cube you can turn, Flappy Falcon |

Internet Explorer opens a small web of its own, as it looked around 2010. Messenger answers questions about my projects; the replies are written in advance, and it says so.

| | |
|---|---|
| ![Internet Explorer on SpicyNet, with Messenger in front](docs/web.jpg) | ![Solitaire, Minesweeper and the cube](docs/games.jpg) |

There are also **25 hidden things**. Start > Games > Hidden Things keeps count and gives hints. Old habits help.

## How it works

- **Window manager.** A Zustand store ([`useWindowStore`](src/store/useWindowStore.js)) holds every window's place, size, order and state. [`Window.jsx`](src/components/window/Window.jsx) does dragging with pointer capture, so a window never drops when the mouse moves fast.
- **Own Aero stylesheet.** The glass, buttons, menus and controls are plain CSS in [`win7.css`](src/styles/win7.css). There is no UI kit underneath.
- **No sound files.** Every sound and all four tunes are made in the browser with the Web Audio API ([`sounds.js`](src/lib/sounds.js), [`tunes.js`](src/lib/tunes.js)).
- **Programs load when opened.** [`AppRouter`](src/components/apps/AppRouter.jsx) loads each program the first time it is needed, so the desktop itself stays light.
- **One source of content.** Bio, skills, education and projects live in [`portfolioData.js`](src/data/portfolioData.js). About Me, Explorer, Messenger, the retro web pages and the phone page all read from it.
- **Phones get a page, not a tiny desktop.** On a small screen the same content appears as one simple Windows 7 style window.

Built with React 19, Vite and Zustand. Hosted on Vercel.

![Flip 3D with four open windows](docs/flip3d.jpg)

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static output in dist/
```

No keys are needed. The song list for Spicetify (titles, artists, covers and one Spotify link per song) is saved in `src/data/playlist.json`. Visitors signed in to Spotify hear full songs, everyone else hears 30-second previews.

## Project structure

```text
src/
  components/
    apps/        one file per program
    desktop/     icons, taskbar, tray, Start menu, gadgets, Flip 3D, phone page
    window/      the window frame
    shared/      boot, logon and shutdown screens, screen saver, blue screen, effects
  lib/           launching, sounds, tunes, power, hidden things
  store/         windows, desktop, settings and finds (Zustand)
  data/          programs, files, portfolio content, playlist
  styles/        Aero, programs, effects
public/          icons, wallpapers, album covers, resume.pdf
```

[TUTORIAL.md](TUTORIAL.md) tells how the first version was built, phase by phase.

## Credits

The Windows 7 look is a tribute; Windows, its logo and its icons belong to Microsoft, and this project is not connected to Microsoft. The icons are the real ones and stay the property of their owners: Microsoft for Windows, Adobe for the PDF file, Spotify for its logo. Grand Theft Auto: Vice City and its icon belong to Rockstar Games and Take-Two; the setup on the desktop is a joke and installs nothing. Music in the player belongs to its artists.
