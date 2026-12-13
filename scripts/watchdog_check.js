#!/usr/bin/env node
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PRE_CLOUD = process.argv.includes('--pre-cloud');

function fail(gate, msg) {
  console.error(`\n[WATCHDOG FAIL - ${gate}] ${msg}`);
  process.exit(1);
}

function ok(gate, msg) {
  console.log(`[WATCHDOG PASS - ${gate}] ${msg}`);
}

function skip(gate, msg) {
  console.log(`[WATCHDOG SKIP - ${gate}] ${msg}`);
}

// Gate 1: Secret Leak Scan (Gemini AIza, OAuth AQ., GitHub tokens, Pixabay keys, Private keys)
try {
  const tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);

  const secretRe =
    /(AIza[0-9A-Za-z_-]{35}|AQ\.[0-9A-Za-z_-]{40,}|ghp_[0-9A-Za-z]{36}|gho_[0-9A-Za-z]{36}|github_pat_[0-9A-Za-z_]{20,}|\b[0-9]{7,10}-[0-9a-f]{20,35}\b|-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----)/;

  for (const rel of tracked) {
    const base = path.basename(rel);
    if (/^\.env($|\.)/.test(base) && base !== '.env.example') {
      fail('Gate 1 (Secret Scan)', `Tracked .env file detected: ${rel}`);
    }
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) continue;
    if (
      rel === 'pnpm-lock.yaml' ||
      /\.(mp3|mp4|wav|png|jpg|jpeg|webp|ttf|otf|woff2)$/i.test(rel)
    ) {
      continue;
    }
    const content = fs.readFileSync(full, 'utf8');
    if (secretRe.test(content)) {
      fail('Gate 1 (Secret Scan)', `Potential API key or private key found in tracked file: ${rel}`);
    }
  }
  ok('Gate 1 (Secret Scan)', 'No secrets (Gemini/Pixabay/GitHub/PrivateKey) or .env files tracked.');
} catch (err) {
  fail('Gate 1 (Secret Scan)', err.message);
}

// Gate 2: Beats & Audio Integrity
const audioPath = path.join(ROOT, 'public', 'master_audio.mp3');
const beatsPath = path.join(ROOT, 'beats.json');

if (!fs.existsSync(beatsPath)) {
  fail('Gate 2 (Beats)', 'beats.json does not exist.');
}

const doc = JSON.parse(fs.readFileSync(beatsPath, 'utf8'));
const validStyles = new Set([
  // 20 Core Legacy + Custom Studio Styles (118 + 1 PRAMAN REKHA™ = 119)
  '2d', '2.5d', '3d', 'network', 'quote',
  'dossier', 'candlestick', 'spreadsheet', 'evidence',
  'geomap', 'terminal', 'isometric', 'rivalry', 'archival',
  'newswall', 'chapter', 'timeline', 'unitecon', 'saas', 'praman-rekha',
  // All 99 Lemo-Opuscar Styles (11 Parametric Families)
  'caption-news', 'newsreel', 'countdown', 'city-symphony', 'visual-investigation', 'kino-montage', 'telestrator', 'news-package',
  'crayon-book', 'watercolor', 'impasto', 'urban-sketch', 'colored-pencil',
  'one-line', 'whiteboard', 'chalkboard', 'sketchnote', 'stick-explainer', 'ipad-sketch', 'marker-paper',
  'ink-wash', 'shadow-puppet', 'ukiyoe', 'papercut-red', 'paper-lantern', 'stained-glass', 'gilded-illumination',
  'risograph', 'halftone-dossier', 'woodcut', 'engraving', 'silkscreen-poster', 'printed-long-take', 'pop-art', 'vintage-collage',
  'swiss-motion', 'spy-titles', 'art-deco', 'pictogram-motion', 'bauhaus-shapes', 'flat-space-explainer', 'text-flash-cuts', 'silhouette-rhythm',
  'blueprint', 'iso-infographic', 'teardown', 'hardcore-info', 'precise-mechanism', 'instruction-manual', 'pen-plotter', 'assembly-line-diagram',
  'rubber-hose', 'cel-anime-80s', 'scifi-toon', 'midcentury-toon', 'comic-history', 'manga-panels',
  'pixel-rpg', 'hd-2d', 'microgame', 'game-show',
  'ascii-crt', 'silent-film', 'backrooms', 'scratch-film', 'double-exposure',
  'dark-keynote', 'living-screencast', 'hologram-hud', 'desktop-flythrough', 'spreadsheet-film', 'one-bit-dither',
  'circuit-board', 'firefly-pointillism', 'flow-field', 'oscilloscope-math', 'neon-tubes',
  'brick-toy', 'paper-popup', 'tilt-shift', 'lowpoly-island', 'glass-product', 'memphis-diorama', 'isometric-picture-book', 'crayon-world',
  'satellite-briefing', 'briefing-board', 'lidar-survey', 'microscope', 'archive-lighttable', 'security-xray', 'dark-documentary', 'thermal-camera',
  'dataviz', 'white-model', 'data-physical', 'transit-map', 'map-explainer', 'pip-simulation',
]);

