Episode 63: Joseph finds out Mary is with child (Matthew 1:18-25). STB 5 PM, scheduled 2026-12-21 17:00 PT.
Hook "Joseph found out Mary was pregnant. And the baby wasn't his." Weird part (~33%): the Bible never quotes Joseph, not once.
Ending: "...And the one word we know he said was that baby's name. Jesus." (v25 "he called his name JESUS").
Voices: narrator am_michael speed 1.2 gap 0.13, angel am_onyx 1.02; pron JESUS->Jesus. Whisper timings were clean.
Restore: stb/src-lib (engine + locations9.ts, NEW in the lib from this branch) + toon2-joseph.ts saved as src/three/toon2.ts + JosephDream.tsx +
Root.tsx + words.json in public/episodes/63-joseph/. locations14 is NOT needed.
JosephDream.tsx = Josiah engine minus the temple. locations9 street = Nazareth; locations9 room (x 150) with st.set 'shop' (carpenter's bench, timber,
door), 'bed' (bed, pillow, blanket dome, lamp) or 'manger'; shelf pots + sunbeam only show in the shop. NEW moods 'dream' (violet + gold halo sprite
behind the angel); QuoteCard ("WORDS QUOTED FROM JOSEPH: 0") and Think (three dots) overlays.
toon2-joseph = toon2-gibeon + hammer/plank/stone/idol items, `bump` costume flag, poses think / sitThink / belly, faces 'tender' and 'hurt'
(eyes without lids: 'sad'/'worried'/'calm' look annoyed on characters with lashes, use these instead).
Gotchas: new props must use twoTone() materials or they render almost black; sitting needs a short costume (long 0.2) or the robe hides the legs;
"7:an" prefix-matches "And", "13:was" matches "wasn't" (used #2). Render at --concurrency=1 (~11 min per 200 frames), 0 glitch frames.
