Episode 59: the blind man at Bethsaida healed in two touches, "I see men as trees, walking" (Mark 8:22-26, with 8:18). Made by the STB 5 PM autopilot on 2026-12-18.
Restore = Simon/Escape file list: engine/core.ts, three/{shade,cardshade,ink,lensblur,grade,paint2,locations15,locations17}.ts, locations12-rebekah.ts saved as src/three/locations12.ts,
toon2-bethsaida.ts saved as src/three/toon2.ts (= toon2-simon, unchanged), Bethsaida.tsx, Root.tsx, index.ts and the tools. words.json + voice.wav go in public/episodes/59-bethsaida/
(regenerate: python3 tools/voice.py episodes/59-bethsaida --speed 1.2 --gap 0.13; timings were clean).
Bethsaida.tsx = Simon.tsx engine: Bethsaida = locations17 gate plaza (crowd ring at the gate), "out of town" = the cleared ground at (46, 2.6) with the wall behind;
NEW blind POV: `pov` = CSS blur(15px) on the 3D canvas + vignette, `trees` = SVG overlay of blurry green trees that bob and stride across ("men as trees, walking");
POVCAM looks from the man's eyes back toward 4 walkers (walkers()), which come back sharp on "every man clearly". Sepia flashback for "Having eyes, see ye not?" (8:18). No figures spit; sparkles at the eyes.
Voices: narrator am_michael 1.2 gap 0.13, man am_fenrir 1.05, jesus am_liam 0.98; pron Bethsaida -> Beth-say-ida. 34 shots.
Render: concurrency 1, ~9.5 min per 200-frame chunk (1546 frames in 76 min), 0 glitch frames. Upload audio volume=2.9dB -> -14.3 LUFS, TP -1.5 (1.5dB gave -15.0).
Gotchas: shot_times.py skips sh(W('5')) line-start anchors; POV walkers must sit within ~1 m of the look line (9:16 is narrow); the crowd shot needs the camera ~5.8 m back aimed at the walker.