const isIdleSlate = PRE_CLOUD && doc.title === 'Idle' && Array.isArray(doc.beats) && doc.beats.length === 0;
if (!isIdleSlate && (!Array.isArray(doc.beats) || doc.beats.length === 0)) {
  fail('Gate 2 (Beats)', 'beats.json has no beats.');
}

// Exact mirror of src/engine/transitionUtils.ts & scripts/cloud_preprocess.py (0ms A/V Drift Lock)
const HARD_CUT_STYLES = new Set([
  'archival',
  'evidence',
  'chapter',
  'candlestick',
  'quote',
  'text-flash-cuts',
  'news-package',
]);

const ZOOM_IN_STYLES = new Set([
  'geomap',
  'dossier',
  'newswall',
  'terminal',
  'satellite-briefing',
  'archive-lighttable',
  'visual-investigation',
]);

function isPramanCarbonCut(beat) {
  if (beat.style !== 'praman-rekha') return false;
  if (beat.dataPraman && beat.dataPraman.polarity) return beat.dataPraman.polarity === 'carbon';
  const plt = (beat.dataPraman && beat.dataPraman.plate) || (beat.sceneData && beat.sceneData.plate);
  return plt === 'counter-flip' || plt === 'redflag-strip';
}

function baseTransitionForBeat(beat) {
  if (
    beat.transitionMode === 'hard-cut' ||
    beat.transitionMode === 'zoom-in' ||
    beat.transitionMode === 'pan'
  ) {
    return beat.transitionMode;
  }
  if (beat.style === 'praman-rekha') {
    if (isPramanCarbonCut(beat)) return 'hard-cut';
    const dp = beat.dataPraman || {};
    if (dp.plate === 'geo-atlas' || dp.reveal === 'iris') return 'zoom-in';
    return 'pan';
  }
  if (HARD_CUT_STYLES.has(beat.style)) return 'hard-cut';
  if (ZOOM_IN_STYLES.has(beat.style)) return 'zoom-in';
  return 'pan';
}

function resolveBeatTransitionModes(beatList) {
  const modes = [];
  let consecutivePans = 0;
  for (let i = 0; i < beatList.length; i++) {
    let mode = baseTransitionForBeat(beatList[i]);
    const isExplicit =
      beatList[i].transitionMode === 'hard-cut' ||
      beatList[i].transitionMode === 'zoom-in' ||
      beatList[i].transitionMode === 'pan';
    if (!isExplicit && mode === 'pan' && consecutivePans >= 2) {
      mode = i % 2 === 0 ? 'zoom-in' : 'hard-cut';
    }
    consecutivePans = mode === 'pan' ? consecutivePans + 1 : 0;
    modes.push(mode);
  }
  return modes;
}

