// Maia-3 als eigenständige Schach-Engine. Spricht UCI über Standardeingabe und Standardausgabe.
// Nach `go` steht je legalem Zug eine Zeile `info string policy <zug> <anteil>`, dann `bestmove`.
import { Chess } from 'chess.js';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import * as ort from 'onnxruntime-web/wasm';
import { ELO_MAX, ELO_MIN, encode, MOVES, policy } from './encoding.mjs';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const here = new URL('./', import.meta.url);
const send = (line) => process.stdout.write(`${line}\n`);

// Node kann file:-Adressen nicht per fetch laden, darum geht der WebAssembly-Teil direkt als Bytes hinein.
ort.env.wasm.wasmPaths = { mjs: new URL('ort-wasm-simd-threaded.mjs', here).href };
ort.env.wasm.wasmBinary = readFileSync(new URL('ort-wasm-simd-threaded.wasm', here));
// Ein Kern reicht. Mit mehreren lädt ONNX Runtime unter Node seine Helfer nicht.
ort.env.wasm.numThreads = 1;

let session = null;
const load = () => (session ??= ort.InferenceSession.create(readFileSync(new URL('maia3.onnx', here)), { graphOptimizationLevel: 'basic' }));

let elo = 1500;
let chess = new Chess(START);

function position(words) {
  const at = words.indexOf('moves');
  const head = at < 0 ? words : words.slice(0, at);
  const next = new Chess(head[0] === 'fen' ? head.slice(1).join(' ') : START);
  for (const uci of at < 0 ? [] : words.slice(at + 1)) next.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  chess = next;
}

async function go() {
  const fen = chess.fen();
  const legal = chess.moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? ''));
  if (!legal.length) return send('bestmove (none)');
  const model = await load();
  const rating = () => new ort.Tensor('float32', Float32Array.of(elo), [1]);
  const out = await model.run({ tokens: new ort.Tensor('float32', encode(fen), [1, 64, 12]), elo_self: rating(), elo_oppo: rating() });
  const moves = policy(out.logits_move.data.slice(0, MOVES), legal, chess.turn() === 'b');
  for (const m of moves) send(`info string policy ${m.uci} ${m.p.toFixed(6)}`);
  send(`bestmove ${moves[0].uci}`);
}

async function handle(line) {
  const [command, ...words] = line.trim().split(/\s+/);
  switch (command) {
    case 'uci':
      send('id name Maia-3');
      send('id author CSSLab, University of Toronto');
      send(`option name UCI_Elo type spin default 1500 min ${ELO_MIN} max ${ELO_MAX}`);
      return send('uciok');
    case 'isready':
      await load();
      return send('readyok');
    case 'setoption': {
      const found = /^name UCI_Elo value (\d+)$/i.exec(words.join(' '));
      if (found) elo = Math.min(ELO_MAX, Math.max(ELO_MIN, Number(found[1])));
      return;
    }
    case 'ucinewgame': chess = new Chess(START); return;
    case 'position': return position(words);
    case 'go': return go();
    case 'quit': process.exit(0);
  }
}

// Befehle laufen nacheinander. Ein fehlerhafter Befehl beendet das Programm nicht.
let queue = Promise.resolve();
createInterface({ input: process.stdin }).on('line', (line) => {
  queue = queue.then(() => handle(line)).catch((e) => send(`info string error ${String(e?.message ?? e).replace(/\s+/g, ' ')}`));
}).on('close', () => queue.then(() => process.exit(0)));
