"""Leitor de pedidos da Olá Click: descobre o que foi LANÇADO e quando.

A API pública da Olá Click (https://public-api.olaclick.app/v1, cabeçalho
X-API-Key) é a mesma que o robô do WhatsApp já usa. Não temos a documentação
completa dos campos de um pedido, então este módulo é tolerante: procura os
itens e a mesa em vários nomes de campo possíveis. Rode
`python -m conferente.descobrir_pedido` uma vez para ver um pedido de verdade
(sem dados do cliente) e ajustar, se precisar.

Como funciona: a cada X segundos lê os pedidos do dia e compara a contagem
de cada item com a leitura anterior. Item novo (ou quantidade maior) vira um
"Lançamento" com a hora em que apareceu.
"""
from __future__ import annotations

import logging
import time
import unicodedata
from collections import Counter
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

import requests

log = logging.getLogger("olaclick")
FUSO_SP = timezone(timedelta(hours=-3))

CAMPOS_ITENS = ("items", "products", "order_items", "orderItems", "lines", "cart", "details")
CAMPOS_NOME = ("name", "product_name", "productName", "title", "description", "label")
CAMPOS_QTD = ("quantity", "qty", "amount", "count", "quantidade")
CAMPOS_MESA = ("table_name", "table", "table_number", "tableNumber", "mesa", "spot", "location_name")
CAMPOS_STATUS_FECHADO = {"CANCELLED", "CANCELED", "REJECTED", "DELETED"}


def normalizar(txt: str) -> str:
    txt = unicodedata.normalize("NFKD", str(txt)).encode("ascii", "ignore").decode().lower()
    return " ".join(txt.replace("-", " ").replace("/", " ").split())


def _primeiro(d: dict, campos, padrao=None):
    for c in campos:
        if isinstance(d, dict) and d.get(c) not in (None, "", []):
            return d[c]
    return padrao


def itens_do_pedido(pedido: dict) -> list[dict]:
    """Devolve [{nome, quantidade, criado_em}] de um pedido, achatando combos/sub-itens."""
    brutos = _primeiro(pedido, CAMPOS_ITENS, [])
    if isinstance(brutos, dict):
        brutos = _primeiro(brutos, ("data", "items"), []) or list(brutos.values())
    saida = []
    for it in brutos or []:
        if not isinstance(it, dict):
            continue
        nome = _primeiro(it, CAMPOS_NOME)
        if isinstance(nome, dict):
            nome = _primeiro(nome, CAMPOS_NOME)
        if not nome and isinstance(it.get("product"), dict):
            nome = _primeiro(it["product"], CAMPOS_NOME)
        variante = _primeiro(it, ("variant_name", "variantName", "size", "variant"))
        if isinstance(variante, dict):
            variante = _primeiro(variante, CAMPOS_NOME)
        try:
            qtd = int(float(_primeiro(it, CAMPOS_QTD, 1)))
        except (TypeError, ValueError):
            qtd = 1
        if nome:
            nome_completo = f"{nome} {variante}".strip() if variante else str(nome)
            saida.append({"nome": nome_completo, "quantidade": max(1, qtd),
                          "criado_em": _hora(_primeiro(it, ("created_at", "createdAt", "added_at")))})
        # combos e adicionais que trazem os produtos dentro
        for sub in ("combo_items", "items", "products", "children"):
            if isinstance(it.get(sub), list) and it.get(sub) is not brutos:
                saida.extend(itens_do_pedido({"items": it[sub]}))
    return saida


def mesa_do_pedido(pedido: dict) -> str:
    m = _primeiro(pedido, CAMPOS_MESA, "")
    if isinstance(m, dict):
        m = _primeiro(m, ("name", "number", "label", "title"), "")
    if m:
        return str(m)
    titulo = str(pedido.get("order_title") or pedido.get("title") or "")
    if "mesa" in normalizar(titulo):
        return titulo
    st = str(pedido.get("service_type") or "")
    return st.title() if st else ""


def _hora(valor) -> float | None:
    if not valor:
        return None
    if isinstance(valor, (int, float)):
        return float(valor) / (1000 if valor > 1e12 else 1)
    try:
        dt = datetime.fromisoformat(str(valor).replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=FUSO_SP)
        return dt.timestamp()
    except ValueError:
        return None


@dataclass
class Lancamento:
    hora: float          # quando o item apareceu no sistema
    nome: str
    quantidade: int
    pedido_id: str
    mesa: str
    usado: int = 0       # quantas unidades já "casaram" com eventos da câmera

    @property
    def livre(self) -> int:
        return self.quantidade - self.usado


