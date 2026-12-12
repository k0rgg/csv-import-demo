import {parseExport, alignExports, compareExports} from "./compare-csv.js?v=2";
const samples = ["order_id,line_id,pickup_date,sku,quantity,status\nB01,1,2026-12-12,lemon-tart,3,confirmed\nB01,2,2026-12-12,seeded-loaf,2,confirmed\nB02,1,2026-12-12,lemon-tart,2,confirmed\nB02,1,2026-12-12,lemon-tart,2,confirmed\nB03,1,2026-12-12,lemon-tart,9,cancelled\nB04,1,2026-12-13,seeded-loaf,4,confirmed\n","line_id,order_id,sku,quantity,status,pickup_date\n1,B01,lemon-tart,8,confirmed,2026-12-12\n1,B04,seeded-loaf,4,confirmed,2026-12-13\n1,0001,seeded-loaf,2,confirmed,2026-12-13\n1,1,seeded-loaf,2,confirmed,2026-12-13\n"];
const el = id => document.getElementById(id);
const labels = {review:"Review", repeat:"Exact repeat", onlyA:"A single", onlyB:"B single"};
let input, report, revision = 0;
function reset(clearFiles) {
  revision++;
  input = undefined;
  el("choice").hidden = true;
  el("keys").replaceChildren();
  el("state").textContent = "";
  if (clearFiles) for(const key of ["a","b"]) el(key).value = "";
  hideReport();
}
function hideReport() {
  report = undefined;
  el("report").hidden = true;
  el("rows").replaceChildren();
  el("counts").replaceChildren();
  el("headline").textContent = "";
  if (el("cast")) {
    el("cast").hidden = true;
    el("castExample").textContent = "";
    el("castCount").textContent = "";
  }
  el("error").textContent = "";
}
function configure(exports, demo) {
  const [a,b] = exports.map((text,i) => {
    try { return parseExport(text); } catch(e) { throw Error("File " + "AB"[i] + " · " + e.message); }
  });
  input = alignExports(a,b);
  el("state").textContent = (demo ? "Sample · " : "") + "A has " + a.data.length + " rows, B has " + b.data.length;
  input.headers.forEach((h,i) => {
    const label = document.createElement("label"), box = document.createElement("input");
    box.type = "checkbox"; box.value = String(i);
    box.checked = demo && ["order_id","line_id"].includes(h);
    label.append(box, " " + h); el("keys").append(label);
  });
  el("choice").hidden = false;
  if(demo) run();
}
async function loadFiles() {
  reset(false);
  const current = revision;
  const files = [el("a").files[0],el("b").files[0]];
  if (!files.every(Boolean)) { el("state").textContent = "Choose both files to continue."; return; }
  try {
    if (files.some(f=>f.size>2000000)) throw Error("File too large. Each CSV must be 2 MB or smaller.");
    const data = await Promise.all(files.map(async f => new TextDecoder("utf-8",{fatal:true}).decode(await f.arrayBuffer())));
    if(current === revision) configure(data,false);
  } catch(e) {
    if(current === revision) el("error").textContent = e instanceof TypeError ? "Save both files as UTF-8 CSV." : e.message;
  }
}
function run() {
  hideReport();
  try {
    const columns = Array.from(el("keys").querySelectorAll("input:checked"),e=>Number(e.value));
    report = compareExports(input,columns);
    el("headline").textContent = (input.sets[0].length + input.sets[1].length) + " rows · " + report.results.length + " distinct keys";
    for(const [key,label] of Object.entries(labels)) {
      const box = document.createElement("div"), n = document.createElement("b");
      n.textContent = report.summary[key]; box.append(n,label); el("counts").append(box);
    }
    el("view").value = "all";
    if (el("cast") && report.integerRisks.length) {
      const n = report.integerRisks.length;
      el("castCount").textContent = n === 1 ? "1 possible integer key collision" : n + " possible integer key collisions";
      const pair = report.integerRisks[0].slice(0,2);
      const index = pair[0].findIndex((s,i) => s !== pair[1][i]);
      const [a,b] = pair.map(k => short(JSON.stringify(k[index])));
      el("castExample").textContent = "In " + short(report.keyNames[index]) + ", " + a + " and " + b +
        " would both become " + Number(pair[0][index]) + ".";
      el("cast").hidden = false;
    }
    el("report").hidden = false;
    draw();
    el("report").scrollIntoView({block:"start"});
  } catch(e) { el("error").textContent = e.message; }
}
function short(s) { return s.length>110 ? s.slice(0,107)+"…" : s; }
function list(records,letter) {
  return !records.length ? "" : letter + " " + records.slice(0,6).join(", ") + (records.length>6?" …":"");
}
function draw() {
  el("rows").replaceChildren();
  const view = el("view").value;
  const ordered = Object.keys(labels).filter(s=>view==="all"||s===view).flatMap(s=>report.results.filter(r=>r.status===s));
  for (const r of ordered.slice(0,50)) {
    const tr = el("rows").insertRow();
    tr.insertCell().textContent = labels[r.status];
    tr.insertCell().textContent = short(JSON.stringify(r.key));
    const lines = r.variants.slice(0,6).map(v=>{
      const loc = [list(v.A,"A"), list(v.B,"B")].filter(Boolean).join(" · ");
      const changed = r.differences.slice(0,5).map(h => short(h) + " = " + short(JSON.stringify(v.row[report.headers.indexOf(h)])));
      return [loc,...changed,r.differences.length>5?"…":""].filter(Boolean).join(" / ");
    });
    if(r.variants.length>6) lines.push("…");
    tr.insertCell().textContent = lines.join("\n");
  }
  el("limit").textContent = ordered.length ? "Showing " + Math.min(50,ordered.length) + " of " + ordered.length + " keys. Long entries are abbreviated. Save JSON for full details." : "No matches for this filter.";
}
el("save").onclick = () => {
  if(!report) return;
  const link = document.createElement("a");
  link.download = "csv-key-report.json";
  link.href = URL.createObjectURL(new Blob([JSON.stringify(report)], {type:"application/json"}));
  link.click(); setTimeout(()=>URL.revokeObjectURL(link.href), 1500);
};
el("example").onclick = () => { reset(true); configure(samples,true); };
el("clear").onclick = () => reset(true);
el("a").onchange = el("b").onchange = loadFiles;
el("run").onclick = run;
el("view").onchange = draw;
el("keys").onchange = hideReport;
window.addEventListener("pagehide",()=>reset(true));
