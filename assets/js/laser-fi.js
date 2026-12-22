/* laserkaiverrus-tampere.html — a Finnish-only page for search engines (its texts are in the HTML).
   The shared header, menu and footer are shown in Finnish here; the visitor's own language choice is kept. */
(() => {
  let own = null;
  try{ own = localStorage.getItem("lang"); localStorage.setItem("lang", "fi"); }catch(e){}
  KD.page({});
  try{ if(own === null) localStorage.removeItem("lang"); else localStorage.setItem("lang", own); }catch(e){}
})();
