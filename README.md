# Reel Render Bundle — «اللافتة» (StorePOS Million Reel)

Self-contained bundle to render the StorePOS million reel **«اللافتة»** on
GitHub Actions. The local VM intermittently refuses `write()` from runtime
processes (EPERM), which kills the HyperFrames render locally; GitHub's
runners have no such filter. Everything visual is final and locked — this
bundle changes nothing about the composition, its timing, or its text.

Target repo: **`louay0khaled/reel-render`** (private).

## Upload layout — push the bundle contents to the repo root, exactly as-is

```
<repo root>/
├── .github/
│   └── workflows/
│       └── render.yml          ← the render workflow
├── reelmillion/
│   ├── index.html              ← the composition (HyperFrames, 19.9s, 60fps)
│   └── million-master.wav      ← locked audio master (19.90s, gate-verified)
└── assets/                     ← referenced by the composition as ../assets/*
    ├── tex-agedbrass.jpg       ← aged-brass plaque texture (procedural)
    ├── tex-darkwood.jpg
    ├── tex-grain.png
    ├── tex-paper.jpg
    ├── storepos-icon.png
    ├── pos-shot.jpg
    └── fonts/
        ├── thmanyahserifdisplay-Light.otf
        ├── thmanyahserifdisplay-Regular.otf
        ├── thmanyahserifdisplay-Medium.otf
        └── thmanyahserifdisplay-Black.otf
```

Do **not** flatten or rename anything: `reelmillion/index.html` references
`../assets/...`, so `assets/` must stay a sibling of `reelmillion/` at the
repo root. (`assets/tex-brass.jpg` exists in the source library but is NOT
referenced by this composition and is intentionally not bundled.)

Upload the whole bundle in as few commits as practical — a push to `main`
triggers the workflow automatically, and it can also be run manually from
**Actions → Render Million Reel (اللافتة) → Run workflow**.

## What the workflow does

1. Installs `ffmpeg` (apt) + the system libraries `chrome-headless-shell` needs.
2. Sets up Node 20 and installs `hyperframes@0.9.26` (npm) at the repo root —
   the repo root is the npm project root, so the composition sits **inside**
   the project directory (the CLI refuses outside compositions).
3. Installs `chrome-headless-shell` via HyperFrames' own `@puppeteer/browsers`
   toolchain and exports `HYPERFRAMES_BROWSER_PATH` to that binary.
4. Renders from the repo root:
   `hyperframes render -c ./reelmillion/index.html -o ./reelmillion/visual.mp4 -f 60 -w 3`
   (the composition root also carries `data-fps="60"` and `data-duration="19.9"`).
5. Muxes: `visual.mp4` (video copied untouched) + `million-master.wav`
   (AAC 192k) → **`reel-million-sign-final.mp4`** (no `-shortest`).
6. Extracts the cover frame at 0.8s → **`reel-million-sign-cover.jpg`**.
7. Runs the gates below into the job summary; fails the job if the
   resolution or frame rate is wrong.
8. Uploads **one artifact**.

## Expected result

- **Artifact name: `million-reel-final`**, containing exactly:
  - `reel-million-sign-final.mp4`
  - `reel-million-sign-cover.jpg`

## Gate values to expect (job summary)

| Gate | Expected |
|---|---|
| Resolution | **1080×1920** |
| Frame rate | **60/1** (avg_frame_rate), h264 |
| Duration | **≈ 19.90s** (audio master length) |
| Loudness | integrated **≈ −16 LUFS**, true peak ≈ −1.5 dBTP (the master was mastered to −16/−1.5; AAC re-encode may move it by ~0.1) |
| Freeze detect (n=0.003, d=0.5s) | report only — a few near-static holds exist **by design** in the source composition; long freezes across the animated scenes would be a defect |
| Speech (from the locked master) | starts 0.00s, last word ends 19.62s, dead tail 0.28s |

## Notes

- `node_modules/`, `.hf-tmp/`, `.puppeteer-cache/`, `reelmillion/visual.mp4`
  and the two output files are generated inside the runner — none of them
  belong in the repo.
- Nothing in this bundle is published anywhere by the workflow; the artifact
  is downloaded and reviewed by the owner first.
- Local source of truth (unchanged): `~/workspace/video-edit/hyperframes-reels/reelmillion/`
  and the production report `~/workspace/your_files/reels-hf/MILLION-REEL-REPORT-2026-11-11.md`.
