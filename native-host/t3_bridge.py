#!/usr/bin/env python3
"""Native messaging host: reçoit {project, prompt, title} et démarre un thread T3 Code."""
import json
import os
import struct
import subprocess
import sys

T3 = os.path.expanduser("~/.t3/bin/t3")


def read_message():
    raw = sys.stdin.buffer.read(4)
    if len(raw) < 4:
        sys.exit(0)
    (length,) = struct.unpack("<I", raw)
    return json.loads(sys.stdin.buffer.read(length))


def send_message(obj):
    data = json.dumps(obj).encode()
    sys.stdout.buffer.write(struct.pack("<I", len(data)) + data)
    sys.stdout.buffer.flush()


def main():
    msg = read_message()
    project = os.path.expanduser(msg.get("project") or "~/T3 Web")
    prompt = msg.get("prompt") or ""
    if not prompt:
        return send_message({"ok": False, "error": "Prompt vide"})

    # Le prompt passe par stdin ("-") : pas de souci d'échappement ni d'argument commençant par "-".
    cmd = [T3, "thread", "start", project, "-", "--json"]
    title = (msg.get("title") or "").strip()
    cmd += ["--title", f"Résumé : {title[:80]}"] if title else ["--generate-title"]

    try:
        res = subprocess.run(cmd, input=prompt, capture_output=True, text=True, timeout=30)
    except Exception as e:  # t3 absent, timeout…
        return send_message({"ok": False, "error": str(e)})

    if res.returncode != 0:
        return send_message({"ok": False, "error": (res.stderr or res.stdout).strip()[-500:]})

    # Ramène T3 Code au premier plan.
    subprocess.run([T3, "app", project], capture_output=True, timeout=15)
    send_message({"ok": True, "output": res.stdout.strip()})


if __name__ == "__main__":
    main()
