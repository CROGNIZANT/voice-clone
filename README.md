<div align="center">

# 🤠 Voice Clone

**Realistic multilingual speech generation & true-to-life voice cloning.**

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.10--3.12-3776AB?logo=python&logoColor=white)](pyproject.toml)
[![Website](https://img.shields.io/badge/Website-GitHub%20Pages-7C5CFC)](https://crognizant.github.io/voice-clone/)

[Website](https://crognizant.github.io/voice-clone/) · [Run Locally](#-run-the-web-demo-locally) · [Python API](#-python-api) · [CLI](#-cli)

</div>

---

Voice Clone is a tokenizer-free text-to-speech project for **natural speech generation** and **voice cloning**. It includes a professional landing website (GitHub Pages ready) and a full Gradio web app for real inference.

> **Note:** GitHub Pages hosts the static project website. Real voice generation runs locally (or on your own server/GPU) using the included app.

## ✨ Features

- 🌍 **Multilingual speech synthesis** — generate natural speech from text
- 🎙️ **Voice cloning** — clone a voice from a short reference clip
- 🎨 **Voice design / control** — guide style with a natural-language instruction
- 🎛️ **Ultimate cloning** — reference audio + transcript for highly faithful continuation
- 🔊 **48kHz audio output** — high-quality waveform generation
- ⚡ **Streaming support** — generate audio in chunks via API
- 🧩 **Fine-tuning tools** — LoRA / full fine-tuning scripts and WebUI included

## 🌐 Website (GitHub Pages)

The redesigned frontend website lives in [`docs/`](./docs) and is ready for GitHub Pages.

### Deploy on GitHub Pages
1. Push this repo to GitHub.
2. In **GitHub repo Settings → Pages**:
   - **Source:** GitHub Actions (recommended, workflow included), **or**
   - **Source:** Deploy from a branch → `main` / `/docs`
3. Your site will be live at: `https://crognizant.github.io/voice-clone/`

A Pages workflow is included at [`.github/workflows/pages.yml`](.github/workflows/pages.yml).

## 🖥️ Run the web demo locally

The real Voice Clone app (like the demo experience) runs with Gradio.

### 1. Install

```bash
git clone https://github.com/CROGNIZANT/voice-clone.git
cd voice-clone

# Recommended: Python 3.10-3.12
pip install -e .
```

### 2. Download a compatible model

This project is compatible with VoxCPM-style model weights. Example (VoxCPM2):

```bash
pip install huggingface_hub
huggingface-cli download openbmb/VoxCPM2 --local-dir ./models/VoxCPM2
```

> You can also use another local compatible model directory.

### 3. Launch the app

```bash
python app.py --model-id ./models/VoxCPM2 --port 7860
```

Then open: `http://localhost:7860`

**Useful options:**

```bash
python app.py --model-id ./models/VoxCPM2 --host 127.0.0.1 --port 7860 --device auto
```

- `--device`: `auto`, `cpu`, `mps`, `cuda`, `cuda:N`
- `--host 127.0.0.1`: keep the app local-only

## 🐍 Python API

```python
from voiceclone import VoiceClone
import soundfile as sf

model = VoiceClone.from_pretrained("./models/VoxCPM2", load_denoiser=False)

wav = model.generate(
    text="Hello, this is a Voice Clone demo.",
    cfg_value=2.0,
    inference_timesteps=10,
    seed=42,
)

sf.write("demo.wav", wav, model.tts_model.sample_rate)
print("saved: demo.wav")
```

### Voice cloning

```python
wav = model.generate(
    text="This is a cloned voice.",
    reference_wav_path="reference.wav",
)
```

### Voice design / style control

```python
wav = model.generate(
    text="(A warm young female voice, calm and friendly) Hello from Voice Clone.",
)
```

### Ultimate cloning (reference + transcript)

```python
wav = model.generate(
    text="This continues in the same voice.",
    prompt_wav_path="reference.wav",
    prompt_text="Transcript of the reference audio.",
    reference_wav_path="reference.wav",
)
```

## 🧰 CLI

```bash
voiceclone --help
```

Examples:

```bash
# Voice design
voiceclone design --model-path ./models/VoxCPM2 --text "Hello world" --output out.wav

# Voice cloning
voiceclone clone --model-path ./models/VoxCPM2 --text "Hello" --reference-audio ref.wav --output out.wav
```

## 🧪 Fine-tuning (LoRA / Full)

Training configs are available under `conf/`.

```bash
# LoRA fine-tuning web UI
python lora_ft_webui.py
```

See scripts in [`scripts/`](./scripts) and configs in [`conf/`](./conf).

## 📁 Project structure

```text
.
├── app.py                  # Gradio web demo (real inference)
├── docs/                   # GitHub Pages website (static frontend)
├── src/voiceclone/         # Core package
├── conf/                   # Training configs
├── scripts/                # Training/util scripts
├── examples/               # Example inputs
└── lora_ft_webui.py        # LoRA fine-tuning WebUI
```

## ⚠️ Notes

- Voice cloning should be used responsibly. Do not impersonate others without consent.
- Model quality and language coverage depend on the model weights you load.
- For production GPU serving, consider [Nano-vLLM-VoxCPM](https://github.com/a710128/nanovllm-voxcpm).

## 📄 License

Apache-2.0. See [LICENSE](LICENSE).
