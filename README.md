# Voice Clone

A tokenizer-free text-to-speech system for speech generation and voice cloning.

## Features

- Multilingual speech synthesis
- Voice cloning from a short reference clip
- Optional voice/style control via prompt
- Streaming synthesis support
- 48kHz audio output

## Installation

```sh
pip install voiceclone
```

Requirements: Python >= 3.10 (<3.13), PyTorch >= 2.5.0.

## Quick start

```python
from voiceclone import VoiceClone
import soundfile as sf

model = VoiceClone.from_pretrained("path/to/model", load_denoiser=False)

wav = model.generate(
    text="Hello, this is a voice cloning demo.",
    cfg_value=2.0,
    inference_timesteps=10,
    seed=42,
)
sf.write("demo.wav", wav, model.tts_model.sample_rate)
print("saved: demo.wav")
```

## CLI

```sh
voiceclone --help
```

## License

Apache-2.0. See [LICENSE](LICENSE).
