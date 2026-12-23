/* Karlo kit inspector — puts a fresh report into the newest assets/data without losing what another run saved meanwhile.
   node tests/kits/save-report.cjs <folder with kit-check.json and kit-check-history.json> */
const fs = require("fs"), path = require("path"), from = process.argv[2], to = path.join(__dirname, "../../assets/data"), read = f => { try{ return JSON.parse(fs.readFileSync(f, "utf8")); }catch(e){ return null; } };
const mine = read(path.join(from, "kit-check.json")), live = read(path.join(to, "kit-check.json")), hist = new Map();
if(!mine) throw new Error("no report in " + from);
if(!live || !live.at || live.at < mine.at) fs.writeFileSync(path.join(to, "kit-check.json"), JSON.stringify(mine, null, 1) + "\n");
[to, from].forEach(d => (read(path.join(d, "kit-check-history.json")) || []).forEach(x => hist.set(x.at, x)));
fs.writeFileSync(path.join(to, "kit-check-history.json"), JSON.stringify([...hist.values()].sort((a, b) => a.at < b.at ? -1 : 1).slice(-400)) + "\n");
