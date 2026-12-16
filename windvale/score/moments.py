"""Windvale II. The head of Windward (A D E F#) in seven lights."""
import numpy as np
import re
import render as r

# One pulse per character. Dotted quarters for the two principal beats.
# An eighth pickup may be passed between instruments across a bar line.
score={
'dawn':(32,.32,[
('H','D A B d G E S A','...x12 3--2-- 1----. ..x1-- y--1-3 4-3-2- 5----. ..x12-'),
('F','G A F B E d S T','3--56- 5--2-- 3--2-b 1---.. y-1-2- 3--5-- 2---.. 1-----')]),
'ember':(36,.4,[
('C','B F G d E B G S','5--3-2 b---.. 1--.y- x----- ..y12- 3--1-- y----- ......'),
('P','G A F B E g S T','...x12 3--2-- b----. 1---.3 4--2-- 1--y-- x---2- 1-----')]),
'soar':(48,.29,[
('F','D a B G d A E S','...x12 3-5-78 6--5-3 4---.2 3-5-89 7--5-- 6-5-43 2----.'),
('V','G A B d G E R A','8--9-- 7--5-7 6--8-- 5--3-- 4---.6 9--8-6 5----- ..5-67'),
('F','B A G d E G S A','8--3-5 7-5-2- 6--4-3 5---12 4-6-89 8--6-- 5-4-2- 2--.x-'),
('V','D A L F E d G S','3--5-8 9--7-- 8--6-- 5---.3 4--2-- 1--3-- y-1-3- 2---..')]),
'crown':(38,.47,[
('C','B G D A E d G S','...x12 3---.4 5----- 2---.. 4--2-- 3--1-- y---1- 2-----'),
('V','G A D B G d S T','6--5-6 7--9-- 8----- 6----. 4--3-1 3--5-- 2---.. 1-----')]),
'stars':(40,.56,[
('H','E B G F E g B H','...x12 3-1--- ...6-5 3----. 4--2-- 1---.. y----- ......'),
('P','B D L A E g S T','..1-3- 5--8-- 6----. 5--2-- 4---.3 1--y-- x--.2- 1-----')]),
'shower':(72,.31,[
('P','B F G d E B G A','...x12 3---.. 1--.y- x----. ...... ..1-3- 4--1-- 2---..'),
('P','G A d B E g S A','6--.5- 2----. ...3-2 1----- y---.. ..1-y- x----- ......'),
('P','D a B F G d E A','...x12 3--2-- 1----. ..5-3- 4---.6 5--3-- 2----. ......'),
('P','E d G A B G S T','..y12- 3--5-- 6----- 5---.. 3--1-- y---1- 2---.. 1----.')]),
'reed':(44,.5,[
('F','D A B F G E S A','...x12 3----. 1--.x1 b---.. y--1-3 4-3-2- 2----. ......'),
('F','G A F B G d S T','..3-56 5--2-- 3--.2b 1----. ...y12 3--1-- x--.2- 1-----')])}

for key,(length,space,parts) in score.items():
    bars=[(k,r.ch[ch],m) for k,h,line in parts for ch,m in zip(h.split(),line.split(),strict=True)]
    assert all(len(m)==6 for _,_,m in bars)
    r.mix=np.zeros((r.rate*length,2),np.float32)
    fly=key=='soar'
    one=key not in ('soar','shower')
    weights=[1+.019*np.cos(i*.86)+.075*(i%8==7)+.13*(one and i==15) for i in range(len(bars))]
    clock=np.r_[0,np.cumsum(weights)]
    clock*=(length-1.1*one)/clock[-1]
    for i,(lead,h,m) in enumerate(bars):
        t=clock[i];b=(clock[i+1]-t)/6
        arc=.63+.37*np.sin(np.pi*(i+.4)/len(bars))
        def note(k,p,beat,d,v,side):
            r.play(k,p,t+b*beat,d*b,arc*v,side)
        for j,a in enumerate(m):
            if a not in r.notes:continue
            dur=1+len(re.match('-*',m[j+1:])[0])
            note(lead,r.notes[a]-12*(lead=='C'),j,dur*(.9 if lead in 'CVF' else 1.22),
                 (.96 if not j%3 else .71)*(.72 if lead=='V' else 1),.13 if lead=='F' else -.08)
        if key=='reed':continue
        if key=='shower':
            if i%8!=7:
                note('P',h[0]+12,0,5,.45,-.29)
                if i%3:note('P',h[1]+12,1.3,3.7,.29,.24)
            continue
        note('P',h[0],0,5,.56,-.28)
        if key=='stars':
            for j in (0,1,2):
                note('H',h[j+2]+12,3+j*.48,2,.28/(1+j*.5),(-1)**i*.42)
            if i%2==0:note('V',h[3]+12,.6,4.9,.18,.21)
            continue
        if lead!='C':note('C',h[0]+12,0,5.7,.32,.27)
        if lead!='V' and i>=4:note('V',h[2]+12,0,5.8,.19,-.29)
        for j,k in enumerate([1,2,3,4,3,2] if fly else [1,3,2]):
            note('H',h[k]+12*(fly and j==3),j if fly else j*1.55,2.3,.39 if fly else .26,-.4+j*.15)
        if fly:
            note('P',h[1],3,2.4,.44,.05)
            if i in (6,14,22,30):note('F',h[4]+12,3,2.6,.32,.36)
        if key=='crown' and i>=8:note('F',h[3]+12,1,4,.31,.31)
    r.finish(key,space)

# A continuous stereo bed of impacts on leaves and hollow wood. Wrap each
# impact before encoding so the wash has no change of density at the seam.
def foliage():
    rand=np.random.default_rng(8484)
    sr=r.rate
    rain=np.zeros((sr*29,2))
    for amount,base,length,level in [(17500,4900,.009,.12),(3300,2300,.023,.24),(370,720,.058,.34)]:
        for _ in range(amount):
            start=rand.integers(len(rain))
            decay=length*rand.uniform(.6,1.35)
            t=np.arange(int(sr*decay*5))/sr
            f=base*rand.uniform(.58,1.74)
            click=rand.normal(0,1,len(t))*.33+np.sin(2*np.pi*t*f*(1+.09*np.exp(-t/decay)))
            x=click*(1-np.exp(-t*4600))*np.exp(-t/decay)*level*rand.uniform(.2,1)
            pan=rand.uniform(-.93,.93)
            for c in range(2):
                lag=round(max(0,pan)*.00054*sr)
                rain[(start+lag+np.arange(len(t)))%len(rain),c]+=x*np.sqrt(1-pan)
                pan=-pan
    y=r.tonefilter(r.tonefilter(rain,320,'highpass'),8500)
    r.write('patina',.8*np.tanh(y*.12/r.rms(y)),'128')
foliage()
