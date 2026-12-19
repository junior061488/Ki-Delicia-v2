"""Detecção de movimento por zona e formação de "eventos".

Um evento é um trecho de tempo em que algo mexeu numa zona (ex: a porta da
geladeira abriu e fechou). Para cada evento guardamos algumas fotos, que
depois vão para a visão (Gemini) dizer o que foi retirado.
"""
from __future__ import annotations

import time
from collections import deque
from dataclasses import dataclass, field

import cv2
import numpy as np

from .config import Zona


def mascara_da_zona(zona: Zona, largura: int, altura: int) -> np.ndarray:
    pts = np.array([[int(x * largura), int(y * altura)] for x, y in zona.pontos], dtype=np.int32)
    m = np.zeros((altura, largura), dtype=np.uint8)
    cv2.fillPoly(m, [pts], 255)
    return m


def recorte_da_zona(quadro: np.ndarray, zona: Zona, margem: float = 0.08) -> np.ndarray:
    """Recorta um retângulo em volta da zona (com folga) para mandar à visão."""
    a, l = quadro.shape[:2]
    xs = [p[0] for p in zona.pontos]
    ys = [p[1] for p in zona.pontos]
    x0 = max(0, int((min(xs) - margem) * l)); x1 = min(l, int((max(xs) + margem) * l))
    y0 = max(0, int((min(ys) - margem) * a)); y1 = min(a, int((max(ys) + margem) * a))
    return quadro[y0:y1, x0:x1]


@dataclass
class Evento:
    zona: Zona
    inicio: float
    fim: float = 0.0
    pico: float = 0.0
    fotos: list = field(default_factory=list)  # lista de (hora, quadro_completo)

    @property
    def duracao(self) -> float:
        return (self.fim or time.time()) - self.inicio


class DetectorZona:
    """Compara cada quadro com um 'fundo' que se atualiza devagar."""

    def __init__(self, zona: Zona, silencio_s: float = 2.5, duracao_min_s: float = 0.6,
                 duracao_max_s: float = 90.0, fotos_max: int = 6):
        self.zona = zona
        self.silencio_s = silencio_s
        self.duracao_min_s = duracao_min_s
        self.duracao_max_s = duracao_max_s
        self.fotos_max = fotos_max
        self._mascara = None
        self._area = 1
        self._fundo = None
        self._acima = 0
        self._ultimo_mov = 0.0
        self._antes = deque(maxlen=3)  # fotos de logo antes do evento
        self.evento: Evento | None = None
        self.ultimo_nivel = 0.0

    def _preparar(self, quadro):
        a, l = quadro.shape[:2]
        self._mascara = mascara_da_zona(self.zona, l, a)
        self._area = max(1, int(np.count_nonzero(self._mascara)))

    def nivel_movimento(self, quadro: np.ndarray) -> float:
        if self._mascara is None or self._mascara.shape[:2] != quadro.shape[:2]:
            self._preparar(quadro)
            self._fundo = None
        cinza = cv2.GaussianBlur(cv2.cvtColor(quadro, cv2.COLOR_BGR2GRAY), (21, 21), 0)
        if self._fundo is None:
            self._fundo = cinza.astype("float32")
            return 0.0
        diff = cv2.absdiff(cinza, cv2.convertScaleAbs(self._fundo))
        _, bin_ = cv2.threshold(diff, 25, 255, cv2.THRESH_BINARY)
        bin_ = cv2.bitwise_and(bin_, self._mascara)
        nivel = float(np.count_nonzero(bin_)) / self._area
        # Fundo aprende devagar; durante evento quase não aprende (não "engole" a pessoa)
        taxa = 0.005 if self.evento else 0.05
        cv2.accumulateWeighted(cinza, self._fundo, taxa)
        return nivel

    def processar(self, quadro: np.ndarray, agora: float | None = None) -> Evento | None:
        """Devolve um Evento quando ele TERMINA; senão None."""
        agora = agora or time.time()
        nivel = self.nivel_movimento(quadro)
        self.ultimo_nivel = nivel
        mexeu = nivel >= self.zona.sensibilidade

        if self.evento is None:
            self._antes.append((agora, quadro.copy()))
            self._acima = self._acima + 1 if mexeu else 0
            if self._acima >= 2:
                self.evento = Evento(self.zona, inicio=agora, pico=nivel,
                                     fotos=list(self._antes)[:1])
                self._ultimo_mov = agora
            return None

        ev = self.evento
        if mexeu:
            self._ultimo_mov = agora
        if nivel > ev.pico:
            ev.pico = nivel
        self._guardar_foto(ev, agora, quadro)

        acabou = (agora - self._ultimo_mov) >= self.silencio_s
        longo = (agora - ev.inicio) >= self.duracao_max_s
        if acabou or longo:
            ev.fim = agora
            ev.fotos.append((agora, quadro.copy()))  # foto "depois"
            self.evento = None
            self._acima = 0
            if ev.duracao - self.silencio_s >= self.duracao_min_s or longo:
                return ev
        return None

    def _guardar_foto(self, ev: Evento, agora: float, quadro):
        # Uma foto a cada ~0.8s, mantendo no máximo fotos_max espalhadas pelo evento
        if not ev.fotos or agora - ev.fotos[-1][0] >= 0.8:
            ev.fotos.append((agora, quadro.copy()))
            if len(ev.fotos) > self.fotos_max:
                # mantém a primeira e a última; descarta uma do meio
                del ev.fotos[len(ev.fotos) // 2]
