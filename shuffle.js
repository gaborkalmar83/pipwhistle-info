// The Pipwhistle shuffle, written from docs/FAIR-DEAL.md and not from the app's own code.
async function sha256(text) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return new DataView(bytes);
}
async function sha256Hex(text) {
  const v = await sha256(text);
  let out = "";
  for (let i = 0; i < 32; i++) out += v.getUint8(i).toString(16).padStart(2, "0");
  return out;
}
async function shuffle(lockedText, cut, startingDoubleIsPlaced) {
  const m = /^PW1-(6|9|12)-([2-4])-(\d+)-([0-9a-f]+)$/.exec(lockedText.trim());
  if (!m) throw new Error("This does not look like a locked text from Pipwhistle.");
  const max = Number(m[1]), players = Number(m[2]), round = Number(m[3]), start = max - round + 1;
  const tiles = [];
  for (let a = 0; a <= max; a++) for (let b = a; b <= max; b++)
    if (!(startingDoubleIsPlaced && a === start && b === start)) tiles.push([a, b]);
  const key = await sha256Hex(lockedText.trim() + "|" + cut);
  let numbers = [], block = 0;
  async function below(n) {
    const limit = 2 ** 32 - (2 ** 32 % n);
    for (;;) {
      if (!numbers.length) {
        const v = await sha256(key + ":" + block++);
        for (let i = 0; i < 8; i++) numbers.push(v.getUint32(i * 4));
      }
      const x = numbers.shift();
      if (x < limit) return x % n;
    }
  }
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = await below(i + 1);
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return { max, players, round, start, tiles, code: await sha256Hex(lockedText.trim()) };
}
if (typeof module !== "undefined") module.exports = { shuffle, sha256Hex };
