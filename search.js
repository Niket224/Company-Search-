function normalize(value) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\bpvt\b/g, "private")
    .replace(/\bltd\b/g, "limited");
}
const compact = (value) => value.replaceAll(" ", "");
function indexCompanies(items) {
  return items.map((item) => ({
    ...item,
    id: compact(normalize(item.code)),
    names: [item.name, ...item.old].map(normalize),
  }));
}

// Optimal string alignment distance counts an adjacent swap as one typo.
function distance(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return Infinity;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i),
    older;
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(
        prev[j] + 1,
        row[j - 1] + 1,
        prev[j - 1] + Number(a[i - 1] !== b[j - 1]),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        row[j] = Math.min(row[j], older[j - 2] + 1);
      best = Math.min(best, row[j]);
    }
    if (best > limit) return Infinity;
    older = prev;
    prev = row;
  }
  return prev[b.length];
}
function nameScore(name, q, key) {
  const full = compact(name);
  if (full === key) return 0;
  if (name.startsWith(q)) return 2;
  if (name.includes(" " + q)) return 3;
  if (full.includes(key)) return 4;
  const words = name.split(" ");
  let penalty = 0;
  for (const part of q.split(" ")) {
    const limit = part.length >= 8 ? 2 : part.length >= 4 ? 1 : 0;
    let cost = Infinity;
    for (const word of words) {
      if (word.startsWith(part)) {
        cost = 0;
        break;
      }
      if (limit) cost = Math.min(cost, distance(part, word, limit));
    }
    if (cost > limit) return Infinity;
    penalty += cost;
  }
  return 5 + penalty;
}
function search(index, input = "", state = "", status = "") {
  if (input.length > 160) return [];
  const q = normalize(input),
    key = compact(q);
  if (!key && input.trim()) return [];
  const matches = [];
  for (const item of index) {
    if ((state && item.state !== state) || (status && item.status !== status))
      continue;
    let score = Infinity,
      alias = "";
    if (!key) score = 0;
    else if (item.id === key) score = -1;
    else if (item.id.includes(key) && /\d/.test(key)) score = 1;
    else if (
      key.length >= 6 &&
      /\d/.test(key) &&
      distance(key, key.length === 6 ? item.id.slice(-6) : item.id, 1) <= 1
    )
      score = 6;
    if (key && score > 0)
      item.names.forEach((name, i) => {
        const rank = nameScore(name, q, key) + (i ? 0.25 : 0);
        if (rank < score) {
          score = rank;
          alias = i ? item.old[i - 1] : "";
        }
      });
    if (Number.isFinite(score)) matches.push({ item, score, alias });
  }
  return matches.sort(
    (a, b) => a.score - b.score || a.item.name.localeCompare(b.item.name),
  );
}
if (typeof module !== "undefined")
  module.exports = { indexCompanies, search, distance };
