# Makes public/assets/audio/sfx/wrong-soft-01.mp3: a soft falling two-note "try again" (E♭4→D♭4-ish, then A3 gliding to
# ~F♯3), a band-limited pulse with light vibrato through a gentle low-pass. Made in code 2026-12-06; no recorded audio.
# Run: python wrong-tone.py out.wav && ffmpeg -i out.wav -ac 1 -ar 44100 -c:a libmp3lame -b:a 96k wrong-soft-01.mp3
import sys,numpy as np,soundfile as sf
SR=48000
def tone(f0,f1,dur,vib=6,att=.015):
    t=np.arange(int(SR*dur))/SR;f=f0*(f1/f0)**(t/dur)*(1+.012*np.sin(2*np.pi*vib*t));ph=2*np.pi*np.cumsum(f)/SR
    x=sum(np.sin(n*ph)/n**1.3 for n in range(1,9));return x*np.minimum(1,t/att)*np.clip(1-(t/dur)**2.2,0,1)
def lp(x,a):
    y=np.zeros_like(x);s=0.
    for i,v in enumerate(x):s+=a*(v-s);y[i]=s
    return y
y=lp(np.concatenate([tone(262,252,.16),np.zeros(int(SR*.02)),tone(220,190,.3)]),.18)
y=np.concatenate([y,np.zeros(int(SR*.03))]);y=y/np.max(np.abs(y))*10**(-4/20)
sf.write(sys.argv[1] if len(sys.argv)>1 else 'wrong-soft-01.wav',y.astype(np.float32),SR)
