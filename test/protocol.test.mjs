import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

function talk(commands) {
  return new Promise((resolve, reject) => {
    const engine = spawn(process.execPath, [fileURLToPath(new URL('../dist/maia.mjs', import.meta.url))]);
    let out = '';
    engine.stdout.on('data', (d) => { out += d; });
    engine.on('error', reject);
    engine.on('close', () => resolve(out.trim().split('\n')));
    engine.stdin.end(`${commands.join('\n')}\n`);
  });
}
const shares = (lines) => lines.filter((l) => l.startsWith('info string policy ')).map((l) => Number(l.split(' ')[4]));

test('UCI-Begrüßung und Zug aus der Grundstellung', async () => {
  const lines = await talk(['uci', 'isready', 'setoption name UCI_Elo value 1000', 'position startpos', 'go']);
  assert.ok(lines.includes('uciok') && lines.includes('readyok'));
  assert.equal(shares(lines).length, 20);
  assert.ok(Math.abs(shares(lines).reduce((a, b) => a + b, 0) - 1) < 0.001);
  assert.match(lines.at(-1), /^bestmove (e2e4|d2d4)$/);
});

test('Schwarz, Umwandlung, Matt und ein kaputter Befehl', async () => {
  const lines = await talk(['position startpos moves e2e4', 'go', 'position fen 8/P6k/8/8/8/8/7K/8 w - - 0 1', 'go', 'position fen unsinn', 'position fen 7k/6Q1/6K1/8/8/8/8/8 b - - 0 1', 'go']);
  const best = lines.filter((l) => l.startsWith('bestmove'));
  assert.match(best[0], /^bestmove [a-h][78][a-h][56]$/);
  assert.equal(best[1], 'bestmove a7a8q');
  assert.equal(best[2], 'bestmove (none)');
  assert.ok(lines.some((l) => l.startsWith('info string error ')));
});
