"""Run with python verify_api.py. Uses only the Python standard library."""
import base64
import json
import random
import struct
import sys
import zlib
from pathlib import Path
from urllib import request, error

ENV = Path(__file__).with_name(".env")
# The service address stays in .env with the key, so neither is published.
URL = next((s.partition("=")[2].strip() for s in (ENV.read_text(encoding="utf-8-sig").splitlines() if ENV.exists() else [])
            if s.startswith("FYP_API_URL=")), "")
MODEL = "gpt-6-luna"
EFFORT = "medium"


class NoRedirect(request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def image_test():
    # Encode four coloured bars as a PNG without external libraries.
    colours = {"RED": "ff0000", "BLUE": "0000ff", "GREEN": "00aa00",
               "YELLOW": "ffff00", "BLACK": "000000", "PURPLE": "800080"}
    order = random.sample(list(colours), 4)
    gap = b"\xff" * (12 * 3)
    row = b"\x00" + b"".join(gap + bytes.fromhex(colours[c]) * 104 + gap for c in order)

    def chunk(tag, data):
        return (struct.pack(">I", len(data)) + tag + data
                + struct.pack(">I", zlib.crc32(tag + data)))

    png = (b"\x89PNG\r\n\x1a\n"
           + chunk(b"IHDR", struct.pack(">IIBBBBB", 512, 256, 8, 2, 0, 0, 0))
           + chunk(b"IDAT", zlib.compress(row * 256)) + chunk(b"IEND", b""))
    prompt = ("Read the four vertical bars from left to right, ignoring white gaps. "
              "Check each position before answering. Reply only with "
              "four space-separated colour names chosen from " + ", ".join(colours))
    return [{"type": "input_text", "text": prompt},
            {"type": "input_image", "image_url": "data:image/png;base64,"
             + base64.b64encode(png).decode()}], " ".join(order)


def check(key, label, content, expected):
    payload = {"model": MODEL, "reasoning": {"effort": EFFORT}, "store": False,
               "max_output_tokens": 2048,
               "input": [{"role": "user", "content": content}]}
    req = request.Request(URL, json.dumps(payload).encode(), headers={
        "Authorization": "Bearer " + key, "Content-Type": "application/json",
        "x-openai-actor-authorization": "local-image-extension"})
    print(f"{label} | expected {expected}", flush=True)
    try:
        with request.build_opener(NoRedirect()).open(req, timeout=90) as response:
            data = json.load(response)
            print(f"HTTP {response.status}")
        answer = data.get("output_text") or "".join(
            part["text"] for item in data.get("output", [])
            for part in item.get("content", []) if part.get("type") == "output_text")
        details = (data.get("usage") or {}).get("output_tokens_details") or {}
        tokens = details.get("reasoning_tokens")
        print("Reasoning tokens reported:", tokens if tokens is not None else "unknown")
        ok = (data.get("status", "completed") == "completed" and not data.get("error")
              and " ".join(answer.upper().replace(",", " ").split()) == expected)
        print("PASS" if ok else "FAIL", "| received", repr(answer[:80]))
        return ok
    except error.HTTPError as exc:
        print("FAIL | HTTP", exc.code)
    except (OSError, ValueError, TypeError, KeyError, AttributeError) as exc:
        print("FAIL |", type(exc).__name__)
    return False


def main():
    try:
        lines = Path(__file__).with_name(".env").read_text(encoding="utf-8-sig").splitlines()
    except (OSError, UnicodeError):
        sys.exit("Cannot read .env beside verify_api.py")
    key = next((s.partition("=")[2].strip() for s in lines if s.startswith("FYP_API_KEY=")), "")
    if not key or not key.isascii() or not key.isprintable() or " " in key:
        sys.exit("Set FYP_API_KEY in .env")
    print(MODEL, "| reasoning effort requested:", EFFORT)
    a, b = random.randint(100, 999), random.randint(100, 999)
    text_ok = check(key, "Text", f"Calculate {a} times {b}. Reply only with digits.", str(a*b))
    image_ok = check(key, "Image", *image_test())
    return 0 if text_ok and image_ok else 1


if __name__ == "__main__":
    sys.exit(main())
