# Original score for The Last Forecast. 64 s loops, 60 bpm, D minor colour; four layers that fit on top of each other.
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
SR=32000; L=64*SR; rng=np.random.default_rng(11); T=np.arange(L)/SR
hz=lambda m:440*2**((m-69)/12)
def filt(x,f,k='low',o=2): return sosfilt(butter(o,f,k,fs=SR,output='sos'),x,axis=-1)
class Bus:
    def __init__(s): s.b=np.zeros((2,L),np.float32)
    def put(s,x,t,pan=0,g=1):            # wraps around the loop point, so tails continue into the start
        i=(int(t*SR)+np.arange(x.shape[-1]))%L; l,r=np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)
        np.add.at(s.b[0],i,(x*g*l).astype(np.float32)); np.add.at(s.b[1],i,(x*g*r).astype(np.float32))
def verb(x,sec,bright,wet):              # circular reverb: seamless by construction
    n=int(sec*SR*1.6); t=np.arange(n)/SR; out=[]
    for c in x:
        ir=rng.standard_normal(n)*np.exp(-t*6.9/sec); ir=filt(ir,bright); ir[:int(.018*SR)]*=np.linspace(0,1,int(.018*SR)); ir/=np.sqrt((ir**2).sum())
        out.append(np.fft.irfft(np.fft.rfft(c)*np.fft.rfft(ir,L),L))
    return x*(1-wet*.55)+np.array(out)*wet
def env(n,a,r):
    e=np.ones(n); A,Rr=int(a*SR),int(r*SR); e[:A]=np.sin(np.linspace(0,np.pi/2,A))**2; e[-Rr:]*=np.cos(np.linspace(0,np.pi/2,Rr))**2; return e
def pad(m,d,a=3,r=4,cut=900,voices=5,sp=.09):
    n=int((d+r)*SR); t=np.arange(n)/SR; x=np.zeros(n)
    for v in range(voices):
        f=hz(m+rng.uniform(-sp,sp)); ph=rng.random()*6.28
        for h in range(1,9): x+=np.sin(6.2832*f*h*t+ph*h+.3*np.sin(6.2832*(.07+.03*v)*t))/h**1.5
    return filt(x,cut)*env(n,a,r)/voices
def bell(m,d=6,b=1.0):
    n=int(d*SR); t=np.arange(n)/SR; f=hz(m); return (np.sin(6.2832*f*t+b*np.exp(-t*3)*np.sin(6.2832*f*2.003*t))*np.exp(-t*.95)+.3*np.sin(6.2832*f*2*t)*np.exp(-t*2.2))*np.minimum(1,t*70)
def felt(m,d=4):
    n=int(d*SR); t=np.arange(n)/SR; f=hz(m); x=sum(np.sin(6.2832*f*h*(1+.0004*h*h)*t)*np.exp(-t*(1+.75*h))/h**1.7 for h in range(1,8)); return x*np.minimum(1,t*140)
def bow(m,d,bright=1500):                # short bowed string
    n=int((d+.12)*SR); t=np.arange(n)/SR; x=sum(((hz(m+k)*t+rng.random())%1*2-1) for k in(-.06,0,.07)); e=np.minimum(1,t/.018)*np.exp(-t*(3.4/d))*np.minimum(1,(n/SR-t)/.05); return filt(x,bright)*e/3
def drum(f0,f1,d,noise,cut):
    n=int(d*SR); t=np.arange(n)/SR; ph=np.cumsum(f1+(f0-f1)*np.exp(-t*28))/SR; return (np.sin(6.2832*ph)*np.exp(-t*4.2/d)+noise*filt(rng.standard_normal(n),cut)*np.exp(-t*22/d))*np.minimum(1,t*900)
# eight chords of eight seconds: bass, then upper voices
CH=[(38,[57,60,64,65]),(34,[57,62,65,69]),(41,[55,60,64,69]),(36,[55,62,64,67]),(38,[57,62,64,69]),(43,[58,62,65,69]),(45,[55,60,64,67]),(34,[58,62,64,69])]
def save(name,x,peak,lo=28):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(L,1/SR); X*=f**4/(f**4+lo**4); x=np.fft.irfft(X,L); x=np.tanh(x/np.abs(x).max()*1.15); x*=peak/np.abs(x).max(); sf.write(name+'.wav',x.T.astype(np.float32),SR); print(name,'rms',round(float(np.sqrt((x**2).mean())),3),'seam',round(float(np.abs(x[:,0]-x[:,-1]).max()),4))
# 1 calm: exploring, mining
b=Bus()
for i,(lo,up) in enumerate(CH):
    b.put(pad(lo,8,3,5,260,3,.03),i*8-1,0,.85); b.put(pad(lo+12,8,3,5,420,3),i*8-1,0,.35)
    for j,m in enumerate(up): b.put(pad(m,8,3.4,5,1000+140*j),i*8-1+j*.35,(-.7,.5,-.3,.75)[j],.3)
