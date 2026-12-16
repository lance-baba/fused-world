"""风停在你身旁 · original 6/8 miniature in D major. python render.py SAMPLE_DIR"""
import sys,re,subprocess
from pathlib import Path
from functools import lru_cache
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,oaconvolve,resample_poly
D=Path(sys.argv[1])
out=Path(__file__).resolve().parents[2]/'docs/windvale/audio'
out.mkdir(exist_ok=True)
rng=np.random.default_rng(8205)
rate=32000
def tonefilter(x,f,mode='lowpass'):
    return sosfilt(butter(2,f,btype=mode,fs=rate,output='sos'),x,axis=0)
def rms(x):return np.sqrt(np.mean(x*x))
def write(name,y,br):
    print(name,len(y)/rate,rms(y),abs(y).max(),flush=True)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac',str(y.shape[1]),'-i','pipe:0','-codec:a','libmp3lame','-b:a',br+'k','-metadata','title='+name,'-metadata','album=风铃群岛 · Windvale',str(out/(name+'.mp3'))],input=y.astype('<f4').tobytes(),check=True)
bank={k:{} for k in 'PHFCV'}
for path in sorted(D.glob('*.wav')):
    k={'UR':'P','KS':'H','LD':'F','su':'C','Vl':'V'}[path.name[:2]]
    n,o=re.search(r'_([A-G])(\d)_',path.name).groups()
    midi=12*(int(o)+(1 if k in 'PH' else 2))+'C D EF G A B'.index(n)
    bank[k][midi]=path
