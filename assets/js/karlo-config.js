/* KARLO AI — public settings of the chat (not secret).
   api: the address of the Cloudflare Worker after it is deployed, e.g. "https://karlo-ai.<account>.workers.dev".
   While it is empty the chat works in an honest offline mode: it offers to write to the master on WhatsApp. */
window.KARLO_CFG = {
  api: "",
  whatsapp: "358415778406",
  privacy: "privacy.html#karlo"
};
