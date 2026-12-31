---
title: SafeGuard Voice
emoji: ☀️
colorFrom: green
colorTo: yellow
sdk: gradio
sdk_version: 5.49.1
python_version: "3.12"
app_file: app.py
suggested_hardware: zero-a10g
startup_duration_timeout: 1h
short_description: AI voice check for the SafeGuard website
---

سێرڤەری پشکنینی دەنگ بۆ ماڵپەڕی SafeGuard.

- مۆدێل: [pellav3](https://huggingface.co/Sadanie/pellav3-audio-deepfake-detector) لە Pella Research. مەرجەکانی مۆڵەتەکەی لە پەڕەی مۆدێلەکە بخوێنەوە.
- فایلی دەنگ دوای پشکنین یەکسەر دەسڕدرێتەوە.

ڕێکخستنەکان (Settings → Variables and secrets):

| ناو | جۆر | بۆ چی |
| --- | --- | --- |
| `HF_TOKEN` | Secret | تەنها ئەگەر پەڕەی مۆدێلەکە داوای قبوڵکردنی مەرج بکات |
| `THRESHOLD` | Variable | سنووری بڕیار، بنەڕەت 0.5. لە تابی «تاقیکردنەوە بە کوردی» بیدۆزەوە |