@lru_cache(None)
def sample(k,pitch):
    root=min(bank[k],key=lambda n:abs(pitch-n))
    sr,x=wavfile.read(bank[k][root]);x=x.astype(float)
    if x.ndim==2:x=x.mean(axis=1)
    x=resample_poly(x,rate//100,sr//100)
    x=tonefilter(x,49,'highpass')
    x=tonefilter(x,{'P':3950,'H':4800,'V':3200,'F':4600,'C':2900}[k])
    x=x[max(0,np.argmax(abs(x)>.05*abs(x).max())-int(rate*.018)):]
    x=x/rms(x[:rate])
    return np.interp(np.arange(6*rate)*2**((pitch-root+(.065 if k=='H' else 0))/12),np.arange(len(x)),x,right=0)
# Eighth notes. A dash holds the last note, a dot is a breath.
ch={
 'D':[38,45,54,61,64],'A':[45,52,57,61,64],'a':[37,45,52,57,61],
 'B':[35,42,50,57,62],'G':[43,50,54,59,62],'E':[40,47,55,62,66],
 'F':[42,49,52,57,61],'d':[42,50,54,57,64],'S':[45,52,55,59,62],
 'g':[43,50,55,58,64],'L':[47,50,55,62,66],'H':[42,49,52,58,61],
 'T':[38,45,54,57,62],'e':[40,47,55,59,62],'R':[45,52,54,59,62]}
# Scale degrees (1 = D4, b = C#4, x = A3, t = A5).
notes=dict(zip('xyb123456789t',[57,59,61,62,64,66,67,69,71,73,74,76,78,81]))
A='D a B F G d E A'
B='G A F B E d G S'
sections=[
(A,'...x12 3--2-- 1--.x1 b---.. y-1-2- 3--1-x y--12- 2--...'),
(A,'5--32- 3-2-bx 1--3-5 2---.. 6--5-3 2-1--x y-1-3- 2---.3'),
(B,'4--3-1 2--5-- 3--2-b 1---.2 4-3-2- 3--5-8 6--5-3 2---..'),
('D a B F G d S A','5-8--9 7--5-3 6-5-31 2---.3 4-6-5- 3--21- 2--4-3 2---..'),
('B G D A B G E H','1--2-3 4--3-1 x-1-2- b---.. 3-5-6- 8--6-5 4--3-2 3---..'),
('B L d E G d g A','6--5-3 4--6-8 9--8-5 6----. 8-6-5- 3--2-1 2--4-2 b---.x'),
('G A F B E d G A','1--.x1 2--.12 3--.35 6---.. 4-3-2- 1--3-5 6--8-9 7---.5'),
('D a B F G d E A','8--59- 7--5-- 6--8-9 t---.. 8--6-5 3--5-8 9--8-6 5---.3'),
('G A F B E d g A','4--3-1 2--5-8 7--5-3 6---.. 4-3-2- 1--3-5 4--2-- b---..'),
('T a B F G d S R','...x12 3--2-- 1--.x1 b---.. y-1-2- 3--1-- 2---.x 1--...')]
bars=[(ch[k],m) for h,mel in sections for k,m in zip(h.split(),mel.split(),strict=True)]
assert len(bars)==80 and all(len(m)==6 for _,m in bars)
tempo=[.99,1,1.02,1.04,1.02,1.01,1.07,1.06,1,.93]
times=np.r_[0,np.cumsum([(1+.023*np.cos(i*.71)+.055*(i%8==7))/tempo[i//8] for i in range(80)])]
times*=160/times[-1]
mix=np.zeros((rate*160,2),np.float32)
def play(k,n,t,length,v,pan):
    t+=rng.normal(0,.009)
    x=sample(k,n)
    bowed=k in 'CVF'
    tail=.22 if bowed else .8
    attack={'C':.33,'V':.46,'F':.062}.get(k,.004)
    a=np.arange(min(len(x),int((length+tail)*rate)))/rate
    env=np.sin(np.minimum(1,a/attack)*np.pi/2)**2*np.minimum(1,(length+tail-a)/tail)**2
    if bowed:env*=.84+.16*np.sin(np.pi*a/length)
    else:env*=np.exp(-.22*a)
    x=x[:len(a)]*env*v*rng.uniform(.95,1.05)
    start=int(t*rate)%len(mix)
    stereo=(x[:,None]*np.sqrt([1-pan,1+pan])).astype(np.float32)
    m=min(len(x),len(mix)-start)
    mix[start:start+m]+=stereo[:m];mix[:len(x)-m]+=stereo[m:]
def finish(name,space=.34):
    global mix
    # Decorrelated reflections and a short diffuse tail. Wrap release tails at the seam.
    for c in range(2):
        u=np.arange(rate*4)/rate
        ir=tonefilter(rng.normal(size=len(u)),5100)*np.exp(-u*2.45)*(1-np.exp(-u*20))
        ir*=space/np.linalg.norm(ir)
        for d,amp in [(.037,.106),(.083,.072),(.126,.05),(.332,.062)]:ir[int((d+.013*c)*rate)]+=amp
        wet=oaconvolve(mix[:,c],ir.astype(np.float32))
        mix[:,c]+=wet[:len(mix)];mix[:len(wet)-len(mix),c]+=wet[len(mix):]
    mix=.84*np.tanh(mix*.116/rms(mix))
    write(name,mix,'160')
if __name__=='__main__':
    for i,(h,m) in enumerate(bars):
        j=i//8;t=times[i];b=(times[i+1]-t)/6
        v=[.73,.87,.88,.95,.78,.92,1.,1.08,.92,.67][j]
        # Felt piano, then a flute answer. Long notes have room to breathe.
        lead='PFPFCFPPFP'[j]
        for a,s in enumerate(m):
            if s not in notes:continue
            n=notes[s];dur=1+len(re.match('-*',m[a+1:])[0])
            play(lead,n-(12 if lead=='C' else 0),t+b*a,b*dur*(.91 if lead!='P' else 1.14),v*(.87 if a%3 else 1)*(.91 if lead=='F' else 1),.15 if lead=='F' else -.07)
            if j in (6,7) and a==0:play('H',n,t+.022,b*3,.33,.36)
        # Bass pedal, harp arpeggios and inner suspensions.
        play('P',h[0],t,b*5.2,.62*v,-.18)
        pattern=[(1,1),(2,2),(3,3),(4,4),(5,2)] if j in (2,3,5,6,7) else [(1,1),(2,2),(3,3),(4.5,2)]
        if i<4 or i>75:pattern=[(1.5,2),(3,3)]
        for tick,k in pattern:
            if tick>3 and i%4==3:continue
            play('H' if j%2==0 or tick%3 else 'P',h[k],t+tick*b,b*3.2,v*(.43 if tick<4 else .31),-.36)
        if i>=5 and i<76 and j!=4:
            play('C',h[0]+12,t-.05,b*5.95,.29*v,.32)
        if j in (1,2,3,5,6,7,8):
            play('V',h[3],t,b*6,.184*v,-.31)
            if j in (3,6,7,8):play('V',h[2],t+.09,b*5.8,.137*v,.24)
        if j in (2,6,7) and i%4==3:
            for step,n in enumerate([h[3]+12,h[2]+12,h[1]+12]):
                play('F',n,t+b*(3+step),b*.84,.46*v,.33)
        if i in (0,7,15,29,47,63,71,77):
            for tick,n in [(0,h[2]+24),(1,h[3]+24)]:
                play('H',n,t+tick*b,3,.184,.49)
    finish('windward')
    for name in ['birds','summer-night','stream','wind','coffee-shop','fireplace']:
        x=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(D/(name+'.ogg')),'-ar',str(rate),'-ac','1','-f','f32le','-']),'<f4')
        x=tonefilter(x,120,'highpass')
        x=x[:min(len(x),rate*22)]
        f=np.linspace(0,np.pi/2,rate)
        x[:rate]=x[:rate]*np.sin(f)+x[-rate:]*np.cos(f);x=x[:-rate]
        write(name,np.tanh(x*.106/rms(x))[:,None],'64')