for t,m in[(3,76),(6.5,72),(12,77),(14.5,74),(21,79),(22,76),(29.5,74),(35,81),(38,76),(43,77),(45.5,74),(46.5,69),(53,72),(56,76),(60,74),(62.5,69)]: b.put(bell(m),t,rng.uniform(-.6,.6),.13)
air=np.stack([np.fft.irfft(np.fft.rfft(rng.standard_normal(L))*np.exp(-((np.fft.rfftfreq(L,1/SR)-c)/500)**2),L) for c in(2400,2900)]); air/=np.abs(air).max(); air*=(.5+.5*np.sin(6.2832*T/16+np.array([[0],[1.4]])))*.05
save('calm',verb(b.b,6.5,3800,.75)+air,.62)
# 2 travel: moving piano figure and high voices, on top of calm
b=Bus()
for i,(lo,up) in enumerate(CH):
    s=[lo+12,up[0],up[2],up[3],up[1]+12,up[3],up[2],up[1]]
    for k in range(16): b.put(felt(s[(k*3+i)%8 if k%2 else (k//2)%8]+(0 if k%5 else 12)),i*8+k*.5,.45*np.sin(k*1.3),.3+.1*(k%4==0))
    b.put(pad(up[3]+12,7,2.6,4,2300,6,.12),i*8,-.35,.16); b.put(pad(up[1]+12,7,3.2,4,2000,6,.12),i*8+.6,.4,.13)
for t,m,d in[(8,69,3),(11,72,2),(13,74,3),(24,76,3),(27,74,2),(29,72,3),(40,77,3),(43,76,2),(45,74,3),(56,72,3),(59,69,4)]: b.put(pad(m,d,.7,1.6,1700,4,.05),t,.1,.24)
save('travel',verb(b.b,4.2,4600,.5),.5)
# 3 alert and fight: running low strings with a pulse
b=Bus(); pat=[0,0,12,0,7,0,12,3,0,0,12,0,10,7,5,3]
for i,(lo,up) in enumerate(CH):
    r=lo if lo>=36 else lo+12; third=3 if i in(0,4,5,6) else 4
    for k in range(32):
        p=pat[k%16]; p=third if p==3 else p; b.put(bow(r+p,.22,1100+700*(k%8==0)+350*np.sin(i*8+k*.2)),i*8+k*.25,-.35 if k%2 else .3,.42+.24*(k%4==0))
    for k in range(8): b.put(drum(62,41,.5,.05,300),i*8+k,0,.62)
    b.put(pad(r,7.6,.4,1,360,4,.05),i*8,0,.42)
save('pulse',verb(b.b,1.5,3200,.26),.62)
# 4 battle: drums, brass swells, high strings
b=Bus()
for i,(lo,up) in enumerate(CH):
    for k in range(32):
        v={0:1,3:.55,6:.8,8:.45,11:.6,12:.9,14:.5}.get(k%16,0)
        if v and not(i==3 and k>25): b.put(drum(118,54,.95,.5,900),i*8+k*.25,.12*(-1)**k,v*.95)
        if k%4==2: b.put(drum(210,130,.3,.9,2600),i*8+k*.25,.45,.3)
        if k%2: b.put(filt(rng.standard_normal(1600),5200,'high')*np.exp(-np.arange(1600)/300),i*8+k*.25,-.5,.06+.05*(k%8==7))
    if i%4==3:
        for k in range(8): b.put(drum(150-k*7,70,.7,.6,1100),i*8+6.5+k*.1875,-.5+k*.14,.5+k*.07)
    r=lo+12 if lo>=36 else lo+24
    for j,m in enumerate((r,r+7,up[1])): b.put(pad(m,3.4,1.9,.7,1500+300*j,5,.05),i*8+(4 if i%2 else 0),(-.4,.4,0)[j],.4)
    for k in range(48): b.put(bow(up[3]+12 if k%12<6 else up[2]+12,.14,3600),i*8+k/6,.6*np.sin(k*.4),.09+.05*np.sin(k/48*3.14))
save('battle',verb(b.b,2.0,4200,.3),.72)
