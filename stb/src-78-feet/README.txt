Episode 78: Jesus washes the disciples' feet (John 13:1-17, with Matt 26:20 for "the twelve"). STB 5 PM autopilot, scheduled 2026-12-29 17:00 PT.
Hook "Jesus washed his friends' dirty feet. And Peter said no." Weird part (~42%): Judas is at the table and Jesus already knows he will betray him (13:2, 13:11); he washes his feet anyway.
Ending: "Jesus washed his friends' dirty feet. Peter said no. Then he asked Jesus to wash the rest of him too." (13:9).
Voices: narrator am_michael speed 1.2 gap 0.13, peter bm_lewis 1.05, jesus am_liam 0.98; no pron.json. 53.85 s voice, whisper timings were clean.
Restore: stb/src-lib (core, shade, cardshade, ink, lensblur, grade, paint2, locations9 + package.json, tsconfig, remotion.config, index.ts, tools)
+ toon2-feet.ts saved as src/three/toon2.ts (= toon2-martha + poses stop/sitStop/sitCross/sitArms/sitPlead/sitShock/sitHead/pourLow, items towel / pour) + Feet.tsx + Root.tsx; words.json in public/episodes/78-feet/.
Feet.tsx = Martha engine. locations9 street at night = Jerusalem (walkers + dust sprites); locations9 room at x 150 = the upper room with NEW buildSupper(): 4.6 m low table with loaves/cups/lamb,
13 seats (SEATS: back row of 9 at z -2.8 + two at each end), front washing bench at z -0.8 (AND/JUD/PET), table lamps; NEW 3D bronze basin (st.basin, MeshBasic water so it reads at night);
`supper` look (warm lamplight) + warm CSS multiply overlay; `flip` cast flag so the kneeling Jesus (kneelReach) reaches LEFT to a sitter's feet (KNEEL(p) puts him JKX 0.88 m right of the sitter).
Two Jesus cards: jesusR (purple outer robe = cape) and jesus (girded: white belt + towel item).
Gotchas: long robes hid the washed men's legs, so andrew/judas/peter/thad/guest use long ~1.08; water jars near x 2.7 z 0.6 blocked Jesus close-ups (moved to the right wall);
the freeze shot must capture the previous shot index at definition time (I5), not SHOTS.length inside the closure. 33 shots.
Render: concurrency 1, ~10.7 min per 200-frame chunk (~95 min), 0 glitch frames. Upload audio volume=2.6dB (1.5dB gave -15.0 LUFS) -> -14.4 LUFS, TP -1.6.
