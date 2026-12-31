"""SafeGuard Voice: runs the pellav3 deepfake-audio detector behind a small Gradio API.

The SafeGuard website uploads one clip to /check and gets JSON back. Clips are deleted right after scoring.
"""
import contextlib
import importlib.util
import math
import os
import subprocess
import tempfile
import time

try:
    import spaces  # must be imported before torch on ZeroGPU
except ImportError:  # running on an ordinary machine
    class spaces:  # noqa: N801
        @staticmethod
        def GPU(*args, **kwargs):
            return args[0] if args and callable(args[0]) else (lambda fn: fn)

import gradio as gr
import numpy as np
import torch
from huggingface_hub import hf_hub_download

REPO = "Sadanie/pellav3-audio-deepfake-detector"
# Pinned: the code and weights below are downloaded and executed, so never follow a moving branch.
REVISION = os.getenv("MODEL_REVISION", "07dbbb9cf003ee88641cd4b229f6c59b4c88d3eb")
THRESHOLD = min(0.99, max(0.01, float(os.getenv("THRESHOLD", "0.5"))))
MAX_SECONDS = 120
MAX_BYTES = 25 * 1024 * 1024
SR, WINDOW, HOP = 16000, 4.0, 2.0
ON_GPU = torch.cuda.is_available()


def load():
    token = os.getenv("HF_TOKEN") or None
    script = hf_hub_download(REPO, "pellav3_infer.py", revision=REVISION, token=token)
    weights = hf_hub_download(REPO, "pellav3_detector.pt", revision=REVISION, token=token)
    spec = importlib.util.spec_from_file_location("pellav3_infer", script)
    pella = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(pella)
    model, _ = pella.load_model(weights, "cpu")
    return pella, model.eval().to("cuda" if ON_GPU else "cpu")


PELLA = MODEL = None
LOAD_ERROR = ""
try:
    PELLA, MODEL = load()
except Exception as e:  # keep the page up so the owner can read what is wrong
    LOAD_ERROR = f"{type(e).__name__}: {e}"[:600]
    print("MODEL DID NOT LOAD:", LOAD_ERROR, flush=True)


