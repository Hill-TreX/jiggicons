#!/usr/bin/env node
// Validate, compile, and inspect Jiggicons motion + spatial sound specs.
// Uses the MIT-licensed runtime in ../../runtime/ and reads the 80 free icons
// from the installed `jiggicons` package (or JIGGICONS_PACKAGE) as live references.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  validateSpec,
  compileSpec,
  bake,
  residue,
  CHANNELS,
  MATERIALS,
} from '../../runtime/engine/motion-spec.mjs';
import { renderStrikes } from '../../runtime/engine/library-sfx.mjs';
import { normalizeCue, soundRate } from '../../runtime/engine/library-foley.mjs';
import { soundPath, spatialCurve } from '../../runtime/engine/sound-space.mjs';
import { stereoize, widthOf } from '../../runtime/engine/stereo-stage.mjs';
import { seedOf } from '../../runtime/audio.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const [command, ...args] = process.argv.slice(2);

function loadJson(file) {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
}

function findJiggiconsPackage() {
  const candidates = [
    process.env.JIGGICONS_PACKAGE,
    path.join(__dirname, 'node_modules', 'jiggicons'),
    path.join(process.cwd(), 'node_modules', 'jiggicons'),
    path.join(ROOT, 'node_modules', 'jiggicons'),
  ].filter(Boolean);
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'icons', 'index.js'))) return dir;
  }
  return null;
}

function listRefSlugs(pkgDir) {
  const iconsDir = path.join(pkgDir, 'icons');
  return fs.readdirSync(iconsDir)
    .filter(f => f.endsWith('.js') && f !== 'index.js')
    .map(f => f.slice(0, -3))
    .sort();
}

async function loadRefIcon(pkgDir, slug) {
  const file = path.join(pkgDir, 'icons', `${slug}.js`);
  if (!fs.existsSync(file)) return null;
  const mod = await import(pathToFileURL(file).href);
  return mod.default;
}

function extractRigOrigins(markup) {
  if (!markup) return [];
  const hits = [];
  const re = /data-rig-layer="(\d+)"[^>]*style="([^"]*)"/g;
  let m;
  while ((m = re.exec(markup)) !== null) {
    hits.push({ layer: Number(m[1]), style: m[2] });
  }
  return hits;
}

async function cmdListRefs(filter = '') {
  const pkgDir = findJiggiconsPackage();
  if (!pkgDir) {
    throw new Error('Installed jiggicons package not found. Run `npm ci --prefix skill/tools` or set JIGGICONS_PACKAGE.');
  }
  const animDesc = loadJson(path.join(ROOT, 'animation', 'descriptions.json'));
  const slugs = listRefSlugs(pkgDir);
  const needle = filter.trim().toLowerCase();
  let shown = 0;

  for (const slug of slugs) {
    const icon = await loadRefIcon(pkgDir, slug);
    const mats = [...new Set((icon.motion?.sound ?? []).map(s => s.m))];
    const layers = (icon.motion?.outline ?? []).length;
    const ms = icon.motion?.ms ?? 0;
    const moves = animDesc[slug]?.moves ?? '';
    const hay = `${slug} ${mats.join(' ')} ${moves}`.toLowerCase();
    if (needle && !hay.includes(needle)) continue;
    shown++;
    console.log(`${slug.padEnd(22)} ${String(ms).padStart(4)}ms  ${layers}L  [${mats.join(',')}]  ${moves}`);
  }
  console.log(`\n${shown} / ${slugs.length} reference icons shown (from ${pkgDir}).`);
}

async function cmdRef(slug) {
  if (!slug) throw new Error('Usage: motion.mjs ref <slug>');
  const pkgDir = findJiggiconsPackage();
  if (!pkgDir) {
    throw new Error('Installed jiggicons package not found. Run `npm ci --prefix skill/tools` or set JIGGICONS_PACKAGE.');
  }
  const clean = slug.replace(/^=/, '').trim().toLowerCase();
  const icon = await loadRefIcon(pkgDir, clean);
  if (!icon) {
    const available = listRefSlugs(pkgDir).filter(s => s.includes(clean));
    throw new Error(
      `No reference icon "${clean}" in the 80 free jiggicons.` +
      (available.length ? ` Similar refs: ${available.join(', ')}` : ' Run `motion.mjs list-refs` to see all 80.')
    );
  }
  const animDesc = loadJson(path.join(ROOT, 'animation', 'descriptions.json'))[clean];
  const soundDesc = loadJson(path.join(ROOT, 'sound', 'descriptions.json'))[clean];
  const baked = bake(icon.motion.outline, icon.motion.ms);
  const res = residue(baked);

  console.log(`=== Reference: ${icon.id} ===`);
  if (animDesc?.moves) console.log(`How it moves : ${animDesc.moves}`);
  if (soundDesc?.sounds) console.log(`How it sounds: ${soundDesc.sounds} [${soundDesc.material}]`);
  console.log(`Duration     : ${icon.motion.ms} ms`);
  console.log(`Direction    : ${icon.motion.dir ? JSON.stringify(icon.motion.dir) : 'none'}`);
  console.log(`Settle error : ${res.toFixed(4)}`);
  console.log(`Sound strikes: ${JSON.stringify(icon.motion.sound)}`);
  console.log(`Stereo width : ${widthOf(icon.motion.sound).toFixed(2)}`);
  console.log(`Outline rig  : ${JSON.stringify(icon.motion.outline, null, 2)}`);
  if (icon.motion.solid) {
    console.log(`Solid override: ${JSON.stringify(icon.motion.solid, null, 2)}`);
  }
  console.log(`Outline layers: ${JSON.stringify(extractRigOrigins(icon.svg?.outline?.markup))}`);
  console.log(`Glass layers  : ${JSON.stringify(extractRigOrigins(icon.svg?.glass?.markup))}`);
  console.log(`Outline mass  : ${JSON.stringify(icon.svg?.outline?.mass ?? null)}`);
  console.log(`Glass mass    : ${JSON.stringify(icon.svg?.glass?.mass ?? null)}`);
}

