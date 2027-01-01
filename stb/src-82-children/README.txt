Episode 82: Jesus blesses the little children, "Suffer the little children to come unto me" (Mark 10:13-16, with Mark 9:36 for the weird part). Made by the STB 5 PM autopilot on 2027-01-01.
Restore = Ephphatha's file list (stb/src-77-ephphatha/README.txt) from stb/src-lib: engine/core.ts, three/{shade,cardshade,ink,lensblur,grade,paint2,locations15,locations17}.ts, locations12-rebekah.ts saved as src/three/locations12.ts,
toon2-children.ts saved as src/three/toon2.ts (= toon2-ephphatha, unchanged), Children.tsx, Root.tsx, index.ts and the tools. words.json + voice.wav go in public/episodes/82-children/
(regenerate: python3 tools/voice.py episodes/82-children --speed 1.2 --gap 0.13; whisper timings were clean, 48.78 s).
Children.tsx = Ephphatha engine with a new storyboard: locations17 gate plaza, side-on staging: Jesus left (JX 54.1,-6.7), Peter + John in the middle with 'stop' palms (DIS), families on the right (FAM: mom with 'cradle' + 'baby', dad, mom2, kids k1/k2/k3 at costume scale KID = 0.58).
RUN(k) = the kids running from their parents to Jesus (KT targets). HUG() = Jesus 'cradle' + baby with the kids around him. Flashback to Mark 9:36 = the palace hall at PAL in sepia (FB/RINGF/FCAM), the child walks into the middle, then stands lifted beside Jesus (y 0.5) for "took him in his arms".
Voices: narrator am_michael 1.2 gap 0.13, jesus am_liam 0.98; no pron.json. 32 shots.
Gotchas: side-on staging spans ~5 m, so 3-group wides need cx ~55.3 and the camera ~7.6-8 m back (9:16 half-width ~0.24 x distance); disciple/family two-shots work at cx ~56 from 6 m; '5:For' would prefix-match "forbid" (used 5:such); '8:you#2' for the second "you".
Render: concurrency 1, ~15 min per 200-frame chunk.