function getBeatTransitionFramesOut(beat, idx, modes, defaultOverlap = 12) {
  if (idx >= modes.length - 1) return 0;
  const mode = modes[idx] ?? 'pan';
  if (mode === 'hard-cut') return 0;
  if (typeof beat.transitionFramesOut === 'number' && Number.isFinite(beat.transitionFramesOut)) {
    return Math.max(0, Math.round(beat.transitionFramesOut));
  }
  return Math.max(0, Math.round(defaultOverlap));
}

const beats = Array.isArray(doc.beats) ? doc.beats : [];
for (const beat of beats) {
  if (!validStyles.has(beat.style)) {
    fail('Gate 2 (Beats)', `Beat "${beat.id}" has invalid style "${beat.style}".`);
  }
  if (!beat.hero || !beat.hero.trim()) {
    fail('Gate 2 (Beats)', `Beat "${beat.id}" is missing a "hero" definition.`);
  }
  if (!PRE_CLOUD && beat.resolvedAssets) {
    const paths = [
      ...(beat.resolvedAssets.logos || []).map((l) => l.path),
      ...(beat.resolvedAssets.photo ? [beat.resolvedAssets.photo] : []),
      ...(beat.resolvedAssets.cutoutSrc ? [beat.resolvedAssets.cutoutSrc] : []),
      ...(beat.resolvedAssets.cutout ? [beat.resolvedAssets.cutout] : []),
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

let audioDuration = 0;
if (isIdleSlate) {
  skip('Gate 2 (Beats)', 'Idle slate (0 beats) allowed in --pre-cloud mode.');
} else if (!PRE_CLOUD) {
  if (!fs.existsSync(audioPath)) {
    fail('Gate 2 (Audio)', 'public/master_audio.mp3 does not exist. Run cloud_preprocess.py first.');
  }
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
  ok('Gate 2 (Audio & Beats)', `Audio ${audioDuration.toFixed(2)}s, ${beats.length} valid beats.`);
} else {
  ok('Gate 2 (Pre-Cloud Beats)', `${beats.length} beats validated across 119 styles (audio deferred to Cloud Job 1).`);
}

// Gate 3: Clean Spoken Text
const badTagRegex = /(\*|#|`|\[[^\]]*\])/;
for (const beat of beats) {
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
if (isIdleSlate) skip('Gate 3 (Spoken Text)', 'Idle slate.');
else ok('Gate 3 (Spoken Text)', 'All narrations are 100% tag-free.');

// Gate 4: Deterministic Render Check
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

// Gate 5: Exact Frame & Per-Beat Transition Overlap Sync (0ms A/V Drift Lock)
const fps = doc.fps || 60;
const defaultTransitionFrames = doc.transitionFrames ?? 12;
const resolvedModes = resolveBeatTransitionModes(beats);

if (!PRE_CLOUD && !isIdleSlate) {
  const expectedTotalFrames = Math.ceil(audioDuration * fps);
  if (doc.totalFrames !== expectedTotalFrames) {
    fail(
      'Gate 5 (Frame Sync)',
      `doc.totalFrames (${doc.totalFrames}) !== Math.ceil(${audioDuration} * ${fps}) (${expectedTotalFrames})`
    );
  }
  let totalOverlap = 0;
  for (let idx = 0; idx < beats.length; idx++) {
    const b = beats[idx];
    const dur = Math.max(1, b.durationInFrames || 0);
    const expectedRawOv = getBeatTransitionFramesOut(b, idx, resolvedModes, defaultTransitionFrames);
    if (typeof b.transitionFramesOut === 'number' && idx < beats.length - 1 && b.transitionFramesOut !== expectedRawOv) {
      fail(
        'Gate 5 (Frame Sync)',
        `Beat "${b.id}" transitionFramesOut (${b.transitionFramesOut}) !== resolved (${expectedRawOv}) for mode "${resolvedModes[idx]}".`
      );
    }
    const stepOverlap = idx < beats.length - 1 ? Math.min(expectedRawOv, Math.max(0, dur - 1)) : 0;
    totalOverlap += stepOverlap;
  }
  const seqSum = beats.reduce((acc, b) => acc + (b.durationInFrames || 0), 0);
  const effectiveFrames = seqSum - totalOverlap;
  if (effectiveFrames !== doc.totalFrames) {
    fail(
      'Gate 5 (Frame Sync)',
      `Per-beat Transition effectiveFrames (${effectiveFrames} = ${seqSum} - ${totalOverlap}) !== totalFrames (${doc.totalFrames}).`
    );
  }
  ok('Gate 5 (Frame Sync)', `Exact match: ${doc.totalFrames} frames (${fps}fps, per-beat overlap=${totalOverlap}f).`);
} else {
  skip('Gate 5 (Frame Sync)', 'Deferred until Cloud Job 1 TTS alignment.');
}

// Gate 6: Anti-Slideshow Pacing, Editorial Rhythm & Documentary Mode Locks
if (!isIdleSlate) {
  const editorialFailures = [];
  const docWidth = Number(doc.width || 1920);
  const docHeight = Number(doc.height || 1080);
  const isVerticalCanvas = docHeight > docWidth;
  const episodeMode = doc.episodeMode || 'full';

  if (!['full', 'short-test', 'shorts-9x16'].includes(episodeMode)) {
    editorialFailures.push(
      `Invalid episodeMode "${episodeMode}". Allowed: "full", "short-test", "shorts-9x16".`
    );
  } else if (isVerticalCanvas && episodeMode !== 'shorts-9x16') {
    editorialFailures.push(
      `Vertical ${docWidth}x${docHeight} canvas requires episodeMode: "shorts-9x16" (found "${episodeMode}").`
    );
  } else if (episodeMode === 'shorts-9x16') {
    if (!isVerticalCanvas) {
      editorialFailures.push(`episodeMode "shorts-9x16" requires vertical height > width (found ${docWidth}x${docHeight}).`);
    }
    if (beats.length < 8) {
      editorialFailures.push(`episodeMode "shorts-9x16" requires >= 8 beats (found ${beats.length}).`);
    }
    if (!PRE_CLOUD && audioDuration > 90) {
      editorialFailures.push(`episodeMode "shorts-9x16" must be <= 90s (found ${audioDuration.toFixed(1)}s).`);
    }
  } else if (episodeMode === 'short-test') {
    if (beats.length < 10) {
      editorialFailures.push(`episodeMode "short-test" requires >= 10 beats (found ${beats.length}).`);
    }
  } else {
    // Default 'full' documentary (16:9, 8–12 min, >= 70 beats)
    const seqEst = beats.reduce((acc, b) => acc + (b.durationInFrames || 0), 0);
    let estOverlap = 0;
    for (let idx = 0; idx < beats.length - 1; idx++) {
      estOverlap += getBeatTransitionFramesOut(beats[idx], idx, resolvedModes, defaultTransitionFrames);
    }
    const plannedSec = PRE_CLOUD
      ? Math.max(doc.totalFrames || 0, seqEst - estOverlap) / fps
      : audioDuration;
    if (beats.length < 70 || plannedSec < 480) {
      editorialFailures.push(
        `episodeMode defaults to "full" (>= 70 beats & >= 480s / 8-12 min for 16:9), but found ${beats.length} beats (${plannedSec.toFixed(1)}s). Set "episodeMode": "short-test" explicitly for short engine QA.`
      );
    }
  }

  let consecExplicitPan = 0;
  let consecResolvedPan = 0;
  for (let i = 0; i < beats.length; i++) {
    const beat = beats[i];
    const mode = resolvedModes[i];
    consecExplicitPan = beat.transitionMode === 'pan' ? consecExplicitPan + 1 : 0;
    consecResolvedPan = mode === 'pan' ? consecResolvedPan + 1 : 0;
    if (consecExplicitPan > 2 || consecResolvedPan > 2) {
      editorialFailures.push(
        `More than 2 consecutive "pan" transitions ending at beat "${beat.id}". Break runs with "hard-cut" or "zoom-in".`
      );
    }
    const styleKey = (b) =>
      b.style === 'praman-rekha'
        ? `praman-rekha:${b.dataPraman?.plate || b.sceneData?.plate || 'cover-monolith'}`
        : b.style;
    if (i > 0 && styleKey(beat) === styleKey(beats[i - 1])) {
      editorialFailures.push(
        `Consecutive duplicate style "${styleKey(beat)}" on beats "${beats[i - 1].id}" -> "${beat.id}".`
      );
    }

    const sec = (beat.durationInFrames || 0) / fps;
    const sd = beat.sceneData || {};
    const dp = beat.dataPraman || {};
    const hasStructuredMotion =
      beat.style === 'praman-rekha' ||
      (Array.isArray(beat.subBeats) && beat.subBeats.length > 0) ||
      Boolean(dp.plate) ||
      Boolean(beat.reactionMood) ||
      (Array.isArray(beat.entities) && beat.entities.length > 0) ||
      Boolean(beat.imageQuery) ||
      Boolean(beat.videoQuery) ||
      Boolean(beat.flowPhotoPrompt) ||
      Boolean(beat.flowCutoutPrompt) ||
      Boolean(beat.flowVideoPrompt) ||
      Boolean(beat.colab3dPrompt) ||
      Boolean(beat.resolvedAssets?.photo) ||
      Boolean(beat.resolvedAssets?.cutoutSrc) ||
      Boolean(beat.resolvedAssets?.cutout) ||
      Boolean(beat.resolvedAssets?.video) ||
      (Array.isArray(sd.facts) && sd.facts.length >= 2) ||
      (Array.isArray(sd.steps) && sd.steps.length >= 2) ||
      (Array.isArray(sd.candles) && sd.candles.length >= 2) ||
      (Array.isArray(sd.headlines) && sd.headlines.length >= 2) ||
      (Array.isArray(sd.nodes) && sd.nodes.length >= 2) ||
      (Array.isArray(sd.rows) && sd.rows.length >= 2) ||
      (Array.isArray(sd.events) && sd.events.length >= 2) ||
      (Array.isArray(sd.milestones) && sd.milestones.length >= 2) ||
      (Array.isArray(sd.destinations) && sd.destinations.length >= 1) ||
      (Array.isArray(beat.data2d?.items) && beat.data2d.items.length >= 2) ||
      (Array.isArray(beat.data3d?.bars) && beat.data3d.bars.length >= 2);
    if (sec > 3.5 && !hasStructuredMotion) {
      editorialFailures.push(
        `Beat "${beat.id}" is ${sec.toFixed(1)}s (>3.5s) without real sub-motion (needs subBeats/reactionMood/entities/media/multi-item chart).`
      );
    }
    if (sec > 6.5) {
      editorialFailures.push(
        `Beat "${beat.id}" is ${sec.toFixed(1)}s (>6.5s max hard limit). Split long narration into <=5.5s dynamic beats.`
      );
    }

    if (beat.style === 'rivalry') {
      if (!sd.leftName || !sd.leftStat || !sd.rightName || !sd.rightStat) {
        editorialFailures.push(
          `Beat "${beat.id}" (style="rivalry") requires sceneData.leftName, leftStat, rightName, and rightStat.`
        );
      }
    }
    if (beat.style === 'unitecon') {
      const steps = Array.isArray(sd.steps) ? sd.steps : [];
      if (steps.length < 2 || steps.some((st) => !st || (!st.value && !st.amount))) {
        editorialFailures.push(
          `Beat "${beat.id}" (style="unitecon") requires >= 2 steps each with label + non-empty value/amount.`
        );
      }
    }
    if (beat.style === 'candlestick') {
      const pctBlob = [
        beat.hero,
        beat.displayText,
        beat.narration,
        sd.ticker,
        sd.dropStat,
        sd.unit,
        sd.valueSuffix,
      ]
        .filter(Boolean)
        .join(' ');
      if (/(%|percent|प्रतिशत|\bshare\b|हिस्सा)/i.test(pctBlob) && beat.chartMode !== 'area-trend') {
        editorialFailures.push(
          `Beat "${beat.id}" uses style "candlestick" for %/share data without chartMode: "area-trend".`
        );
      }
    }

    const normTxt = (v) => String(v || '').trim().replace(/\s+/g, ' ').toUpperCase();
    const hNorm = normTxt(beat.hero);
    const dNorm = normTxt(beat.displayText);
    const subNorms = [
      normTxt(beat.data25d?.subtext),
      normTxt(beat.data25d?.highlightText),
      normTxt(sd.subtext),
      normTxt(sd.summary),
      normTxt(sd.caption),
    ].filter(Boolean);
    if (hNorm && dNorm && hNorm === dNorm) {
      editorialFailures.push(`Beat "${beat.id}" duplicates focal text: hero === displayText ("${beat.hero}").`);
    }
    if (dNorm && subNorms.includes(dNorm)) {
      editorialFailures.push(`Beat "${beat.id}" duplicates focal text: displayText matches subtext/caption ("${beat.displayText}").`);
    }
    if (dNorm && normTxt(beat.data25d?.headline) === dNorm) {
      editorialFailures.push(`Beat "${beat.id}" duplicates focal text: displayText === data25d.headline ("${beat.displayText}").`);
    }
  }

  if (beats.length >= 8) {
    const wordCounts = beats.map((b) =>
      String(b.narration || '').trim().split(/\s+/).filter(Boolean).length
    );
    const mean = wordCounts.reduce((a, b) => a + b, 0) / wordCounts.length;
    const variance = wordCounts.reduce((a, w) => a + (w - mean) ** 2, 0) / wordCounts.length;
    const stdDev = Math.sqrt(variance);
    if (stdDev < 2.5) {
      editorialFailures.push(
        `Robotic pacing detected: narration word-count stdDev=${stdDev.toFixed(2)} (< 2.5 across ${beats.length} beats; counts=[${wordCounts.join(',')}]). Mix 1.8s punch beats with deeper 6s+ evidence beats.`
      );
    }
    for (let i = 0; i <= wordCounts.length - 3; i++) {
      const window3 = wordCounts.slice(i, i + 3);
      if (Math.max(...window3) - Math.min(...window3) <= 2) {
        editorialFailures.push(
          `Robotic cloned pacing: 3 consecutive beats (${beats[i].id}..${beats[i + 2].id}) stay within +-1 word band ([${window3.join(', ')}]).`
        );
        break;
      }
    }
  }

  if (editorialFailures.length > 0) {
    fail(
      'Gate 6 (Pacing & Quality Locks)',
      `${editorialFailures.length} quality defect(s) detected:\n  - ${editorialFailures.join('\n  - ')}`
    );
  }
  ok(
    'Gate 6 (Anti-Slideshow Pacing & Quality)',
    `Mode="${episodeMode}" (${beats.length} beats), asymmetric narration rhythm, chart modes, unique focal copy & transitions verified.`
  );
} else {
  skip('Gate 6 (Pacing)', 'Idle slate.');
}

// Gate 7: TypeScript Check
try {
  execSync('pnpm exec tsc --noEmit', { cwd: ROOT, stdio: 'inherit' });
  ok('Gate 7 (TypeScript)', 'pnpm exec tsc --noEmit passed with 0 errors.');
} catch {
  fail('Gate 7 (TypeScript)', 'TypeScript compilation errors detected.');
}

// Gate 8: Readability (readcheck) & Safe-Zone Gate
for (const beat of beats) {
  const disp = String(beat.displayText || '');
  const cit = String(beat.sourceCitation || '');
  const head = String((beat.data25d && beat.data25d.headline) || beat.hero || '');

  if (disp.length > 84) {
    fail('Gate 8 (Overflow)', `Beat "${beat.id}" displayText too long (${disp.length} > 84 chars).`);
  }
  if (cit.length > 96) {
    fail('Gate 8 (Safe-Zone)', `Beat "${beat.id}" sourceCitation too long (${cit.length} > 96 chars).`);
  }
  if (head.length > 110) {
    fail('Gate 8 (Overflow)', `Beat "${beat.id}" headline too long (${head.length} > 110 chars).`);
  }
  if (!PRE_CLOUD && beat.durationInFrames) {
    const beatSec = beat.durationInFrames / fps;
    const devanagariCount = (disp.match(/[\u0900-\u097F]/g) || []).length;
    const latinCount = disp.replace(/[\u0900-\u097F\s]/g, '').length;
    const minReadSec = disp ? Math.max(1.5, devanagariCount / 5.0 + latinCount / 16.0 + 0.9) : 1.5;
    if (beatSec + 0.05 < minReadSec) {
      fail(
        'Gate 8 (Readcheck)',
        `Beat "${beat.id}" (${beatSec.toFixed(2)}s) < min reading time (${minReadSec.toFixed(2)}s) for "${disp}".`
      );
    }
  }
}
if (isIdleSlate) skip('Gate 8 (Readcheck)', 'Idle slate.');
else ok('Gate 8 (Readcheck & Safe-Zone)', 'All display texts fit reading speed & 280px/182px safe-zones.');

// Gate 9: Anti-PPT 3-Layer Visual Gate (Hero >= 48px, Backdrop Present, Zero Edge Arrows, Zero Emoji Stickers)
const canvasCode = fs.readFileSync(path.join(ROOT, 'src', 'engine', 'InfiniteWorldCanvas.tsx'), 'utf8');
if (/arrowHead|conn-\$\{/.test(canvasCode)) {
  fail('Gate 9 (Edge Arrows)', 'InfiniteWorldCanvas.tsx still contains inter-scene connector arrows.');
}

const sceneDirs = [
  path.join(ROOT, 'src', 'engine'),
  path.join(ROOT, 'src', 'engine', 'families'),
];
const emojiRe = /[\u{1F300}-\u{1FAFF}]/u;

for (const dir of sceneDirs) {
  if (!fs.existsSync(dir)) continue;
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.tsx')) continue;
    const fp = path.join(dir, name);
    const code = fs.readFileSync(fp, 'utf8');
    if (emojiRe.test(code)) {
      fail('Gate 9 (No Emoji Stickers)', `Unicode emoji detected in ${path.relative(ROOT, fp)}`);
    }
    if (/^(Hero|Canvas|Board|Print|Technical|Retro|Arcade|Light|Instrument|Motion|Miniature|Toon)/.test(name)) {
      if (!code.includes('SceneShell')) {
        fail('Gate 9 (Backdrop)', `${name} must render inside SceneShell for full-bleed 3-layer backdrop & SOURCE tag.`);
      }
      const sizes = [
        ...[...code.matchAll(/fontSize:\s*(?:[^,}\n]*\?\s*)?(\d+)/g)].map((m) => Number(m[1])),
        ...[...code.matchAll(/fontSize:\s*[^,}\n]*:\s*(\d+)/g)].map((m) => Number(m[1])),
        ...[...code.matchAll(/fontSize=\{[^}]*?(\d+)/g)].map((m) => Number(m[1])),
      ];
      const hasHammerOrShellHeader = sizes.some((sz) => sz >= 48) || !code.includes('hideHeader');
      if (!hasHammerOrShellHeader) {
        fail('Gate 9 (Hero Type)', `${name} uses hideHeader without any >= 48px hero hammer typography.`);
      }
    }
  }
}
ok('Gate 9 (Anti-PPT 3-Layer Visuals)', 'All scenes enforce backdrop, >=48px hero hammer type, zero edge arrows & zero emojis.');

console.log(
  PRE_CLOUD
    ? '\nALL PRE-CLOUD WATCHDOG GATES PASSED. Ready to push & trigger Cloud Job 1!'
    : '\nALL 9 WATCHDOG GATES PASSED. Ready for Zero-Freeze 4K Cloud Render!'
);
