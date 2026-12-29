Episode 53: The Shunammite's son (2 Kings 4:8-37). Made by the STB 10 AM autopilot on 2026-12-14.
Restore = Thomas/Tabitha file list: engine/core.ts, three/{shade,cardshade,ink,lensblur,grade,paint2,locations8}.ts, toon2-shunem.ts saved as
src/three/toon2.ts (= toon2-thomas.ts from branch stb-pm-2026-12-13 stb/src-48-thomas, unchanged), Shunem.tsx, Root.tsx, index.ts and the tools.
Put words.json + voice in public/episodes/53-shunem/ (voice: python3 tools/voice.py episodes/53-shunem --speed 1.2 --gap 0.13; whisper squashed
line 7 and the start of line 15, fixed from the RMS envelope; the saved words.json has the fix).
Shunem.tsx = Thomas engine (locations8 tall house by DAY = the house at Shunem with the outside stairs; upper room = the little chamber, window shows the
dawn sky) + NEW prophet's bed under the window (BED x -2.35 z -2.75, boy lies with the `lie` flag at x -1.55 y 0.66 scale 0.66), stool, a low stool in the
street for the lap scene, NEW loc 'field' (instanced wheat behind the road only, reaped patch with sheaves, road along z 3.2, Mount Carmel ground at x 62
with rocks/trees and a big green mountain) and a 2D inked donkey card (from Lepers, cardShade so it isn't black) the woman rides in the 'sit' pose at y 0.62.
Sun + shadow camera now follow the look point. 41 shots. Voices: elisha bm_george 1.02, boy am_puck 1.1, husband bm_lewis 1.05, woman af_sarah 1.05.
Gotchas: the outside stairs are hidden behind the house from any camera at x > -4; shoot them from (-6.2, 2.4, 3.4). Wheat in front of the camera reads as
black spikes, so wheat only stands at z < 1.6. Render at --concurrency=1 (~2.4 s/frame).
