Episode 54: Simon the sorcerer tries to buy the power of the Holy Ghost (Acts 8:9-24). Made by the STB 5 PM autopilot on 2026-12-15.
Restore = Escape/Lepers/Nain file list: engine/core.ts, three/{shade,cardshade,ink,lensblur,grade,paint2,locations15,locations17}.ts, locations12-rebekah.ts saved as
src/three/locations12.ts, toon2-simon.ts saved as src/three/toon2.ts (= toon2-escape, unchanged; uses the existing `purse` item), Simon.tsx, Root.tsx, index.ts and the tools.
words.json goes in public/episodes/54-simon/ with voice.wav (regenerate: python3 tools/voice.py episodes/54-simon --speed 1.2 --gap 0.13; then re-apply the line 6 fix: He 27.82, was 27.94, baptized 28.04, And 28.94, he 29.08, still 29.24, thought 29.40).
Simon.tsx = Escape.tsx engine (src-52-escape) with a new cast + storyboard: Samaria = locations17 gate plaza (Simon's show at (54.2,-6.4), ring of 6 extras, sparkle magic),
the believers' house = the Shushan hall at PAL (-150,0) with kneelers, Peter + John in 'bless', holy shaft + Rays; NEW DictCard overlay ("simony (noun)" typed in).
stateAt now picks the latest-starting shot (so shot order in the file no longer matters).
Voices: narrator am_michael 1.2 gap 0.13, crowd bm_george 1.05, simon am_fenrir 1.05, peter bm_lewis 1.02.
Render: concurrency 1, ~2.8 s/frame (1438 frames in 69 min), 0 glitch frames. Upload audio volume=2.9dB -> -14.4 LUFS, TP -1.5.
Gotchas: '4:And' prefix-matched "and" in "believed and were" (used 4:And#2); 'kneel' crowds read small in wides, put the camera ~7 m back and look low (y+0.8);
in the hall the give/purse two-shot needs the camera ~4.7 m back looking at PAL.x or Simon (left) and Peter (right) get cut.
