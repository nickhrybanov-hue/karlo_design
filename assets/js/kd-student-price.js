/* Karlo_design — the cost of a student's work (studio.html · «My workshop»), pure calculation.
   The numbers come ONLY from KD_STUDENT_CFG.price (kd-student-config.js):
     cost = base (the class piece, one 300×300 sheet included) + max(0, sheets − 1) × sheet
   e.g. 1 sheet → 15 €, 3 sheets → 15 + 2 × 2 = 19 €.
   Prices are hidden from visitors on the site (CLAUDE.md): this is shown only to the PARENT
   (kd-student-parent.js: the message card and «Parental control»). */
(() => {
"use strict";
const P = () => (window.KD_STUDENT_CFG && KD_STUDENT_CFG.price) || {base:15, sheet:2, currency:"€"};
/* cents, so 1.80 × 3 never turns into 5.3999… */
const c = x => Math.round(Number(x) * 100);
function cost(sheets){
  const p = P(), n = Math.max(1, Math.round(Number(sheets) || 1)), extra = Math.max(0, n - 1);
  const extraCost = c(p.sheet) * extra / 100, total = (c(p.base) + c(p.sheet) * extra) / 100;
  return {sheets:n, base:p.base, included:1, extraSheets:extra, sheet:p.sheet, extraCost, total, currency:p.currency || "€"};
}
/* «19 €», «1,80 €» — the number in the reader's language */
function money(x, lang){
  const l = {uk:"uk-UA", ru:"ru-RU", fi:"fi-FI"}[lang || (window.KD && KD.lang) || "en"] || "en-GB";
  const v = Number(x) || 0;
  let s; try{ s = new Intl.NumberFormat(l, {minimumFractionDigits:v % 1 ? 2 : 0, maximumFractionDigits:2}).format(v); }catch(e){ s = String(v); }
  return s + " " + (P().currency || "€");
}
window.KDStudentPrice = {cost, money};
})();
