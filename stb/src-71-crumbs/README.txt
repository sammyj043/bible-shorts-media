Episode 71: The Syrophenician / Canaanite woman, "the dogs eat of the crumbs" (Mark 7:24-30, Matt 15:21-28). STB 5 PM autopilot, scheduled 2026-12-25 17:00 PT.
Hook "A mother begged Jesus for help. He didn't say a word." (Matt 15:23 "he answered her not a word"). Weird part (~43%): when Jesus finally answers it sounds like a no:
"It is not meet to take the children's bread, and to cast it to dogs" (Matt 15:26); she answers with his own words, "Truth, Lord: yet the dogs eat of the crumbs" (15:27).
Ending: "A mother begged Jesus for help. She only asked for crumbs. And he gave her everything." (daughter found laid upon the bed, Mark 7:30; "great is thy faith", Matt 15:28).
Voices: narrator am_michael speed 1.2 gap 0.13, woman af_heart 1.1, jesus am_liam 0.98, disciple bm_george 1.08; pron Sidon/crieth. 53.5 s, 37 shots.
Whisper squashed line 2 ("But a Canaanite mother found him. Her little girl was...") into ~0.6 s; words.json here has it fixed from the RMS envelope.
Restore: stb/src-lib (core, shade, cardshade, ink, lensblur, grade, paint2, locations9 + package.json, tsconfig, remotion.config, index.ts, tools)
+ toon2-crumbs.ts (= toon2-martha, unchanged) saved as src/three/toon2.ts + Crumbs.tsx + Root.tsx; words.json in public/episodes/71-crumbs/.
Crumbs.tsx = Martha engine. locations9 street = a town near Tyre (meeting spot in front of the main house: woman kneels at WK (0.35,3.05) on Jesus' LEFT, Jesus at (1.45,2.9),
3 disciples behind); locations9 room at x +150 with Martha's buildDinner = the table with bread (2 child cards scale 0.68 sitting behind it); NEW second locations9 room at x -150
= the mother's house with NEW buildBed() under the window (girl with the `lie` flag, scale 0.66; night look when sick, day when healed);
NEW DogCard (inked 2D puppies drawn on canvas, sit/beg, wagging tail) driven by st.dogs; NEW falling crumbs (st.crumbs); MapCard relabelled GALILEE -> TYRE / SIDON, FOREIGN LAND.
Gotchas: first-pass DOGCAM at 2.5 m cut the puppies at the frame edges (now 3.4->3.0 m, dogs at TB.x -0.22 / +0.32); the "Truth, Lord" close with a standing plead pose put her
hood under the pop title (kneel pose instead); bed shots need the look point at BED.x - 0.1 or the girl's head is cut at the left; final two-shot needs the camera >= 4 m back.
Render at --concurrency=1 (~10.5 min per 200-frame chunk).
