"""Builds game/snd from CC0 recordings (npm game-sound-effects, pdx-cs-sound/wavs) plus modelled engine loops.
usage: build_sounds.py <game-sound-effects sounds dir> <car-horn.wav> <out dir>"""
import sys, glob, subprocess, wave, numpy as np
from scipy.signal import butter, sosfilt, lfilter
S, HORN, OUT = sys.argv[1:4]; SR = 32000; rs = np.random.RandomState(4)
def load(n, a=0, b=None):
    p = HORN if n == 'HORN' else glob.glob(f'{S}/*/{n}.mp3')[0]
    x = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout, np.float32).copy()
    return x[int(a*SR):int(b*SR) if b else None]
flt = lambda x, k, f: sosfilt(butter(2, f, k, fs=SR, output='sos'), x)
def fade(x, i=.004, o=.03):
    x = x.copy(); n, m = int(i*SR), int(o*SR); x[:n] *= np.linspace(0,1,n); x[-m:] *= np.linspace(1,0,m)**1.5; return x
def trim(x, th=.02):
    k = np.where(abs(x) > th*abs(x).max())[0]; return x[max(0,k[0]-60):k[-1]+1]
def pad(x, n): return np.pad(x, (0, max(0, n-len(x))))
def mix(*xs): n = max(map(len, xs)); return sum(pad(x, n) for x in xs)
def save(name, x, peak=.8, loop=False):
    x = x/abs(x).max()*peak
    raw = (np.clip(x,-1,1)*32767).astype('<i2').tobytes(); w = f'{OUT}/{name}.wav'
    if loop:
        with wave.open(w,'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes(raw)
    else: subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-b:a','72k',f'{OUT}/{name}.mp3'],input=raw,check=True)
def seam(x, n=.25):  # crossfade the end into the start for a clean loop
    n = int(n*SR); t = np.linspace(0, np.pi/2, n); y = x[:-n].copy(); y[:n] = x[:n]*np.sin(t) + x[-n:]*np.cos(t); return y
for i in range(1, 6): save(f'bark{i}', fade(trim(load(f'dog-{i}')), .002, .04))
h = load('HORN', 1, 2); save('horn', fade(h[:int(.34*SR)], .012, .06), .7); save('beep', fade(trim(load('car_horn-1'))), .7)
r = lambda x, k: np.interp(np.arange(0, len(x)-1, k), np.arange(len(x)), x)
save('bighorn', fade(flt(mix(r(h,.62)[:int(.9*SR)], .8*r(h,.78)[:int(.9*SR)]), 'low', 2600), .03, .16), .8)
save('siren', fade(load('siren-1', 3.4, 6.3), .03, .5), .6)
save('start', fade(trim(load('car_start-1', 0, 1.9)), .01, .7), .8)
save('spray', fade(flt(load('water_flow-3', 1, 2.7), 'high', 500) + .4*pad(load('hiss-1'), int(1.7*SR))[:int(1.7*SR)], .05, .4), .6)
for i, n in enumerate(['splash-1','splash-2','splash-5'], 1): save(f'splash{i}', fade(trim(load(n))), .7)
for i in range(3): save(f'bump{i+1}', fade(trim(mix(flt(load(f'ground_slam-{i+3}'), 'low', 900), .4*load(f'impactPlate_medium_00{i}'))), .002, .06), .8)
for i in range(3): save(f'soft{i+1}', fade(trim(load(f'impactSoft_heavy_00{i}'))), .8)
for i in range(5): save(f'step{i+1}', fade(trim(load(f'footstep_grass_00{i}'))), .6)
for i, n in enumerate(['leaves-1','leaves-3'], 1): save(f'leaves{i}', fade(trim(load(n))), .7)
save('skid', fade(trim(load('tire_skid-1'))), .6); save('whoosh', fade(trim(load('whoosh-4'))), .6)
# dirt sliding out of the dump bed: many small grains over a rumble, with the latch clunk
n = int(1.5*SR); d = np.zeros(n)
for _ in range(900):
    t = int(rs.beta(2,2.6)*(n-900)); g = rs.randn(rs.randint(80,700)); d[t:t+len(g)] += g*np.exp(-np.arange(len(g))/(len(g)*.25))*rs.rand()**2
env = np.sin(np.linspace(0,np.pi,n)); save('dirt', fade(mix(flt(d,'band',[180,3200]) + 1.6*flt(rs.randn(n),'low',260)*env, np.concatenate([np.zeros(int(.05*SR)), 3*load('lever-1')])), .01, .3), .8)
# music-box jingle (our own little tune)
n = int(2.5*SR); j = np.zeros(n)
for t, f in [(0,784),(.16,988),(.32,1175),(.48,988),(.72,1319),(.96,1175),(1.2,880),(1.36,988),(1.52,784)]:
    k = np.arange(n-int(t*SR))/SR; j[int(t*SR):] += sum(a*np.sin(2*np.pi*f*m*k)*np.exp(-k*q) for m,a,q in [(1,1,4.5),(2.01,.28,7),(3.93,.22,13),(6.8,.1,28)]) + .12*np.exp(-k*300)*rs.randn(len(k))
for dl, g in [(.031,.28),(.047,.22),(.071,.16),(.113,.1)]: m = int(dl*SR); j[m:] += g*j[:-m]
save('jingle', fade(j, .001, .4), .6)
# engines: uneven cylinder pulses pushed through exhaust resonances
def engine(cyl, fire, dur, res, rough, bright):
    cycles = round(dur*fire/cyl); per = SR/fire; N = int(round(cycles*cyl*per)); x = np.zeros(N*2); amp = 1+rough*rs.randn(cyl); off = rough*.12*rs.randn(cyl)
    for c in range(cycles*2):
        for k in range(cyl):
            t = int(((c*cyl+k)+off[k])*per + rs.randn()*per*.012) % len(x); L = int(per*1.6); e = np.arange(L)/per
            p = amp[k]*(1+.1*rs.randn())*(np.exp(-e*5)*np.sin(2*np.pi*e*1.5) + bright*np.exp(-e*7)*rs.randn(L)); i = (t+np.arange(L)) % len(x); x[i] += p
    y = np.zeros_like(x)
    for f, q, g in res: w = 2*np.pi*f/SR; R = np.exp(-np.pi*f/q/SR); y += g*lfilter([1-R], [1,-2*R*np.cos(w),R*R], np.tile(x,2))[len(x):]
    y = np.tanh(1.7*y/np.std(y)/2.2) + .1*flt(np.tile(x,2),'high',900)[len(x):]/np.std(x); return y[N:N*2]
save('engine_car', engine(4, 34, 1.9, [(85,3,1),(170,4,.8),(340,5,.5),(760,5,.2)], .16, .5), .8, True)
save('engine_race', engine(6, 62, 1.5, [(120,4,1),(290,5,.9),(620,6,.6),(1400,6,.3)], .1, .6), .8, True)
g = load('generator-2', 2, 5.2); g = flt(flt(g, 'low', 2600), 'high', 35); g = seam(g); e = engine(6, 21, len(g)/SR, [(55,3,1),(110,4,.9),(230,5,.5),(520,5,.25)], .22, .9); m = min(len(g), len(e))
save('engine_truck', e/np.std(e), .8, True); save('engine_tractor', engine(2, 13, 1.85, [(62,4,1),(140,5,.9),(300,6,.5),(700,6,.3)], .2, 1.0), .85, True)
save('diesel', g, .7, True)
for i, n in enumerate(['bird-3','bird-4','bird-5'], 1): save(f'bird{i}', fade(trim(load(n)), .02, .2), .6)
for i, n in enumerate(['ocean_wave-1','ocean_wave-4'], 1): save(f'wave{i}', fade(load(n), .3, .6), .6)
save('heli', seam(flt(load('helicopter-1', 3, 6.2), 'low', 3800)), .8, True)
save('engine_prop', engine(6, 74, 1.7, [(74,3,1),(150,4,1),(300,5,.6),(900,5,.25)], .12, .7), .8, True)
save('quack', fade(trim(load('duck-1'))), .7); save('wings', fade(trim(load('wing_flap-1'))), .6)
n = int(1.5*SR); b = flt(rs.randn(n), 'band', [90, 1500]) + .5*flt(rs.randn(n), 'low', 160); save('burner', fade(b*(1+.25*flt(rs.randn(n),'low',9)/.02*.02), .06, .5), .7)
