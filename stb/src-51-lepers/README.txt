Episode 51: The four lepers at the gate of Samaria (2 Kings 6:24-25, 7:3-16). Made by the STB 10 AM autopilot on 2026-12-13.
Restore = Nain/Nehemiah file list: engine/core.ts, three/{shade,cardshade,ink,lensblur,grade,paint2,locations15,locations17}.ts,
locations12-rebekah.ts saved as src/three/locations12.ts, toon2-lepers.ts saved as src/three/toon2.ts (= toon2-wall.ts from branch
stb-am-2026-12-11 stb/src-50-wall, unchanged), Lepers.tsx, Root.tsx, index.ts and the tools. Put words.json + voice in public/episodes/51-lepers/.
Lepers.tsx = Nehemiah.tsx engine (wall at st.wall 1 = Samaria's intact wall) + NEW loc 'camp' on the Mamre tents: 12 striped cone tents,
2 campfires with flame sprites, abandoned shields/spears/sacks, a tether line with 2D inked horse + donkey cards (billboards), sepia flashback (st.sepia).
Leper costumes use `spots`. Voices: narrator am_michael 1.2 gap 0.13, leper am_fenrir 1.08, leper2 bm_george 1.05. Whisper squashed line 3 (fixed from RMS).
KEY FINDING: render with --concurrency=1. Chunks rendered at concurrency 2 had 43-60% tiled swangle glitch frames; at concurrency 1, 0 glitches, same speed (~8 s/frame on 2 CPUs; the GPU process is single-threaded).
Gotchas: lumpy desert rocks at (12.5, 1.5) and (5.6, 2.8) blocked the horse line until hidden; glitch.py false-flags flat sand/sky shots.
