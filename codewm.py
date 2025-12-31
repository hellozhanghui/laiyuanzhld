#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
codewm.py — Minimal code watermark embed/verify tool (password-bound, invisible)

Usage:
  Embed:
    python codewm.py embed --password "your-pass" path/to/file1.py path/to/file2.js ...

  Verify (single file):
    python codewm.py verify --password "your-pass" path/to/file1.py

Notes:
  - Supported line-comment prefixes by extension:
      .py/.rb/.sh/.bash/.zsh -> "#"
      .js/.ts/.tsx/.jsx/.java/.c/.cc/.cpp/.h/.hpp/.go/.kt/.rs -> "//"
      .toml/.ini/.conf/.cfg -> "#"
      .sql -> "--"
  - Unknown extensions are skipped by default (use --force-prefix to override).
"""

import argparse
import base64
import binascii
import hashlib
import hmac
import os
import sys
from typing import Optional, Tuple

# Zero-width alphabet (binary channel + sentinel)
ZW0 = "\u200B"  # zero-width space => bit 0
ZW1 = "\u200C"  # zero-width non-joiner => bit 1
ZWS = "\u200D"  # zero-width joiner => sentinel marker

# Versioning
VERSION = 1

# Comment prefix map
COMMENT_PREFIX_BY_EXT = {
    # hash style
    ".py": "#", ".rb": "#", ".sh": "#", ".bash": "#", ".zsh": "#",
    ".toml": "#", ".ini": "#", ".conf": "#", ".cfg": "#",
    # sql
    ".sql": "--",
    # slash-slash style
    ".js": "//", ".ts": "//", ".tsx": "//", ".jsx": "//",
    ".java": "//", ".c": "//", ".cc": "//", ".cpp": "//", ".h": "//", ".hpp": "//",
    ".go": "//", ".kt": "//", ".rs": "//",
}

# Watermark comment line is:  <prefix><space><invisible_payload>\n
# We detect by presence of triple sentinel ZWS*3 after the prefix.

def derive_key(password: str, salt: bytes, dklen: int = 32, rounds: int = 100_000) -> bytes:
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, rounds, dklen=dklen)

def hmac_tag(key: bytes, data: bytes, outlen: int = 16) -> bytes:
    mac = hmac.new(key, data, hashlib.sha256).digest()
    return mac[:outlen]

def crc32(data: bytes) -> bytes:
    c = binascii.crc32(data) & 0xFFFFFFFF
    return c.to_bytes(4, "big")

def try_guess_prefix(filepath: str) -> Optional[str]:
    _, ext = os.path.splitext(filepath.lower())
    return COMMENT_PREFIX_BY_EXT.get(ext)

def make_payload(password: str, code_bytes: bytes) -> bytes:
    salt = os.urandom(16)
    key = derive_key(password, salt)
    tag = hmac_tag(key, hashlib.sha256(code_bytes).digest(), outlen=16)
    # payload layout: [ver(1)][salt(16)][tag(16)][crc(4 over ver+salt+tag)]
    body = bytes([VERSION]) + salt + tag
    chk = crc32(body)
    return body + chk

def bits_from_bytes(b: bytes) -> str:
    return "".join(f"{byte:08b}" for byte in b)

def bytes_from_bits(bits: str) -> bytes:
    if len(bits) % 8 != 0:
        raise ValueError("bit length not multiple of 8")
    out = bytearray()
    for i in range(0, len(bits), 8):
        out.append(int(bits[i:i+8], 2))
    return bytes(out)

def encode_zw(bits: str, repeat: int = 3) -> str:
    # repeat each bit N times for robustness
    rep = "".join(ch * repeat for ch in bits)
    return rep.replace("0", ZW0).replace("1", ZW1)

def decode_zw(zw: str, repeat: int = 3) -> str:
    # map zero-width back to bits
    raw = zw.replace(ZW0, "0").replace(ZW1, "1")
    if len(raw) % repeat != 0:
        raise ValueError("invalid zero-width length")
    bits = []
    for i in range(0, len(raw), repeat):
        chunk = raw[i:i+repeat]
        # majority vote
        ones = chunk.count("1")
        bit = "1" if ones > (repeat // 2) else "0"
        bits.append(bit)
    return "".join(bits)

def build_invisible_line(payload: bytes, repeat: int = 3) -> str:
    # sentinel (3x ZWS) + bitstream
    header = ZWS * 3
    bits = bits_from_bytes(payload)
    return header + encode_zw(bits, repeat=repeat)

def find_wm_line(lines: list[str], prefix: str) -> Optional[int]:
    # Find the last line that starts with "<prefix><space>" and contains ZWS*3 after it
    search = prefix + " " + (ZWS * 3)
    for i in range(len(lines) - 1, -1, -1):
        if lines[i].startswith(search):
            return i
    return None

def strip_wm_and_get_payload(text: str, prefix: str) -> Tuple[str, Optional[str]]:
    lines = text.splitlines(keepends=True)
    idx = find_wm_line(lines, prefix)
    if idx is None:
        return text, None
    # Extract zw payload (strip the "<prefix><space>")
    line = lines[idx]
    zw = line[len(prefix) + 1:].rstrip("\r\n")
    # Remove and reconstruct code without wm
    del lines[idx]
    return "".join(lines), zw

def parse_payload_from_zw(zw: str, repeat: int = 3) -> bytes:
    if not zw.startswith(ZWS * 3):
        raise ValueError("Missing sentinel")
    data_part = zw[3:]
    bits = decode_zw(data_part, repeat=repeat)
    b = bytes_from_bits(bits)
    if len(b) < 1 + 16 + 16 + 4:
        raise ValueError("Payload too short")
    body, chk = b[:-4], b[-4:]
    if crc32(body) != chk:
        raise ValueError("CRC mismatch")
    ver = body[0]
    if ver != VERSION:
        raise ValueError(f"Unsupported version: {ver}")
    return b  # ver+salt+tag+crc

def embed_file(path: str, password: str, force_prefix: Optional[str] = None, repeat: int = 3) -> bool:
    prefix = force_prefix or try_guess_prefix(path)
    if not prefix:
        return False
    try:
        with open(path, "r", encoding="utf-8") as f:
            orig = f.read()
    except Exception as e:
        print(f"[skip] {path}: cannot read as utf-8 ({e})")
        return False

    code_wo_wm, _existing = strip_wm_and_get_payload(orig, prefix)
    payload = make_payload(password, code_wo_wm.encode("utf-8"))
    inv_line = prefix + " " + build_invisible_line(payload, repeat=repeat) + "\n"

    # ensure trailing newline before we append, unless file empty or last already newline-kept
    if len(code_wo_wm) > 0 and not code_wo_wm.endswith(("\n", "\r")):
        code_wo_wm += "\n"
    new_text = code_wo_wm + inv_line

    try:
        with open(path, "w", encoding="utf-8", newline="") as f:
            f.write(new_text)
        print(f"[ok] embedded watermark: {path}")
        return True
    except Exception as e:
        print(f"[fail] {path}: {e}")
        return False

def verify_file(path: str, password: str, force_prefix: Optional[str] = None, repeat: int = 3) -> Tuple[bool, str]:
    prefix = force_prefix or try_guess_prefix(path)
    if not prefix:
        return False, "unsupported file extension (no comment prefix)"
    try:
        with open(path, "r", encoding="utf-8") as f:
            text = f.read()
    except Exception as e:
        return False, f"cannot read as utf-8: {e}"

    code_wo_wm, zw = strip_wm_and_get_payload(text, prefix)
    if zw is None:
        return False, "no watermark found"
    try:
        payload = parse_payload_from_zw(zw, repeat=repeat)
    except Exception as e:
        return False, f"payload parse error: {e}"

    body = payload[:-4]
    ver = body[0]
    salt = body[1:17]
    tag = body[17:33]

    key = derive_key(password, salt)
    expected = hmac_tag(key, hashlib.sha256(code_wo_wm.encode("utf-8")).digest(), outlen=16)
    if hmac.compare_digest(expected, tag):
        return True, f"match (version={ver})"
    else:
        return False, "mismatch (password or code changed)"

def walk_files(paths: list[str]) -> list[str]:
    out = []
    for p in paths:
        if os.path.isdir(p):
            for root, _, files in os.walk(p):
                for fn in files:
                    out.append(os.path.join(root, fn))
        else:
            out.append(p)
    return out

def main():
    ap = argparse.ArgumentParser(description="Password-bound invisible code watermark")
    sub = ap.add_subparsers(dest="cmd", required=True)

    ap_e = sub.add_parser("embed", help="embed watermark")
    ap_e.add_argument("--password", required=True)
    ap_e.add_argument("--force-prefix", help="override comment prefix, e.g. '#', '//', '--'")
    ap_e.add_argument("--repeat", type=int, default=3, help="bit repetition for robustness")
    ap_e.add_argument("paths", nargs="+", help="files or directories")

    ap_v = sub.add_parser("verify", help="verify watermark")
    ap_v.add_argument("--password", required=True)
    ap_v.add_argument("--force-prefix", help="override comment prefix, e.g. '#', '//', '--'")
    ap_v.add_argument("--repeat", type=int, default=3)
    ap_v.add_argument("path", help="single file")

    args = ap.parse_args()

    if args.cmd == "embed":
        files = walk_files(args.paths)
        any_ok = False
        for f in files:
            ok = embed_file(f, args.password, force_prefix=args.force_prefix, repeat=args.repeat)
            any_ok = any_ok or ok
        sys.exit(0 if any_ok else 2)

    elif args.cmd == "verify":
        ok, msg = verify_file(args.path, args.password, force_prefix=args.force_prefix, repeat=args.repeat)
        print(f"[verify] {args.path}: {msg}")
        sys.exit(0 if ok else 1)

if __name__ == "__main__":
    main()