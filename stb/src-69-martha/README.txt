Episode 69: Martha and Mary (Luke 10:38-42, with John 11:1 Bethany and 11:5 "Jesus loved Martha, and her sister, and Lazarus"). STB 5 PM autopilot, scheduled 2026-12-24 17:00 PT.
Hook "Jesus came over for dinner. One sister did all the work." Weird part (~45%): Martha doesn't go to her sister, she goes straight to Jesus and asks if he even cares (v40).
Ending: "Jesus came over for dinner. One sister did all the work. And he said the other one chose the better part." (v42).
Voices: narrator am_michael speed 1.2 gap 0.13, martha af_sarah 1.08, jesus am_liam 0.98; no pron.json. 54.9 s.
Whisper squashed line 4 into one timestamp; words.json here has it fixed from the RMS envelope (phrases 16.86-18.78 / 19.10-20.14 / 20.66-21.32).
Restore: stb/src-lib (core, shade, cardshade, ink, lensblur, grade, paint2, locations9 + package.json, tsconfig, remotion.config, index.ts, tools)
+ toon2-martha.ts (= toon2-visit = toon2-joseph, unchanged) saved as src/three/toon2.ts + Martha.tsx + Root.tsx; words.json in public/episodes/69-martha/.
Martha.tsx = Visit.tsx engine. locations9 street = Bethany (Martha's door = main house door x 0); locations9 room at x 150 = Martha's house with NEW buildDinner():
clay oven with glowing mouth + steam sprites in the back-left corner, work table with loaves + bowl stack, jars under the window, the guests' low table (TB),
Jesus' cushion bench 0.6 m behind him, a blue floor cushion for Mary. Jesus sits ('sit') at J, Mary sits at his feet ('sit', y -0.2), Martha stands at MJ.
Gotchas: R(x,z) adds the room offset, so never wrap an absolute point (MY/MK/TB/LZ) in R() again (use Q()); that put the first-pass close-ups outside the house (sky only).
Mary at y -0.36 was too small next to seated Jesus; -0.2 reads well. Trio shots need the camera ~6.5 m back looking at room x 0.82; the hook needs Martha at
room x -0.85..-0.5, z 0.45 with the camera at (-0.8, 1.7, 5.6) or she is cut at the left edge.
Render at --concurrency=1. The render_martha.sh here has the concat-list sed fixed (the live run used an out/martha/out -> out symlink).
