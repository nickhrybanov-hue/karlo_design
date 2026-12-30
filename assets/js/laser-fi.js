/* Pages for the search in one language (Finnish ones and the gift guides of tools/seo): their texts are in the HTML.
   The shared header, menu and footer are shown in the language of the page; the visitor's own language choice is kept. */
(() => {
  let own = null;
  try{ own = localStorage.getItem("lang"); localStorage.setItem("lang", document.documentElement.lang || "fi"); }catch(e){}
  KD.page({});
  try{ if(own === null) localStorage.removeItem("lang"); else localStorage.setItem("lang", own); }catch(e){}
})();
