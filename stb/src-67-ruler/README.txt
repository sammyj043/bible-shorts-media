Episode 67: The rich young ruler (Mark 10:17-27, Matt 19:20, Luke 18:18). Made by the STB 5 PM autopilot on 2026-12-23.
Restore = Simon's file list: src-lib/{core,shade,cardshade,ink,lensblur,grade,paint2,locations15}.ts + src-lib/locations17.ts + src-lib/locations12-rebekah.ts saved as
src/three/locations12.ts (the src-lib/locations12.ts lacks the exports and the well flattening), toon2-ruler.ts saved as src/three/toon2.ts (= toon2-simon, unchanged), Ruler.tsx, Root.tsx, index.ts, tools.
words.json goes in public/episodes/67-ruler/ (regenerate voice: python3 tools/voice.py episodes/67-ruler --speed 1.2 --gap 0.13; timings were clean except line 7 "and" 28.16).
Ruler.tsx = Simon.tsx engine: everything on the locations17 gate plaza (the road): Jesus at (56.4,-5.8), 3 disciples behind, the ruler kneeling at (55.2,-5.2) on his left,
NEW camel formation 'rich' (4 loaded camels in single file at x 50.2..44, k>0 = turned and leaving down the road), poor man sitting by the gate,
NEW ListCard = commandments checklist that ticks itself on "All these have I kept", NEW NeedleCard (camel squeezing into a needle's eye, SVG).
Voices: narrator am_michael 1.2 gap 0.13, ruler am_puck 1.08, jesus am_liam 1.0. 49.5 s, 35 shots.
Render: concurrency 1, ~14 min / 200-frame chunk (1485 frames in 99 min), 0 glitch frames. Upload audio volume=2.6dB -> -14.4 LUFS, TP -1.5.
Gotchas: in 9:16 at fov 46 the visible half-width is ~0.21 x distance, so first-pass wides of the ruler at the caravan (x 51-52) and Jesus (56.4) showed nobody;
the hook needs the ruler starting at x 54 with the camera ~7 m back looking at x 55.1; the final crane needs the camera ending ~15 m back.