def gpu_seconds(batch):
    return min(60, 15 + len(batch) // 4)


@spaces.GPU(duration=gpu_seconds)
def infer(batch):
    """float32 [N, 64000] -> N logits, higher means more likely AI."""
    device, out = ("cuda" if ON_GPU else "cpu"), []
    amp = torch.autocast("cuda", dtype=torch.bfloat16) if ON_GPU else contextlib.nullcontext()
    with torch.inference_mode(), amp:
        for i in range(0, len(batch), 16):
            out += MODEL(torch.from_numpy(batch[i:i + 16]).to(device)).float().reshape(-1).cpu().tolist()
    return out


class Refused(Exception):
    pass


def to_wav(src):
    """Any audio or video file -> temporary 16 kHz mono WAV, first two minutes only."""
    fd, dst = tempfile.mkstemp(suffix=".wav")
    os.close(fd)
    cmd = ["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-protocol_whitelist", "file,pipe,crypto,data",
           "-i", src, "-t", str(MAX_SECONDS), "-vn", "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", dst]
    try:
        ok = subprocess.run(cmd, capture_output=True, timeout=60).returncode == 0
    except subprocess.TimeoutExpired:
        ok = False
    if not ok or os.path.getsize(dst) <= 44:
        os.unlink(dst)
        raise Refused("decode")
    return dst


sigmoid = lambda x: 1 / (1 + math.exp(-max(-60.0, min(60.0, x))))


def analyse(path):
    if LOAD_ERROR:
        raise Refused("model")
    if not path or not os.path.exists(path):
        raise Refused("decode")
    if os.path.getsize(path) > MAX_BYTES:
        raise Refused("big")
    wav = to_wav(path)
    try:
        views, seconds = PELLA.views(wav)
    finally:
        os.unlink(wav)
    if seconds < 1:
        raise Refused("short")
    batch = np.stack([np.asarray(v, dtype=np.float32).reshape(-1) for v in views])
    logits = infer(batch)
    if not logits or not all(math.isfinite(x) for x in logits):
        raise RuntimeError("model returned no usable score")
    last = max(0.0, seconds - WINDOW)
    windows = [{"t": round(min(i * HOP, last), 2), "p": round(sigmoid(x), 5)} for i, x in enumerate(logits)]
    return {"ok": True, "p": round(sigmoid(sum(logits) / len(logits)), 5), "threshold": THRESHOLD,
            "seconds": round(float(seconds), 2), "windows": windows, "model": "pellav3"}


def forget(path):
    with contextlib.suppress(OSError, TypeError):
        os.unlink(path)


def reason(e):
    if isinstance(e, Refused):
        return str(e)
    text = str(getattr(e, "message", "") or e).lower()
    if "quota" in text:
        return "quota"
    if "no gpu" in text or "gpu task aborted" in text or "timeout" in text:
        return "busy"
    return "server"


def check(path):
    started = time.time()
    try:
        result = analyse(path)
        result["took"] = round(time.time() - started, 2)
        return result
    except Exception as e:
        code = reason(e)
        if code == "server":
            print("CHECK FAILED:", type(e).__name__, str(e)[:300], flush=True)
        return {"ok": False, "error": code}
    finally:
        forget(path)


def best_threshold(real, fake):
    points = sorted(set(real + fake))
    cuts = [THRESHOLD] + [(a + b) / 2 for a, b in zip(points, points[1:])]
    cost = lambda c: sum(p >= c for p in real) / len(real) + sum(p < c for p in fake) / len(fake)
    return min(cuts, key=lambda c: (round(cost(c), 9), abs(c - THRESHOLD)))


def measure(real_files, fake_files):
    """Owner's test: how often is the model wrong on Kurdish clips whose truth is known?"""
    scores, skipped, rows = {"real": [], "fake": []}, 0, []
    for kind, files in (("real", real_files), ("fake", fake_files)):
        for f in files or []:
            name = os.path.basename(f)
            r = check(f)
            if not r["ok"]:
                skipped += 1
                rows.append((name, kind, r["error"], "⚠️"))
                if r["error"] in ("quota", "model"):
                    break
                continue
            scores[kind].append(r["p"])
            rows.append((name, kind, f"{r['p']:.3f}", "✅" if (r["p"] >= THRESHOLD) == (kind == "fake") else "❌"))
    real, fake = scores["real"], scores["fake"]
    label = {"real": "ڕاستەقینە", "fake": "AI"}
    clean = lambda s: "".join(c for c in s if c not in "|`<>[]\n")[:60]
    table = "\n".join(["| فایل | ڕاستی | نمرە | |", "| --- | --- | --- | --- |"]
                      + [f"| {clean(n)} | {label[k]} | {s} | {m} |" for n, k, s, m in rows])
    if not real or not fake:
        return "لانیکەم یەک دەنگی ڕاستەقینە و یەک دەنگی AI پێویستە.\n\n" + table
    wrong_real, missed = sum(p >= THRESHOLD for p in real), sum(p < THRESHOLD for p in fake)
    out = [f"### ئەنجام بە سنووری {THRESHOLD:.2f}",
           f"- دەنگی ڕاستەقینە کە بە هەڵە بە AI دانرا: **{wrong_real} لە {len(real)}**",
           f"- دەنگی AI کە لەدەستی دەرچوو: **{missed} لە {len(fake)}**"]
    if skipped:
        out.append(f"- نەپشکنرا: {skipped}")
    if min(len(real), len(fake)) < 30:
        out.append("\nئەم ژمارەیە کەمە بۆ بڕیاردان. لانیکەم ٣٠ دەنگ لە هەر جۆرێک، لە کەسی جیاواز، تاقی بکەوە.")
    else:
        cut = best_threshold(real, fake)
        if abs(cut - THRESHOLD) > 0.005:
            out.append(f"\nسنووری باشتر بۆ ئەم دەنگانە: **{cut:.2f}**. لە Settings → Variables، `THRESHOLD` بکە بەم ژمارەیە، "
                       "پاشان بە دەنگی نوێ دووبارە تاقی بکەوە.")
    return "\n".join(out) + "\n\n" + table


with gr.Blocks(title="SafeGuard Voice", delete_cache=(600, 600), analytics_enabled=False,
               css=".gradio-container{direction:rtl}") as demo:
    gr.Markdown("# SafeGuard Voice\nدەنگی AI یان ڕاستەقینە؟ فایلەکە دوای پشکنین یەکسەر دەسڕدرێتەوە.")
    if LOAD_ERROR:
        gr.Markdown("## مۆدێلەکە دانەبەزی\nپەڕەی مۆدێلەکە بکەرەوە: "
                    f"https://huggingface.co/{REPO}. ئەگەر داوای قبوڵکردنی مەرجی کرد، قبوڵی بکە، پاشان لە Settings "
                    "نهێنییەک بە ناوی `HF_TOKEN` زیاد بکە و Space ـەکە Restart بکە.\n\n```\n" + LOAD_ERROR + "\n```")
    with gr.Tab("پشکنین"):
        clip = gr.File(label="فایلی دەنگ یان ڤیدیۆ", type="filepath")
        button = gr.Button("بیپشکنە", variant="primary")
        result = gr.JSON(label="ئەنجام")
        button.click(check, clip, result, api_name="check", concurrency_limit=4)
    with gr.Tab("تاقیکردنەوە بە کوردی"):
        gr.Markdown("دەنگی کوردی کە ڕاستییەکەیان دەزانیت لێرە دابنێ، بۆ ئەوەی بزانیت مۆدێلەکە چەند جار هەڵە دەکات. "
                    "تەنها دەنگی کەسانێک بەکاربهێنە کە ڕێگەیان پێداویت.")
        real = gr.File(label="دەنگی ڕاستەقینە", file_count="multiple", type="filepath")
        fake = gr.File(label="دەنگی AI", file_count="multiple", type="filepath")
        go = gr.Button("بیپێوە", variant="primary")
        report = gr.Markdown()
        go.click(measure, [real, fake], report, api_name=False, concurrency_limit=1)

demo.queue(max_size=60)

if __name__ == "__main__":
    demo.launch()
