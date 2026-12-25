/* Karlo_design — the student's cabinet settings (studio.html · «My workshop»).
   THE ONLY PLACE for these numbers: change them here, nothing else needs to change.
   - levels: the medallions in order; stars = works needed to fill that medallion
     (a medallion opens when every star of the one before it is lit).
   - price: the class piece and each extra 300×300 sheet of 3 mm plywood (used from stage 3: the parent's confirmation).
   - colors: the plywood base of each medallion (L1 turquoise, as asked). */
window.KD_STUDENT_CFG = {
  levels: [
    {id: "L1", stars: 7, base: "#2fa3a0"},
    {id: "L2", stars: 9, base: "#3f7fc4"},
    {id: "L3", stars: 11, base: "#5aa05a"},
    {id: "L4", stars: 13, base: "#b8574a"},
    {id: "L5", stars: 15, base: "#c9a23a"}
  ],
  /* the first level at which a piece may be added to «My works» (not named = 1). The master changes it in «Карло админ» →
     «Настройки» (site setting level:<kind>, wins over this); core/app.mjs NEED must be the same. */
  need: {tank: 5, park: 3},
  price: {base: 15, sheet: 2, currency: "€"},
  /* where the data lives in this browser (prototype). A server can replace KDStudent.store later (see kd-student.js). */
  storageKey: "kd_student_v1",
  /* the start of «My workshop» (Europe/Helsinki). Until then a new student may only look at the cabinet (the core refuses
     changes; core/app.mjs LAUNCH must be the same). The printed banner's gift (a star + a wooden medallion by post) is for
     registrations through its QR code (?src=banner) before this day ends. */
  launch: "2027-02-15T00:00:00+02:00"
};
/* prices changed by the master in «Карло админ» (Karlo Core /api/site, key «price») win over the numbers above */
(function(c){ try{ var p = window.KD && KD.site && KD.site.get("price"); if(p && typeof p === "object") ["base", "sheet"].forEach(function(k){ if(typeof p[k] === "number" && p[k] >= 0 && p[k] < 1000) c.price[k] = p[k]; }); }catch(e){} })(window.KD_STUDENT_CFG);
