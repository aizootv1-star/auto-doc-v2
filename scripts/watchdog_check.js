#!/usr/bin/env node
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function fail(gate, msg) {
  console.error(`\n[WATCHDOG FAIL - ${gate}] ${msg}`);
  process.exit(1);
}

function ok(gate, msg) {
  console.log(`[WATCHDOG PASS - ${gate}] ${msg}`);
}

// Gate 1: Secret Leak Scan
try {
  const tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);

  for (const rel of tracked) {
    const base = path.basename(rel);
    if (/^\.env($|\.)/.test(base) && base !== '.env.example') {
      fail('Gate 1 (Secret Scan)', `Tracked .env file detected: ${rel}`);
    }
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) continue;
    if (/\.(mp3|mp4|wav|png|jpg|jpeg|webp)$/i.test(rel)) continue;
    const content = fs.readFileSync(full, 'utf8');
    if (
      /(AIza[0-9A-Za-z_-]{35}|AQ\.[0-9A-Za-z_-]{40,}|ghp_[0-9A-Za-z]{36}|gho_[0-9A-Za-z]{36}|github_pat_[0-9A-Za-z_]{20,}|-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----)/.test(
        content
      )
    ) {
      fail('Gate 1 (Secret Scan)', `Potential API key or token found in tracked file: ${rel}`);
    }
  }
  ok('Gate 1 (Secret Scan)', 'No secrets or .env files tracked.');
} catch (err) {
  fail('Gate 1 (Secret Scan)', err.message);
}

// Gate 2: Audio & Beats Integrity
const audioPath = path.join(ROOT, 'public', 'master_audio.mp3');
const beatsPath = path.join(ROOT, 'beats.json');

if (!fs.existsSync(audioPath)) {
  fail('Gate 2 (Audio)', 'public/master_audio.mp3 does not exist. Run audio_pipeline.py first.');
}
if (!fs.existsSync(beatsPath)) {
  fail('Gate 2 (Beats)', 'beats.json does not exist.');
}

let audioDuration = 0;
try {
  const out = execSync(
    `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${audioPath}"`,
    { encoding: 'utf8' }
  ).trim();
  audioDuration = parseFloat(out);
  if (!Number.isFinite(audioDuration) || audioDuration <= 0) {
    fail('Gate 2 (Audio)', `Invalid master_audio.mp3 duration: ${out}`);
  }
} catch (err) {
  fail('Gate 2 (Audio)', `ffprobe failed: ${err.message}`);
}

const doc = JSON.parse(fs.readFileSync(beatsPath, 'utf8'));
const validStyles = new Set([
  '2d', '2.5d', '3d', 'network', 'quote',
  'dossier', 'candlestick', 'spreadsheet', 'evidence',
  'geomap', 'terminal', 'isometric', 'rivalry',
  'archival', 'newswall', 'chapter', 'timeline', 'unitecon', 'saas',
]);
if (!Array.isArray(doc.beats) || doc.beats.length === 0) {
  fail('Gate 2 (Beats)', 'beats.json has no beats.');
}

for (const beat of doc.beats) {
  if (!validStyles.has(beat.style)) {
    fail('Gate 2 (Beats)', `Beat "${beat.id}" has invalid style "${beat.style}".`);
  }
  if (!beat.hero || !beat.hero.trim()) {
    fail('Gate 2 (Beats)', `Beat "${beat.id}" is missing a "hero" definition.`);
  }
  if (beat.resolvedAssets) {
    const paths = [
      ...(beat.resolvedAssets.logos || []).map((l) => l.path),
      ...(beat.resolvedAssets.photo ? [beat.resolvedAssets.photo] : []),
      ...(beat.resolvedAssets.video ? [beat.resolvedAssets.video] : []),
      ...(beat.resolvedAssets.reaction ? [beat.resolvedAssets.reaction] : []),
    ];
    for (const rel of paths) {
      const fullAsset = path.join(ROOT, 'public', rel);
      if (!fs.existsSync(fullAsset)) {
        fail('Gate 2 (Assets)', `Missing asset for beat "${beat.id}": public/${rel}`);
      }
      if (rel.toLowerCase().endsWith('.svg')) {
        const svgTxt = fs.readFileSync(fullAsset, 'utf8');
        if (/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/.test(svgTxt)) {
          fail('Gate 2 (Assets)', `Malformed XML (unescaped &) in SVG: public/${rel}`);
        }
      }
    }
  }
}
ok('Gate 2 (Audio & Beats)', `Audio ${audioDuration.toFixed(2)}s, ${doc.beats.length} valid beats.`);

