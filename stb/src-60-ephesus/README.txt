Ep 60 The riot at Ephesus: Demetrius the silversmith, "Great is Diana of the Ephesians" for two hours, "the more part knew not wherefore they were come together" (Acts 19:23-41). Made by the STB 5 PM autopilot on 2026-12-19.
Restore = Simon/Escape file list: engine/core.ts, three/{shade,cardshade,ink,lensblur,grade,paint2,locations15,locations17}.ts, locations12-rebekah.ts saved as src/three/locations12.ts,
toon2-ephesus.ts saved as src/three/toon2.ts (= toon2-simon, unchanged), Ephesus.tsx, Root.tsx, index.ts and the tools. words.json + voice.wav go in public/episodes/60-ephesus/
(regenerate: python3 tools/voice.py episodes/60-ephesus --speed 1.2 --gap 0.13; then set line 8 "But" end 26.82 / "here's" start 26.82).
Ephesus.tsx = Simon.tsx engine (src-54-simon) with a new cast + storyboard. Ephesus street = locations17 gate plaza with NEW Demetrius stall (table, awning, 9 silver temple-model shrines, no statue).
NEW theatre at TH (-300,0): 16 extruded stone tiers (annular sectors), aisle strips, top colonnade, orchestra, stage (STAGE_Y 1.3) + skene with doors/columns/banners, hills + palms.
NEW crowd extras: ~350 static billboards on the tiers, textures drawn once per costume (XCOST) x variant (XVAR: fists/armsUp/cheer = shouting, shrug, stand), state mob {mode shout|confused|calm, n = fraction present};
hidden within 3.2 m of the camera or 0.7 m of a cast card. NEW Clock overlay (st.clock 0..1 = 0..2 hours).
Voices: narrator am_michael 1.2 gap 0.13, crowd bm_george 1.05, demetrius am_fenrir 1.05. 34 shots.
Render --concurrency=1, ~11 min per 200-frame chunk.
Gotchas: '1:silver' prefix-matches "silversmith" (used 1:silver#2); the stage/skene occupy z 3.3..7.7 in the theatre, so cameras behind the clerk must sit on the -z side (d negative in close());
the drag shot had to aim the look point at the walkers (9:16 is narrow); the listener in front of Paul hid him until moved to x 56.8.
