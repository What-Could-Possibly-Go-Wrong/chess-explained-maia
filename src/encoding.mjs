// Übersetzt zwischen Schachstellung und Maia-3: 64 mal 12 Eingaben hinein, ein Wert je Zug heraus.
export const MOVES = 4352;
export const ELO_MIN = 600;
export const ELO_MAX = 2600;
const PIECES = 'PNBRQKpnbrqk';
const PROMOTIONS = 'qrbn';

const square = (s) => (s.charCodeAt(0) - 97) + 8 * (Number(s[1]) - 1);
/** Maia sieht das Brett immer von der Seite, die am Zug ist. Bei Schwarz wird es gespiegelt. */
const mirror = (s) => s[0] + (9 - Number(s[1]));

export function encode(fen) {
  const [board, turn] = fen.split(' ');
  const black = turn === 'b';
  const out = new Float32Array(64 * 12);
  board.split('/').forEach((row, i) => {
    let file = 0;
    for (const c of row) {
      if (c >= '1' && c <= '8') { file += Number(c); continue; }
      const rank = black ? i : 7 - i;
      const piece = black ? (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()) : c;
      out[(rank * 8 + file) * 12 + PIECES.indexOf(piece)] = 1;
      file++;
    }
  });
  return out;
}

/** Platz eines Zuges in Maias Ausgabe: erst alle 64 mal 64 Feldpaare, dann die Umwandlungen je Linie. */
export function moveIndex(uci, black) {
  const from = black ? mirror(uci.slice(0, 2)) : uci.slice(0, 2);
  const to = black ? mirror(uci.slice(2, 4)) : uci.slice(2, 4);
  if (!uci[4]) return square(from) * 64 + square(to);
  return 4096 + (from.charCodeAt(0) - 97) * 32 + (to.charCodeAt(0) - 97) * 4 + PROMOTIONS.indexOf(uci[4]);
}

/** Wahrscheinlichkeit je legalem Zug (UCI), der häufigste zuerst. */
export function policy(logits, legal, black) {
  if (!legal.length) return [];
  const all = legal.map((uci) => ({ uci, l: logits[moveIndex(uci, black)] }));
  const top = Math.max(...all.map((m) => m.l));
  const sum = all.reduce((n, m) => n + Math.exp(m.l - top), 0);
  return all.map(({ uci, l }) => ({ uci, p: Math.exp(l - top) / sum })).sort((a, b) => b.p - a.p);
}