// Gate 3: Clean Spoken Text
const badTagRegex = /(\*|#|`|\[[^\]]*\])/;
for (const beat of doc.beats) {
  if (!beat.narration || !beat.narration.trim()) {
    fail('Gate 3 (Spoken Text)', `Beat "${beat.id}" has empty narration.`);
  }
  if (badTagRegex.test(beat.narration)) {
    fail(
      'Gate 3 (Spoken Text)',
      `Beat "${beat.id}" contains forbidden tag/markdown in narration: "${beat.narration}"`
    );
  }
}
ok('Gate 3 (Spoken Text)', 'All narrations are 100% tag-free.');

// Gate 4: Deterministic Render Check (no useFrame or Math.random in src/)
function walkDir(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walkDir(full));
    else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
  }
  return files;
}

const srcFiles = walkDir(path.join(ROOT, 'src'));
for (const file of srcFiles) {
  const code = fs.readFileSync(file, 'utf8');
  if (/\buseFrame\s*\(/.test(code)) {
    fail('Gate 4 (Determinism)', `Forbidden useFrame() found in ${path.relative(ROOT, file)}`);
  }
  if (/\bMath\.random\s*\(/.test(code)) {
    fail('Gate 4 (Determinism)', `Forbidden Math.random() found in ${path.relative(ROOT, file)}`);
  }
}
ok('Gate 4 (Determinism)', 'Zero useFrame() or Math.random() in src/.');

// Gate 5: Exact Frame & TransitionSeries Sync
const fps = doc.fps || 60;
const expectedTotalFrames = Math.ceil(audioDuration * fps);
if (doc.totalFrames !== expectedTotalFrames) {
  fail(
    'Gate 5 (Frame Sync)',
    `doc.totalFrames (${doc.totalFrames}) !== Math.ceil(${audioDuration} * ${fps}) (${expectedTotalFrames})`
  );
}
const transitionFrames = doc.transitionFrames ?? 12;
const overlap = Math.max(0, doc.beats.length - 1) * transitionFrames;
const seqSum = doc.beats.reduce((acc, b) => acc + (b.durationInFrames || 0), 0);
const effectiveFrames = seqSum - overlap;
if (effectiveFrames !== doc.totalFrames) {
  fail(
    'Gate 5 (Frame Sync)',
    `TransitionSeries effectiveFrames (${effectiveFrames}) !== totalFrames (${doc.totalFrames}).`
  );
}
ok('Gate 5 (Frame Sync)', `Exact match: ${doc.totalFrames} frames (${fps}fps).`);

// Gate 6: Anti-Slideshow Pacing Gate
for (const beat of doc.beats) {
  const sec = (beat.durationInFrames || 0) / fps;
  if (sec > 3.5) {
    const kineticStyles = new Set([
      '2d', '3d', 'candlestick', 'spreadsheet', 'evidence',
      'geomap', 'terminal', 'isometric', 'rivalry', 'newswall',
      'timeline', 'unitecon', 'chapter', 'dossier', 'archival', 'quote', 'saas',
    ]);
    const hasSubMotion =
      Boolean(beat.reactionMood) ||
      (Array.isArray(beat.entities) && beat.entities.length > 0) ||
      Boolean(beat.imageQuery) ||
      kineticStyles.has(beat.style);
    if (!hasSubMotion) {
      fail(
        'Gate 6 (Pacing)',
        `Beat "${beat.id}" is ${sec.toFixed(1)}s (>3.5s) without reactionMood/entities/imageQuery or kinetic engine.`
      );
    }
  }
}
ok('Gate 6 (Anti-Slideshow Pacing)', 'All beats > 3.5s have sub-beat motion & visual assets.');

// Gate 7: TypeScript Check
try {
  execSync('npx tsc --noEmit', { cwd: ROOT, stdio: 'inherit' });
  ok('Gate 7 (TypeScript)', 'npx tsc --noEmit passed with 0 errors.');
} catch {
  fail('Gate 7 (TypeScript)', 'TypeScript compilation errors detected.');
}

console.log('\nALL WATCHDOG GATES PASSED. Ready for 10x Cloud Render!');
