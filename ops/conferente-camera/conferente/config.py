"""Leitura do config.toml com valores padrão seguros."""
from __future__ import annotations

import tomllib
from dataclasses import dataclass, field
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PASTA_DADOS = RAIZ / "dados"


@dataclass
class Zona:
    nome: str
    pontos: list[tuple[float, float]]
    o_que_conferir: str = "tudo"  # bebida | comida | tudo
    sensibilidade: float = 0.06


@dataclass
class Config:
    camera: dict = field(default_factory=dict)
    olaclick: dict = field(default_factory=dict)
    visao: dict = field(default_factory=dict)
    casamento: dict = field(default_factory=dict)
    aviso: dict = field(default_factory=dict)
    zonas: list[Zona] = field(default_factory=list)
    caminho: Path | None = None

    # atalhos usados no programa
    @property
    def espera_s(self) -> float:
        return float(self.casamento.get("espera_minutos", 8)) * 60

    @property
    def antecedencia_s(self) -> float:
        return float(self.casamento.get("antecedencia_minutos", 15)) * 60

    @property
    def modo_teste(self) -> bool:
        return bool(self.aviso.get("modo_teste", True))


def carregar(caminho: str | Path | None = None) -> Config:
    caminho = Path(caminho) if caminho else RAIZ / "config.toml"
    if not caminho.exists():
        raise SystemExit(
            f"Não achei {caminho.name}. Copie config.exemplo.toml para config.toml e preencha."
        )
    with open(caminho, "rb") as f:
        bruto = tomllib.load(f)
    zonas_brutas = bruto.get("zonas", [])
    arquivo_zonas = PASTA_DADOS / "zonas.json"
    if arquivo_zonas.exists():  # zonas desenhadas no painel têm prioridade
        import json
        zonas_brutas = json.loads(arquivo_zonas.read_text(encoding="utf-8")) or zonas_brutas
    zonas = [
        Zona(
            nome=z["nome"],
            pontos=[(float(x), float(y)) for x, y in z["pontos"]],
            o_que_conferir=z.get("o_que_conferir", "tudo"),
            sensibilidade=float(z.get("sensibilidade", 0.06)),
        )
        for z in zonas_brutas
    ]
    return Config(
        camera=bruto.get("camera", {}),
        olaclick=bruto.get("olaclick", {}),
        visao=bruto.get("visao", {}),
        casamento=bruto.get("casamento", {}),
        aviso=bruto.get("aviso", {}),
        zonas=zonas,
        caminho=caminho,
    )
