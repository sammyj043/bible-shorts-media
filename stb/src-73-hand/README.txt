Episode 73: The man with the withered hand healed on the sabbath (Mark 3:1-6, Luke 6:6-11, Matt 12:9-14). STB 5 PM autopilot, scheduled 2026-12-26 17:00 PT.
Hook "Jesus healed a man's hand. So they planned to kill him." Weird part (~53%): "Jesus never touches him. No mud. No medicine. Nothing you could call work."
(only "Stretch forth thine hand", Mark 3:5) after the question nobody answers, "to save life, or to kill?" (Mark 3:4; Luke 6:9 "destroy it"), Jesus looked round "with anger, being grieved for the hardness of their hearts" (3:5).
Ending: "Jesus asked them, save life, or kill? He healed a man's hand. And they went out and planned to kill him." (Mark 3:6 counsel with the Herodians).
Voices: narrator am_michael speed 1.2 gap 0.13, jesus am_liam 0.98; no pron.json. 49.6 s, 35 shots. Whisper timings were clean.
Restore: stb/src-lib (core, shade, cardshade, ink, lensblur, grade, paint2, locations9 + package.json, tsconfig, remotion.config, index.ts, tools)
+ toon2-hand.ts saved as src/three/toon2.ts (= toon2-crumbs + NEW items 'withered' (pale curled claw at the front hand) and 'whole' (open hand, 5 fingers))
+ Hand.tsx + Root.tsx; words.json in public/episodes/73-hand/.
Hand.tsx = Crumbs engine (dogs/crumbs/dinner/bed removed). locations9 room at x +150 = the synagogue: NEW buildSyn() (stone benches with cushions, reading desk with an open scroll,
ark cabinet with a woven curtain on the back wall, gold lamp stands, round floor mosaic in the midst). Spots: Jesus JS (-0.25,1.55), man in the midst MID (0.6,1.35), man's bench seat MSEAT (2.55,0.3),
Pharisees on the front-left bench PH x -1.95/-1.3/-2.6 z 0.3, congregation at the back bench + one beside the man. Second locations9 room at x -150 ('dusk' look) = the Pharisees meeting Herod's men
(NEW buildPlot(): table, lamp, scrolls; her1/her2 costumes with caps). Street = Jesus + 3 disciples walking to the main-house door (the synagogue).
Gotchas: a diagonal wide from the front-right put the Pharisees ~16 deg off-axis (out of 9:16), so the hook/4b wides are near-frontal (cam x RM+0.6, z 5.3, look x RM-0.1, fov 52)
and the Pharisee bench was pulled in to x -1.3..-2.6; the street wide must follow the walkers (look x = walker x + 0.9) or the palm fills the frame;
hand inserts need the camera >= 2.4 m back or the head is cut; POP default moved to y 255 (y 330 brushed heads in close-ups). "3:To" would prefix-match "to learn" (used 3:catch).
Render at --concurrency=1 (~11 min per 200-frame chunk).
