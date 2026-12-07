#!/usr/bin/env python3
"""Ask a Gemini image model to redraw one element of a photo.

Usage:
  python3 scripts/gemini_image.py --photo source/farm_example.jpg \
      --prompt-file prompts/farmer_silhouette.txt --out generated/farmer_silhouette.png
  python3 scripts/gemini_image.py --list-models

The key is read only from the environment variable GEMINI_API_KEY.
It is sent in a request header and is never printed, logged or written to a file.
"""
import argparse
import base64
import json
import mimetypes
import os
import sys
import urllib.error
import urllib.request

API = "https://generativelanguage.googleapis.com/v1beta"
DEFAULT_MODEL = os.environ.get("GEMINI_IMAGE_MODEL", "gemini-2.5-flash-image")


def key():
    k = os.environ.get("GEMINI_API_KEY", "").strip()
    if not k:
        sys.exit("GEMINI_API_KEY is not set in this session (start a new session after adding it).")
    return k


def call(url, body=None):
    req = urllib.request.Request(url, data=None if body is None else json.dumps(body).encode(),
                                 headers={"x-goog-api-key": key(), "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        msg = e.read().decode(errors="replace")[:600]
        sys.exit(f"Gemini HTTP {e.code}: {msg}")


def list_models():
    data = call(f"{API}/models?pageSize=200")
    for m in data.get("models", []):
        if "image" in m["name"]:
            print(m["name"], "|", ",".join(m.get("supportedGenerationMethods", [])))


def generate(photo, prompt, out, model):
    mime = mimetypes.guess_type(photo)[0] or "image/jpeg"
    img = base64.b64encode(open(photo, "rb").read()).decode()
    body = {
        "contents": [{"parts": [{"text": prompt}, {"inline_data": {"mime_type": mime, "data": img}}]}],
        "generationConfig": {"responseModalities": ["TEXT", "IMAGE"]},
    }
    data = call(f"{API}/models/{model}:generateContent", body)
    saved = 0
    for cand in data.get("candidates", []):
        for part in cand.get("content", {}).get("parts", []):
            blob = part.get("inline_data") or part.get("inlineData")
            if blob:
                name = out if saved == 0 else out.replace(".png", f"_{saved}.png")
                os.makedirs(os.path.dirname(name) or ".", exist_ok=True)
                open(name, "wb").write(base64.b64decode(blob["data"]))
                print("saved", name)
                saved += 1
            elif part.get("text"):
                print("model says:", part["text"][:400])
    if not saved:
        sys.exit("no image in the answer: " + json.dumps(data.get("promptFeedback", {}))[:400])


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--photo")
    ap.add_argument("--prompt-file")
    ap.add_argument("--out")
    ap.add_argument("--model", default=DEFAULT_MODEL)
    ap.add_argument("--list-models", action="store_true")
    a = ap.parse_args()
    if a.list_models:
        list_models()
    else:
        generate(a.photo, open(a.prompt_file, encoding="utf-8").read(), a.out, a.model)
