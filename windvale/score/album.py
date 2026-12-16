"""Five companion pieces. Run with the same sample folder as render.py."""
import re
import numpy as np
import render as r

# Each part is eight bars. The returning melodies change soloist and register.
# P piano / H harp / F flute / V strings / C cello. Durations in seconds.
pieces={
'snow':(108,'CHFVPC',[
('B F G D E B G A','3----. 2--b-- y--1-2 3----- 4--2-- 1--y-- x-y-1- 2---..'),
('B a d G E d g S','6---.5 7--5-- 8---.9 6---.. 4-3-2- 1---x- y--4-- 2---..'),
('G D E B L F E A','8---.6 5-3--- 4--6-- 3----- 1-4-6- 5---.3 2-1-y- b---..'),
('D G B A G d E H','5---.3 4---.6 8--9-- 7----- 6--4-- 3--1-- y--2-- 3---..')]),
'village':(76,'PFFPHP',[
('D d G A D B E A','3-5.32 1-3x-. y14-31 2--.x2 3-5.68 6-531. 2-4y-1 2--...'),
('G D A D G F E A','4-6.56 5-3.12 2-bx2b 1--.3- 4-6.85 3--5-3 2-41-y x--...'),
('B F G D E d G A','6-535- 2-3.5- 4-6.43 1--.x1 y-21-y x-31-x y14-3- 2--...'),
('G A D B E A G T','8-6.46 7-52-3 5--3-1 y-13-5 4-6.42 5--2-b 1-y.x2 1--...')]),
'pines':(94,'FHPFCH',[
('E L D A E G F B','..2-4- 6---.4 3-1--- ..x-b- 2---.4 1-y--- b-2-3- 1---..'),
('G E F B G d e A','..4-6- 9--8-6 5--.32 1----- .y1-4- 3-1-x- y--4-3 2---..'),
('E B G A d G e B','4--.21 y--.1- 4-6-8- 7---.. 5--3-1 y--4-- 2-4-3- 1---..'),
('L G A F B E G A','6--8-9 8---.6 5--2-- 3---.. 1---.3 4-2--- y-1-4- 2---..')]),
'tide':(88,'FHPCFP',[
('D A G D B G E A','5--8-9 7--.52 4-3-1- 3----. 6--8-5 4--.31 2-4-6- 5---..'),
('G D E A d G S T','8-6-4- 3--5-- 6-4-2- 5---.. 3-5-8- 6-4-1- 2--5-3 1----.'),
('B G D A E B G A','1--3-6 4---.1 5--3-1 b---.. y-2-4- 3-1--- 4--6-- 5---..'),
('D a B G d E S A','8--9-t 9--7-5 6--5-3 4----. 5-8-9- 6-4-2- 1-2-4- 5---..')]),
'moon':(114,'PHCPHP',[
('T F B d G E A D','..x-1- 2---.. 1--y-- x---.. y--1-- 4--2-- b--x-- 1-----'),
('G d E B G D g A','..6-5- 3---.. 2-4-2- 1----- .y1--- x---.. 4--2-- b---..'),
('B F G D E B G S','3--1-- b----. y-1-4- 3---.. 2--y-- 1---.3 4--6-- 5----.'),
('D L G A d G E A','5---.8 6----. 4--1-- 2---.. 3--5-- 4--1-- y---.1 2-----')])
}
for key,(duration,solos,parts) in pieces.items():
    # A B A' C D B' with a shared cadential pickup into the next loop.
    bars=[(r.ch[c],m) for index in (0,1,0,2,3,1) for h,line in [parts[index]]
          for c,m in zip(h.split(),line.split(),strict=True)]
    assert len(bars)==48 and all(len(m)==6 for h,m in bars)
    r.mix=np.zeros((duration*r.rate,2),np.float32)
    times=np.r_[0,np.cumsum([1+.016*np.sin(i*.82)+.055*(i%8==7) for i in range(48)])]
    times*=duration/times[-1]
    for i,(h,m) in enumerate(bars):
        j=i//8; lead=solos[j]; t=times[i]; b=(times[i+1]-t)/6
        v=[.72,.88,.81,.92,1,.66][j]
        def put(k,n,at,span,level,side):
            r.play(k,n,t+at*b,span*b,v*level,side)
        for a,s in enumerate(m):
            if s in r.notes:
                n=r.notes[s]; length=1+len(re.match('-*',m[a+1:])[0])
                put(lead,n-12*(lead=='C'),a,length*(.91 if lead in 'FCV' else 1.2),
                    (.95 if a%3==0 else .78)*(.75 if lead=='V' else 1),.18 if lead=='F' else -.09)
                if j==4 and a==0:put('H',n+12,0,2,.14,.4)
        put('P',h[0],0,4.5,.56,-.24)
        if key=='village':
            for a in [1,2,4,5]:
                if i%4==3 and a>3:continue
                put('P',h[2+(a%2)],a,.63,.41,-.31)
            put('H',h[1],3,1.3,.59,.29)
        elif key=='snow':
            put('V',h[3],0,5.96,.26,-.3)
            put('H',h[2]+24,3,3,.235,.32)
            if i%2:put('P',h[1],1,4,.37,-.15)
        elif key=='pines':
            for a,k in [(1,1),(2,2),(3.6,4),(4.6,3)]:
                put('H',h[k],a,1.92,.38,(-.42 if a<3 else .4))
        elif key=='tide':
            for a,k in enumerate([1,2,3,4,3,2]):
                put('H',h[k],a,2.7,.36,.15*a-.39)
        else:
            put('H',h[2],1,4,.41,-.23)
            put('P',h[3],3,3,.37,.29)
            if i%2==0:put('H',h[4]+12,4.5,3,.22,.39)
        if lead!='C' and j in (1,2,3,4):put('C',h[0]+12,0,5.9,.27,.28)
        if j in (1,4) and key not in ('snow','village'):put('V',h[3],0,5.95,.19,-.3)
        if i%8==7 and j<5:
            for a,k in enumerate([2,3,4]):put('H',h[k]+12,3+a,2,.245,.35)
    r.finish(key,{'snow':.47,'village':.21,'tide':.33,'moon':.4,'pines':.31}[key])
