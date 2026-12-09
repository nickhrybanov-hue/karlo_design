/* Karlo_design — the design search's AI runs here, off the page's thread: WebLLM (Apache-2.0) from the jsDelivr CDN,
   the model from Hugging Face (mlc-ai), both cached by the browser after the first time. Started by design-ai.js. */
import {WebWorkerMLCEngineHandler} from "https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/+esm";
const handler = new WebWorkerMLCEngineHandler();
self.onmessage = m => handler.onmessage(m);
