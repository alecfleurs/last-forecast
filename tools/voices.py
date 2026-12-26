# Records every line in src/story.js with the open Kokoro voice model (Apache 2.0) through sherpa-onnx,
# adds a light radio sound and packs all clips into public/audio/voice.bin with an index.
# Needs sherpa-onnx below version 2 (newer versions dropped the bundled pronunciation data).
# Run: node -e "import('./src/story.js').then(m=>fs.writeFileSync('clips.json',JSON.stringify({clips:m.clips(),crew:m.CREW})))" ; python3 tools/voices.py <model folder> clips.json public/audio
import sys, json, subprocess, os, hashlib, numpy as np, sherpa_onnx as so
from scipy.signal import butter, sosfilt, resample_poly
M, src, out = sys.argv[1:4]; d = json.load(open(src)); cache = os.path.join(os.path.dirname(os.path.abspath(src)), 'cache'); os.makedirs(cache, exist_ok=True)
tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(model=M+'/model.onnx', voices=M+'/voices.bin', tokens=M+'/tokens.txt', data_dir=M+'/espeak-ng-data'), num_threads=2)))
blob, index = b'', {}
for k, (who, text) in d['clips'].items():
    c = d['crew'][who]; h = os.path.join(cache, hashlib.md5(json.dumps([who, c['sid'], c['speed'], text]).encode()).hexdigest() + '.ogg')
    if not os.path.exists(h):
        a = tts.generate(text, sid=c['sid'], speed=c['speed']); x = np.array(a.samples); sr = a.sample_rate
        x = resample_poly(x, 16000 * 2, sr) ; sr = 32000
        lo, hi = (120, 9000) if who == 'ledger' else (260, 4600)
        x = sosfilt(butter(2, [lo, hi], 'band', fs=sr, output='sos'), x); i = np.where(np.abs(x) > .012)[0]
        x = x[max(0, i[0] - 900):i[-1] + 2600]; x /= np.sqrt((x ** 2).mean()) + 1e-9; x = np.tanh(x * .16 * 1.5) / 1.1
        if who != 'ledger': x += np.random.default_rng(1).standard_normal(len(x)) * .0016
        f = np.minimum(1, np.minimum(np.arange(len(x)), np.arange(len(x))[::-1]) / 500); x *= f
        p = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '32000', '-ac', '1', '-i', '-', '-c:a', 'libopus', '-ar', '24000', '-b:a', '28k', h], input=x.astype(np.float32).tobytes()); assert p.returncode == 0
    b = open(h, 'rb').read(); index[k] = [len(blob), len(b)]; blob += b
open(out + '/voice.bin', 'wb').write(blob); json.dump(index, open(out + '/voice.json', 'w'), separators=(',', ':')); print(len(index), 'clips', len(blob) // 1024, 'KB')
