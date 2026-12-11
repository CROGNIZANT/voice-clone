from __future__ import annotations

import importlib.util
import sys
import types
from pathlib import Path

import pytest
import torch

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"


def _load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


def bootstrap_repo_modules(monkeypatch):
    for name, path in [
        ("voiceclone", SRC / "voiceclone"),
        ("voiceclone.model", SRC / "voiceclone" / "model"),
        ("voiceclone.modules", SRC / "voiceclone" / "modules"),
    ]:
        pkg = types.ModuleType(name)
        pkg.__path__ = [str(path)]
        monkeypatch.setitem(sys.modules, name, pkg)

    hh = types.ModuleType("_hub")
    
    monkeypatch.setitem(sys.modules, "_hub", hh)

    pydantic = types.ModuleType("pydantic")

    class BaseModel:
        @classmethod
        def model_rebuild(cls):
            return None

        @classmethod
        def model_validate_json(cls, s):
            return cls()

        def model_dump(self):
            return {}

    pydantic.BaseModel = BaseModel
    monkeypatch.setitem(sys.modules, "pydantic", pydantic)

    torchaudio = types.ModuleType("torchaudio")
    monkeypatch.setitem(sys.modules, "torchaudio", torchaudio)

    librosa = types.ModuleType("librosa")
    librosa.effects = types.SimpleNamespace(trim=lambda *a, **k: (None, (0, 0)))
    monkeypatch.setitem(sys.modules, "librosa", librosa)

    einops = types.ModuleType("einops")
    einops.rearrange = lambda x, *a, **k: x
    monkeypatch.setitem(sys.modules, "einops", einops)

    tqdm_pkg = types.ModuleType("tqdm")
    tqdm_pkg.__path__ = ["/nonexistent"]
    tqdm_pkg.tqdm = lambda x, *a, **k: x
    monkeypatch.setitem(sys.modules, "tqdm", tqdm_pkg)

    tqdm_auto = types.ModuleType("tqdm.auto")
    tqdm_auto.tqdm = lambda x, *a, **k: x
    monkeypatch.setitem(sys.modules, "tqdm.auto", tqdm_auto)

    transformers = types.ModuleType("transformers")

    class LlamaTokenizerFast:
        pass

    class PreTrainedTokenizer:
        pass

    transformers.LlamaTokenizerFast = LlamaTokenizerFast
    transformers.PreTrainedTokenizer = PreTrainedTokenizer
    monkeypatch.setitem(sys.modules, "transformers", transformers)

    internal_mods = {
        "voiceclone.modules.audiovae": ["AudioVAE", "AudioVAEConfig", "AudioVAEV2", "AudioVAEConfigV2"],
        "voiceclone.modules.layers": ["ScalarQuantizationLayer"],
        "voiceclone.modules.locdit": ["CfmConfig", "UnifiedCFM", "VoiceCloneLocDiT", "VoiceCloneLocDiTV2"],
        "voiceclone.modules.locenc": ["VoiceCloneLocEnc"],
        "voiceclone.modules.minicpm4": ["MiniCPM4Config", "MiniCPMModel"],
        "voiceclone.modules.layers.lora": ["apply_lora_to_named_linear_modules", "LoRALinear"],
    }
    for modname, names in internal_mods.items():
        module = types.ModuleType(modname)
        for name in names:
            if name == "apply_lora_to_named_linear_modules":
                setattr(module, name, lambda *a, **k: None)
            else:
                setattr(module, name, type(name, (), {}))
        monkeypatch.setitem(sys.modules, modname, module)

    _load_module("voiceclone.model.utils", SRC / "voiceclone" / "model" / "utils.py")
    voiceclone = _load_module("voiceclone.model.voiceclone", SRC / "voiceclone" / "model" / "voiceclone.py")
    voiceclone2 = _load_module("voiceclone.model.voiceclone2", SRC / "voiceclone" / "model" / "voiceclone2.py")
    return voiceclone.VoiceCloneModel, voiceclone2.VoiceClone2Model


class DummyModel:
    device = "cpu"

    def named_parameters(self):
        return []


@pytest.mark.parametrize("module_name", ["v1", "v2"])
def test_load_lora_weights_accepts_tensor_only_legacy_checkpoints(monkeypatch, tmp_path, module_name):
    VoiceCloneModel, VoiceClone2Model = bootstrap_repo_modules(monkeypatch)
    cls = VoiceCloneModel if module_name == "v1" else VoiceClone2Model

    ckpt_path = tmp_path / "lora_weights.ckpt"
    torch.save({"state_dict": {"fake": torch.zeros(1)}}, ckpt_path)

    loaded, skipped = cls.load_lora_weights(DummyModel(), str(ckpt_path), device="cpu")

    assert loaded == []
    assert skipped == ["fake"]


@pytest.mark.parametrize("module_name", ["v1", "v2"])
def test_load_lora_weights_rejects_malicious_pickle_payloads(monkeypatch, tmp_path, module_name):
    VoiceCloneModel, VoiceClone2Model = bootstrap_repo_modules(monkeypatch)
    cls = VoiceCloneModel if module_name == "v1" else VoiceClone2Model

    ckpt_path = tmp_path / "lora_weights.ckpt"
    marker_path = tmp_path / f"{module_name}-marker.txt"

    class Exploit:
        def __reduce__(self):
            import pathlib

            return (pathlib.Path.write_text, (marker_path, f"{module_name} executed\n"))

    torch.save({"state_dict": {"fake": torch.zeros(1)}, "boom": Exploit()}, ckpt_path)

    with pytest.raises(Exception, match="Weights only load failed"):
        cls.load_lora_weights(DummyModel(), str(ckpt_path), device="cpu")

    assert not marker_path.exists()