function cmdValidate(specPath, idOverride) {
  if (!specPath) throw new Error('Usage: motion.mjs validate <spec.json> [id]');
  const raw = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const id = idOverride || path.parse(specPath).name;
  validateSpec(raw, id);
  const compiled = compileSpec(raw);

  const outlineBaked = bake(compiled.outline, compiled.ms);
  const outlineResidue = residue(outlineBaked);
  const solidResidue = compiled.solid ? residue(bake(compiled.solid, compiled.ms)) : null;

  const mono = normalizeCue(renderStrikes(compiled.sound, seedOf(id), soundRate));
  const path3d = soundPath(compiled, 'outline');
  const curve = spatialCurve(path3d);
  const width = widthOf(compiled.sound);
  const stereo = stereoize(mono, curve, width, soundRate, compiled.sound);

  let peak = 0;
  for (let i = 0; i < stereo.left.length; i++) {
    const l = stereo.left[i], r = stereo.right[i];
    if (!Number.isFinite(l) || !Number.isFinite(r)) throw new Error('Non-finite audio sample generated');
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
  }

  console.log(`VALID: ${id}`);
  console.log(`  Idea          : ${raw.idea}`);
  console.log(`  Duration      : ${compiled.ms} ms (${compiled.outline.length} outline layer(s)${compiled.solid ? `, ${compiled.solid.length} solid layer(s)` : ''})`);
  console.log(`  Settle residue: ${outlineResidue.toFixed(4)}${solidResidue !== null ? ` (solid: ${solidResidue.toFixed(4)})` : ''}`);
  if (outlineResidue > 0.15 || (solidResidue !== null && solidResidue > 0.15)) {
    console.log('  WARNING: residue > 0.15 — motion has not fully settled by `ms`; increase `ms` or spring damping.');
  }
  console.log(`  Sound strikes : ${compiled.sound.map(s => `${s.m}@${s.t}s(v=${s.v ?? 1},p=${s.p ?? 1})`).join(', ')}`);
  console.log(`  Audio render  : ${(stereo.left.length / soundRate * 1000).toFixed(0)} ms stereo @ ${soundRate} Hz, width=${width.toFixed(2)}, peak=${peak.toFixed(4)}`);
  return compiled;
}

function cmdCompile(specPath, outPath) {
  const compiled = cmdValidate(specPath);
  const json = JSON.stringify(compiled, null, 2) + '\n';
  if (outPath) {
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(outPath, json, 'utf8');
    console.log(`Compiled motion written to ${path.resolve(outPath)}`);
  } else {
    console.log('\n=== Compiled motion JSON ===');
    console.log(json);
  }
}

function cmdMaterials() {
  console.log('Channels :', CHANNELS.join(', '));
  console.log('Materials:', MATERIALS.join(', '));
}

try {
  if (!command || command === '--help' || command === '-h') {
    console.log([
      'Usage: node skill/tools/motion.mjs <command>',
      '  list-refs [filter]           List the 80 free reference icons (filter by slug, material, or text)',
      '  ref <slug>                   Inspect a reference icon\'s compiled motion, sound, and rig layers',
      '  validate <spec.json> [id]    Validate an authored spec, check spring settle residue & audio render',
      '  compile <spec.json> [out]    Validate and output compiled runtime motion JSON',
      '  materials                    List valid channels and 20 foley sound materials',
    ].join('\n'));
  } else if (command === 'list-refs') {
    await cmdListRefs(args.join(' '));
  } else if (command === 'ref') {
    await cmdRef(args[0]);
  } else if (command === 'validate') {
    cmdValidate(args[0], args[1]);
  } else if (command === 'compile') {
    cmdCompile(args[0], args[1]);
  } else if (command === 'materials') {
    cmdMaterials();
  } else {
    throw new Error(`Unknown command "${command}". Run with --help.`);
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
