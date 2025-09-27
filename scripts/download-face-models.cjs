const fs = require('fs');
const path = require('path');
const https = require('https');

const OUT_DIR = path.resolve(__dirname, '../public/models');
const BASE = process.env.FACE_MODELS_BASE_URL || 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights';
const FILES = [
  'tiny_face_detector_model-weights_manifest.json',
  'tiny_face_detector_model-shard1.bin',
  'face_landmark_68_model-weights_manifest.json',
  'face_landmark_68_model-shard1.bin',
  'face_recognition_model-weights_manifest.json',
  'face_recognition_model-shard1.bin'
];

function download(url, to) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
      const file = fs.createWriteStream(to);
      res.pipe(file);
      file.on('finish', () => file.close(resolve));
    }).on('error', reject);
  });
}

(async () => {
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const f of FILES) {
    const url = `${BASE}/${f}`;
    const dest = path.join(OUT_DIR, f);
    console.log('Downloading', url);
    try {
      await download(url, dest);
    } catch (e) {
      console.error('Failed to download', url, e.message);
      process.exitCode = 1;
    }
  }
})();