class LeitorOlaClick:
    def __init__(self, cfg: dict, sessao: requests.Session | None = None):
        self.token = cfg.get("token", "")
        self.api = cfg.get("api", "https://public-api.olaclick.app/v1").rstrip("/")
        self.intervalo = float(cfg.get("intervalo_segundos", 20))
        self.http = sessao or requests.Session()
        self._contagens: dict[str, Counter] = {}
        self._atualizado: dict[str, str] = {}
        self._primeira = True
        self.lancamentos: list[Lancamento] = []
        self.ultimo_erro = ""
        self.ultima_leitura = 0.0
        self.pedidos_hoje = 0

    # ---------- HTTP ----------
    def _get(self, caminho: str):
        r = self.http.get(self.api + caminho, timeout=10,
                          headers={"X-API-Key": self.token, "Accept": "application/json"})
        if r.status_code != 200:
            raise RuntimeError(f"Olá Click {caminho} HTTP {r.status_code}: {r.text[:200]}")
        j = r.json()
        return j

    def pedidos_do_dia(self) -> list[dict]:
        hoje = datetime.now(FUSO_SP).strftime("%Y-%m-%d")
        todos: list[dict] = []
        usar_filtro = True
        pagina = 1
        while pagina <= 6:
            qs = f"/orders?sort=-created_at&per_page=50&page={pagina}"
            if usar_filtro:
                qs += f"&filter[start_date]={hoje}&filter[end_date]={hoje}"
            try:
                j = self._get(qs)
            except RuntimeError as e:
                if usar_filtro and "HTTP 422" in str(e) and pagina == 1:
                    usar_filtro = False  # mesma tolerância do robô do WhatsApp
                    continue
                raise
            lista = j.get("data", j) if isinstance(j, dict) else j
            lista = lista if isinstance(lista, list) else []
            todos.extend(lista)
            mais = isinstance(j, dict) and (j.get("pagination") or {}).get("has_more")
            if not mais or len(lista) < 50:
                break
            pagina += 1
        if not usar_filtro:  # sem filtro: fica só com os de hoje
            inicio_dia = datetime.now(FUSO_SP).replace(hour=0, minute=0, second=0).timestamp()
            todos = [p for p in todos if (_hora(p.get("created_at")) or time.time()) >= inicio_dia]
        return todos

    def detalhe(self, pedido_id: str) -> dict:
        j = self._get(f"/orders/{pedido_id}")
        return j.get("data", j) if isinstance(j, dict) else {}

    def cardapio(self) -> list[str]:
        try:
            j = self._get("/menu/products?per_page=200")
            lista = j.get("data", j) if isinstance(j, dict) else j
            return sorted({str(_primeiro(p, CAMPOS_NOME)) for p in lista if _primeiro(p, CAMPOS_NOME)})
        except Exception as e:
            log.info("Não consegui ler o cardápio (%s). Sigo sem ele.", e)
            return []

    # ---------- comparação ----------
    def atualizar(self, agora: float | None = None) -> list[Lancamento]:
        """Lê a Olá Click e devolve os lançamentos NOVOS desde a última leitura."""
        agora = agora or time.time()
        try:
            pedidos = self.pedidos_do_dia()
        except Exception as e:
            curto = str(e)
            if "HTTPSConnectionPool" in curto or "ConnectionError" in type(e).__name__:
                curto = "Sem conexão com a Olá Click (internet do PC?)"
            elif "HTTP 401" in curto or "HTTP 403" in curto:
                curto = "A Olá Click recusou o token. Confira o token no config.toml."
            self.ultimo_erro = curto[:200]
            log.warning("Falha ao ler pedidos: %s", e)
            return []
        self.ultimo_erro = ""
        self.ultima_leitura = agora
        self.pedidos_hoje = len(pedidos)
        novos = self.processar_pedidos(pedidos, agora)
        self._primeira = False
        return novos

    def processar_pedidos(self, pedidos: list[dict], agora: float) -> list[Lancamento]:
        novos: list[Lancamento] = []
        for p in pedidos:
            pid = str(p.get("id") or p.get("uuid") or p.get("public_id") or "")
            if not pid:
                continue
            if str(p.get("status", "")).upper() in CAMPOS_STATUS_FECHADO:
                continue
            itens = itens_do_pedido(p)
            versao = str(p.get("updated_at") or "")
            if not itens and (versao != self._atualizado.get(pid) or pid not in self._contagens):
                try:  # a lista não trouxe itens: busca o pedido completo
                    p = {**p, **self.detalhe(pid)}
                    itens = itens_do_pedido(p)
                except Exception as e:
                    log.debug("detalhe %s falhou: %s", pid, e)
            self._atualizado[pid] = versao
            if not itens:
                continue
            atual = Counter()
            criado = {}
            for it in itens:
                chave = normalizar(it["nome"])
                atual[chave] += it["quantidade"]
                criado.setdefault(chave, (it["nome"], it["criado_em"]))
            anterior = self._contagens.get(pid, Counter())
            mesa = mesa_do_pedido(p)
            hora_pedido = _hora(p.get("created_at")) or agora
            for chave, qtd in atual.items():
                a_mais = qtd - anterior.get(chave, 0)
                if a_mais <= 0:
                    continue
                nome, hora_item = criado[chave]
                if self._primeira or pid not in self._contagens:
                    # já existia quando o programa abriu, ou pedido novo inteiro
                    hora = hora_item or (hora_pedido if self._primeira else agora)
                else:
                    hora = agora
                lan = Lancamento(hora=hora, nome=nome, quantidade=a_mais, pedido_id=pid, mesa=mesa)
                self.lancamentos.append(lan)
                novos.append(lan)
            self._contagens[pid] = atual
        # guarda só as últimas 6 horas
        limite = agora - 6 * 3600
        self.lancamentos = [l for l in self.lancamentos if l.hora >= limite]
        return novos
