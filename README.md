# Awana Lego Movie Countdown

A cinematic 30-minute countdown timer with physics-powered building bricks that deconstruct every second, escalating through three dramatic phases before a retro CRT television transition reveals your movie.

---

## Quick Start (3 Steps)

### Step 1: Install Node.js (one-time)

If you don't have Node.js installed, download it from **[nodejs.org](https://nodejs.org)**.

Click the big green **LTS** button, download the installer, and run it. Accept all defaults.

To check if you already have it, open a terminal and type `node --version`. If you see a version number, you're good.

### Step 2: Add Your Movie

Download the movie file from **[Google Drive](https://drive.google.com/file/d/1rVn24L4qok_v2KBIp74TaSkbkIQ_sNxn/view?usp=drive_link)**.

Once downloaded, place the file in the **`public/`** folder and name it **`movie.mp4`**.

```
Awana-Lego-Movie/
  public/
    movie.mp4    <-- put your file here
```

### Step 3: Launch

**Windows:** Double-click **`START-WINDOWS.bat`**

**Mac:** Double-click **`START-MAC.command`**

**Linux:** Double-click **`START-LINUX.sh`** (or run `./START-LINUX.sh` in a terminal)

Your browser will open automatically. Click the **"Start Event"** button to begin the countdown.

> The first launch may take a moment while dependencies are installed. Subsequent launches will be instant.

---

## What Happens

### Phase 1 — The Slow Burn (30:00 to 10:00)
Bright blue background. The countdown digits are made of colorful 3D plastic bricks. Each second, the changing digits gently fall apart — bricks detach and tumble downward.

### Phase 2 — Getting Bouncy (10:00 to 1:00)
The background slowly dims to black. Bricks start bouncing off each other playfully when they fall. A satisfying plastic "click" sounds on each minute change.

### Phase 3 — Total Chaos (1:00 to 0:00)
Pitch black background. The bricks glow vibrantly from within. When digits change, bricks violently explode outward, bouncing off the edges of the screen. A mechanical "snap" sounds every second.

### The Finale (0:00)
1. The glowing 3D bricks flatten into 2D pixel squares
2. The squares smear horizontally into a single bright CRT scanline (with a vintage TV whine)
3. The line expands vertically like an old television turning on (with a mechanical clack)
4. Your movie begins playing fullscreen with sound

---

## Troubleshooting

### "Node.js is not installed" error
Download and install Node.js from [nodejs.org](https://nodejs.org). Restart your terminal/computer after installing.

### The video doesn't play at the end
- Make sure your video file is named exactly **`movie.mp4`** and is placed in the **`public/`** folder
- The video must be in a format your browser supports (MP4 with H.264 is universally supported)

### Browser blocks fullscreen
Some browsers require a user gesture for fullscreen. Click the "Start Event" button — this serves as the gesture. If your browser still blocks it, the countdown will work normally in a regular window.

### The countdown is too slow for testing
Add `?debug=1&speed=60` to the URL to run the full 30-minute countdown in about 30 seconds:
```
http://localhost:5173/?debug=1&speed=60
```

### Mac: "START-MAC.command" won't open
Right-click the file, select "Open", then click "Open" in the dialog. You may need to go to System Preferences > Security & Privacy and click "Open Anyway".

---

## Manual Setup (Alternative)

If the launch scripts don't work for your setup, you can run these commands in a terminal:

```bash
cd Awana-Lego-Movie
npm install
npm run dev
```

Then open the URL shown in the terminal (usually `http://localhost:5173`).

---

## Architecture

| Module | Purpose |
|--------|---------|
| `src/app.js` | Main orchestrator — render loop, phase wiring |
| `src/phases/` | State machine, per-phase physics/visual config |
| `src/physics/` | Matter.js engine, brick formation, garbage collection |
| `src/rendering/` | 3D plastic brick drawing on Canvas 2D |
| `src/audio/` | Web Audio API sound synthesis |
| `src/transition/` | CRT television finale animation |
| `src/digits.js` | 5x7 pixel font for countdown digits |
