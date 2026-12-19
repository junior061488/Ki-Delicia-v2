"""Treino da câmera: o dono marca cada aviso como certo ou errado no painel.

Cada marcação vai para dados/treino.jsonl. As correções mais recentes entram na
pergunta ao Gemini como "lições", então a IA para de repetir o mesmo engano
(ex.: confundir reposição com retirada, ou Guaraná com Coca). Nada sai do PC.
"""
from __future__ import annotations

import json
import time
from pathlib import Path


class Treino:
    def __init__(self, pasta: Path):
        self.arquivo = Path(pasta) / "treino.jsonl"
        self.arquivo.parent.mkdir(parents=True, exist_ok=True)

    def marcar(self, pend: dict, certo: bool, nota: str = "") -> dict:
        reg = {"em": time.time(), "id": pend.get("id"), "zona": pend.get("zona", ""), "nome": pend.get("nome", ""),
               "situacao": pend.get("situacao", ""), "descricao": pend.get("descricao", ""),
               "certo": bool(certo), "nota": str(nota or "").strip()[:300]}
        with open(self.arquivo, "a", encoding="utf-8") as f:
            f.write(json.dumps(reg, ensure_ascii=False) + "\n")
        return reg

    def todos(self) -> list[dict]:
        if not self.arquivo.exists():
            return []
        out = []
        for linha in self.arquivo.read_text(encoding="utf-8").splitlines():
            try:
                out.append(json.loads(linha))
            except ValueError:
                continue
        # a marcação mais nova de cada aviso vale (o dono pode mudar de ideia)
        ultimo: dict = {}
        for r in out:
            ultimo[(r.get("id"), r.get("zona"), r.get("nome"))] = r
        return sorted(ultimo.values(), key=lambda r: r.get("em", 0))

    def licoes(self, zona: str | None = None, n: int = 12) -> list[str]:
        """Frases curtas para a IA: primeiro os erros (o que mais ensina), depois alguns acertos."""
        regs = [r for r in self.todos() if not zona or r.get("zona") == zona]
        erros = [r for r in regs if not r["certo"]][-n:]
        vagas = max(0, (n - len(erros)) // 3)  # alguns acertos, para a IA não ficar insegura demais
        acertos = [r for r in regs if r["certo"]][-vagas:] if vagas else []
        frases = []
        for r in erros:
            visto = r.get("descricao") or f"saiu {r.get('nome')}"
            frases.append(f"- ERRO na área \"{r['zona']}\": a câmera achou \"{visto}\" ({r.get('nome')}). "
                          f"O dono corrigiu: {r['nota'] or 'não foi isso'}.")
        for r in acertos:
            frases.append(f"- ACERTO na área \"{r['zona']}\": \"{r.get('descricao') or r.get('nome')}\" estava certo.")
        return frases

    def resumo(self) -> dict:
        regs = self.todos()
        certos = sum(r["certo"] for r in regs)
        return {"marcados": len(regs), "certos": certos, "errados": len(regs) - certos,
                "acerto": round(100 * certos / len(regs)) if regs else None}
