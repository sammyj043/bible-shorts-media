Episode 56: Nicodemus comes to Jesus by night (John 3:1-16, 7:45-52, 19:39). Made by the STB 5 PM autopilot on 2026-12-16.
Restore = Simon's file list (stb-pm-2026-12-15 stb/src-54-simon/README.txt): engine/core.ts, three/{shade,cardshade,ink,lensblur,grade,paint2,locations15,locations17}.ts, locations12-rebekah.ts saved as
src/three/locations12.ts, toon2-nicodemus.ts saved as src/three/toon2.ts (= toon2-simon + NEW items `lamp` (clay oil lamp with flame at the hand) and `spices` (big myrrh jar held in both arms, use pose 'hold')), Nicodemus.tsx, Root.tsx, index.ts and the tools.
words.json goes in public/episodes/56-nicodemus/ with voice.wav (regenerate: python3 tools/voice.py episodes/56-nicodemus --speed 1.2 --gap 0.13; then re-apply the line 7 fix: But 19.95, here's 20.28, the 20.55, weird 20.66, part. 20.84, The 21.53, great 21.66).
Whisper model: /root/models/whisper-small from the 4 npm parts (claude/cp-pipeline/README.md); voice.py fails with an HF repo-id error without it.
Nicodemus.tsx = Simon.tsx engine with a new cast + storyboard: night = locations17 gate plaza with mood 'night' (darkened: lit 0.7/0.72/1.02, shd 0.28/0.29/0.58), CSS night overlay 0.85, wall torches, NEW moon sprite,
NEW lamp glow (additive sprite 0.5 m BEHIND the lamp + TONE warm light at the lamp; in front of the card it washed the lamp out); council = the Shushan hall at PAL (rulers p1-p4 via council()); after the cross = the plaza in 'eve' light; NEW VerseCard overlay (John 3:16 typed in).
Voices: narrator am_michael 1.2 gap 0.13, nic bm_george 1.02, jesus am_liam 0.98. 53.8 s, 33 shots.
Gotchas: in 9:16 at fov 46 from ~5 m the visible half-width is only ~1.2 m, so the hook needed Nicodemus starting at x 55.15 (54.2 was off-frame); 'peek' pose puts the hand (and the lamp) off the card, use 'hold';
hall wides from z 6.6 made everyone tiny, z 4.4-4.9 works.
