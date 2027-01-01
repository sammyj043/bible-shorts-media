Episode 75: Peter cuts off Malchus' ear in Gethsemane; Jesus heals it (Luke 22:47-53, John 18:1-12, Matt 26:47-56). Made by the STB 5 PM autopilot on 2026-12-27.
Restore = Nicodemus' file list (stb/src-56-nicodemus/README.txt) from stb/src-lib: engine/core.ts, three/{shade,cardshade,ink,lensblur,grade,paint2,locations15,locations17}.ts, locations12-rebekah.ts saved as src/three/locations12.ts,
toon2-ear.ts saved as src/three/toon2.ts (= toon2-nicodemus + poses raise / strike / ear / touch / kiss / bound / stop / kneelPray, items torch / torchL (back hand) / club / blade (sword along the forearm) / rope), Ear.tsx, Root.tsx, index.ts and the tools.
words.json goes in public/episodes/75-ear/ with voice.wav (regenerate: python3 tools/voice.py episodes/75-ear --speed 1.2 --gap 0.13; whisper timings were clean, 47.55 s).
Ear.tsx = Nicodemus engine: locations17 gate plaza at night = Gethsemane (city wall behind = Jerusalem); NEW 12 olive trees (split trunks + icosahedron foliage), praying rock, grass patches; torch glows that follow each torch hand (Card.draw now keeps drawChar's hand output);
NEW angel host = one drawn angel card shared by 48 billboards in the sky (st.angels 0..1); cast flag `flip` mirrors a card (arms point left); Swoosh SVG overlay (st.swoosh).
Voices: narrator am_michael 1.2 gap 0.13, peter bm_lewis 1.08, jesus am_liam 0.98; pron Malchus -> Malkus. 33 shots.
Gotchas: an outstretched arm puts any held item past the 600 px card canvas edge (clipped), so the swing = 'raise' (blade up) then 'strike' (blade down at the hip) + swoosh + shake;
a hand at the ear is hidden behind the head unless the hand is ~R off the head centre ('ear' = fa [110,182]); 'calm'/'determined' + talk reads as a big grin, so rebukes use talk * 0.45;
the lumpy praying rock (size 0.55) must sit ~1.8 m behind the kneeler; in 9:16 at fov 46 frame width ~0.47 x distance, so two-shots need the look point between the pair.
