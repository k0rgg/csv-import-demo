"use strict";
// Values stay strings. Column order, quoting and line endings between records may differ.
function parseExport(text) {
  text = text.replace(/^\uFEFF/, "");
  if (text.includes("\0")) throw Error("Use a UTF-8 CSV, not a binary or UTF-16 file.");
  const rows = [];
  let row = [], field = "", quoted = false, ended = false, started = false;
  function push() {
    if (row.length >= 100) throw Error("Use at most 100 columns.");
    row.push(field);
    field = ""; ended = false;
  }
  for (let i = 0; i <= text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === undefined) throw Error("Unclosed quoted field in record " + (rows.length + 1) + ".");
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else { quoted = false; ended = true; }
    } else if (c === undefined || c === "\r" || c === "\n") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      if (!started) continue;
      push();
      if (rows.length && row.length !== rows[0].length)
        throw Error("Wrong column count in record " + (rows.length + 1) + " (header is record 1).");
      if (rows.length > 10000) throw Error("Use at most 10,000 data rows per file.");
      rows.push(row); row = []; started = false;
    } else {
      started = true;
      if (c === ",") push();
      else if (ended || (c === '"' && field)) throw Error("Unexpected text or quote in record " + (rows.length + 1) + ".");
      else if (c === '"') quoted = true;
      else field += c;
    }
  }
  const [headers, ...data] = rows;
  if (!headers || headers.length < 2) throw Error("Use at least two comma-separated columns with headers.");
  if (headers.some(h => !h.trim()) || new Set(headers).size !== headers.length)
    throw Error("Give each column a unique, nonempty header.");
  return {headers, data};
}

function alignExports(a, b) {
  const order = a.headers.map(h => b.headers.indexOf(h));
  if (order.includes(-1) || order.length !== b.headers.length)
    throw Error("Column names must match exactly. The order can differ.");
  return { headers: a.headers, sets: [a.data, b.data.map(row => order.map(i => row[i]))] };
}

// A separate what-if check. Keep the original text keys intact in the report.
function integerRisks(results) {
  const groups = new Map();
  for (const {key} of results) {
    const normalized = key.map(s => {
      if (!/^[0-9]+$/.test(s)) return s;
      const n = s.replace(/^0+(?=\d)/, "");
      return n.length < 10 || (n.length === 10 && n <= "2147483647") ? n : s;
    });
    const id = JSON.stringify(normalized);
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(key);
  }
  return Array.from(groups.values()).filter(group => group.length > 1);
}

function compareExports({headers, sets}, keyColumns) {
  if (!keyColumns.length) throw Error("Choose at least one column to match rows.");
  const groups = new Map();
  sets.forEach((rows, i) => rows.forEach((row, r) => {
    const key = keyColumns.map(col => row[col]);
    if (key.some(v => !v.trim())) throw Error("Blank key in file " + "AB"[i] + ", record " + (r + 2) + ". Choose another key or fix the file.");
    const id = JSON.stringify(key);
    if (!groups.has(id)) groups.set(id, {key, variants:new Map()});
    const g = groups.get(id);
    const version = JSON.stringify(row);
    if (!g.variants.has(version)) g.variants.set(version, {row, A:[], B:[]});
    g.variants.get(version)["AB"[i]].push(r + 2);
  }));
  const summary = {review:0, repeat:0, onlyA:0, onlyB:0};
  const results = [];
  for (const g of groups.values()) {
    const variants = Array.from(g.variants.values());
    const first = variants[0];
    const status = variants.length > 1 ? "review" :
      (first.A.length + first.B.length > 1 ? "repeat" : first.A.length ? "onlyA" : "onlyB");
    const differences = headers.filter((h, col) => variants.some(v => v.row[col] !== first.row[col]));
    summary[status]++;
    results.push({key:g.key, status, differences, variants});
  }
  return {headers, keyNames:keyColumns.map(i=>headers[i]), summary, results, integerRisks:integerRisks(results)};
}
export {parseExport, alignExports, compareExports};
