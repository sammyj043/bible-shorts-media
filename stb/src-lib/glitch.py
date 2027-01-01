# usage: python3 tools/glitch.py video.mp4 -> prints bad frame indices (tiled/repeated-top swangle readback glitch)
import sys, subprocess, numpy as np
W,H=135,240
p=subprocess.run(['ffmpeg','-loglevel','error','-i',sys.argv[1],'-vf',f'scale={W}:{H},format=gray','-f','rawvideo','-'],capture_output=True)
a=np.frombuffer(p.stdout,np.uint8).reshape(-1,H,W).astype(np.float32)
bad=[]
for i,f in enumerate(a):
    m=min(np.abs(f[s:]-f[:-s]).mean() for s in range(20,121,4))
    if m<15: bad.append(i)
print(len(a),'frames;',len(bad),'bad'); print(','.join(map(str,bad)))
