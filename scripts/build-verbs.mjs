import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DOCS_DIR = path.join(ROOT, 'docs');
const OUTPUT = path.join(ROOT, 'src', 'data', 'verbs.generated.json');

const KNOWN_VERBS = [
  { base: 'be', past: 'was/were', participle: 'been', french: ['etre'] },
  { base: 'do', past: 'did', participle: 'done', french: ['faire'] },
  { base: 'make', past: 'made', participle: 'made', french: ['faire', 'fabriquer'] },
  { base: 'go', past: 'went', participle: 'gone', french: ['aller'] },
  { base: 'get', past: 'got', participle: 'got', french: ['avoir', 'obtenir'] },
  { base: 'cut', past: 'cut', participle: 'cut', french: ['couper'] },
  { base: 'bet', past: 'bet', participle: 'bet', french: ['parier'] },
  { base: 'let', past: 'let', participle: 'let', french: ['laisser', 'permettre'] },
  { base: 'hurt', past: 'hurt', participle: 'hurt', french: ['blesser', 'faire mal'] },
  { base: 'put', past: 'put', participle: 'put', french: ['mettre', 'poser'] },
  { base: 'shut', past: 'shut', participle: 'shut', french: ['fermer'] },
  { base: 'burst', past: 'burst', participle: 'burst', french: ['eclater'] },
  { base: 'hit', past: 'hit', participle: 'hit', french: ['frapper', 'percuter'] },
  { base: 'cost', past: 'cost', participle: 'cost', french: ['couter'] },
  { base: 'read', past: 'read', participle: 'read', french: ['lire'] },
  { base: 'spend', past: 'spent', participle: 'spent', french: ['passer du temps', 'depenser'] },
  { base: 'learn', past: 'learnt', participle: 'learnt', french: ['apprendre'] },
  { base: 'shoot', past: 'shot', participle: 'shot', french: ['tirer', 'marquer'] },
  { base: 'lose', past: 'lost', participle: 'lost', french: ['perdre'] },
  { base: 'sit', past: 'sat', participle: 'sat', french: ['s asseoir'] },
  { base: 'understand', past: 'understood', participle: 'understood', french: ['comprendre'] },
  { base: 'win', past: 'won', participle: 'won', french: ['gagner'] },
  { base: 'fight', past: 'fought', participle: 'fought', french: ['se battre', 'combattre'] },
  { base: 'think', past: 'thought', participle: 'thought', french: ['penser', 'reflechir'] },
  { base: 'teach', past: 'taught', participle: 'taught', french: ['enseigner'] },
  { base: 'sleep', past: 'slept', participle: 'slept', french: ['dormir'] },
  { base: 'mean', past: 'meant', participle: 'meant', french: ['signifier', 'vouloir dire'] },
  { base: 'leave', past: 'left', participle: 'left', french: ['quitter', 'laisser', 'partir'] },
  { base: 'catch', past: 'caught', participle: 'caught', french: ['attraper'] },
  { base: 'eat', past: 'ate', participle: 'eaten', french: ['manger'] },
  { base: 'beat', past: 'beat', participle: 'beaten', french: ['frapper', 'battre'] },
  { base: 'bite', past: 'bit', participle: 'bitten', french: ['mordre'] },
  { base: 'choose', past: 'chose', participle: 'chosen', french: ['choisir'] },
  { base: 'drive', past: 'drove', participle: 'driven', french: ['conduire'] },
  { base: 'fall', past: 'fell', participle: 'fallen', french: ['tomber'] },
  { base: 'forbid', past: 'forbade', participle: 'forbidden', french: ['interdire'] },
  { base: 'forget', past: 'forgot', participle: 'forgotten', french: ['oublier'] },
  { base: 'forgive', past: 'forgave', participle: 'forgiven', french: ['pardonner'] },
  { base: 'freeze', past: 'froze', participle: 'frozen', french: ['geler'] },
  { base: 'give', past: 'gave', participle: 'given', french: ['donner'] },
  { base: 'hide', past: 'hid', participle: 'hidden', french: ['cacher', 'se cacher'] },
  { base: 'speak', past: 'spoke', participle: 'spoken', french: ['parler'] },
  { base: 'steal', past: 'stole', participle: 'stolen', french: ['voler', 'derober'] },
  { base: 'ride', past: 'rode', participle: 'ridden', french: ['faire du cheval'] },
  { base: 'write', past: 'wrote', participle: 'written', french: ['ecrire'] },
  { base: 'begin', past: 'began', participle: 'begun', french: ['commencer'] },
  { base: 'drink', past: 'drank', participle: 'drunk', french: ['boire'] },
  { base: 'ring', past: 'rang', participle: 'rung', french: ['sonner'] },
  { base: 'sing', past: 'sang', participle: 'sung', french: ['chanter'] },
  { base: 'bear', past: 'bore', participle: 'born', french: ['supporter', 'mettre au monde'] },
  { base: 'swear', past: 'swore', participle: 'sworn', french: ['jurer'] },
  { base: 'tear', past: 'tore', participle: 'torn', french: ['dechirer'] },
  { base: 'wear', past: 'wore', participle: 'worn', french: ['porter des vetements'] },
  { base: 'draw', past: 'drew', participle: 'drawn', french: ['dessiner'] },
  { base: 'blow', past: 'blew', participle: 'blown', french: ['souffler'] },
  { base: 'fly', past: 'flew', participle: 'flown', french: ['voler', 'dans les airs'] },
  { base: 'grow', past: 'grew', participle: 'grown', french: ['grandir', 'pousser', 'cultiver'] },
  { base: 'know', past: 'knew', participle: 'known', french: ['savoir', 'connaitre'] },
  { base: 'throw', past: 'threw', participle: 'thrown', french: ['jeter', 'lancer'] },
];

function walkFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      out.push(...walkFiles(fullPath));
    } else {
      out.push(fullPath);
    }
  }
  return out;
}

function normalize(str) {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9/ ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function runOcr(filePath) {
  try {
    return execFileSync('tesseract', [filePath, 'stdout', '-l', 'eng'], {
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 10 * 1024 * 1024,
    });
  } catch {
    return '';
  }
}

function scoreVerbInText(verb, normalizedCorpus) {
  const forms = [verb.base, verb.past, verb.participle]
    .flatMap((v) => v.split('/'))
    .map((v) => normalize(v))
    .filter(Boolean);

  let score = 0;
  for (const form of forms) {
    if (normalizedCorpus.includes(` ${form} `)) {
      score += 1;
    }
  }
  return score;
}

function main() {
  if (!statSync(DOCS_DIR).isDirectory()) {
    throw new Error(`Missing docs directory: ${DOCS_DIR}`);
  }

  const files = walkFiles(DOCS_DIR);
  const chunks = [];

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (['.txt', '.md', '.csv'].includes(ext)) {
      chunks.push(readFileSync(file, 'utf-8'));
    }
    if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
      chunks.push(runOcr(file));
    }
  }

  const corpus = normalize(chunks.join('\n'));
  const paddedCorpus = ` ${corpus} `;
  const detected = KNOWN_VERBS.filter((verb) => scoreVerbInText(verb, paddedCorpus) >= 1);
  const useDetectedOnly = detected.length >= Math.floor(KNOWN_VERBS.length * 0.9);

  const verbs = (useDetectedOnly ? detected : KNOWN_VERBS).map((verb) => ({
    id: `${verb.base}__${verb.past}__${verb.participle}`.replace(/\W+/g, '_').toLowerCase(),
    base: verb.base,
    past: verb.past,
    participle: verb.participle,
    french: verb.french,
  }));

  mkdirSync(path.dirname(OUTPUT), { recursive: true });
  writeFileSync(
    OUTPUT,
    JSON.stringify(
      {
        scannedAt: new Date().toISOString(),
        sourceDirectory: 'docs',
        filesScanned: files.map((f) => path.relative(ROOT, f)),
        detectedVerbCount: detected.length,
        usedFallbackList: !useDetectedOnly,
        verbCount: verbs.length,
        verbs,
      },
      null,
      2,
    ),
  );

  console.log(`Generated ${path.relative(ROOT, OUTPUT)} with ${verbs.length} verbs`);
}

main();
