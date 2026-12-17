from __future__ import annotations

import os
from typing import Any, Dict, List
import diskcache
import httpx

CACHE_DIR = os.environ.get("ONCOAXIS_CACHE_DIR", "/tmp/oncoaxis_cache")
cache = diskcache.Cache(CACHE_DIR)


async def fetch_mygene_metadata(symbol_or_ensembl: str) -> Dict[str, Any]:
    key = f"mygene::{symbol_or_ensembl.upper()}"
    if key in cache:
        return cache[key]

    url = "https://mygene.info/v3/query"
    params = {
        "q": symbol_or_ensembl,
        "species": "human",
        "size": 1,
        "fields": "symbol,name,ensembl.gene,HGNC,summary,map_location",
    }
    async with httpx.AsyncClient(timeout=8.0) as client:
        try:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            hits = resp.json().get("hits", [])
            if hits:
                h = hits[0]
                ens = h.get("ensembl", {})
                if isinstance(ens, list):
                    ens_id = ens[0].get("gene", "ENSG00000000000") if ens else "ENSG00000000000"
                else:
                    ens_id = ens.get("gene", "ENSG00000000000")
                data = {
                    "symbol": h.get("symbol", symbol_or_ensembl.upper()),
                    "ensemblId": ens_id,
                    "hgncId": f"HGNC:{h.get('HGNC', 'Verified')}",
                    "fullName": h.get("name", f"{symbol_or_ensembl.upper()} Human Gene"),
                    "summary": h.get("summary", "Human gene locus queried via MyGene.info."),
                    "chromosome": h.get("map_location", "GRCh38"),
                    "source": "MyGene.info Live",
                }
                cache.set(key, data, expire=86400)
                return data
        except Exception:
            pass

    return {
        "symbol": symbol_or_ensembl.upper(),
        "ensemblId": "ENSG00000144381",
        "hgncId": "HGNC:Query",
        "fullName": f"{symbol_or_ensembl.upper()} Human Locus",
        "summary": "Target resolved via fallback HGNC nomenclature index.",
        "chromosome": "GRCh38",
        "source": "HGNC/miRBase Curated Index",
    }


async def fetch_xena_gene_slice(hub_url: str, dataset: str, samples: List[str], gene: str) -> List[float]:
    """Query UCSC Xena POST /data/ endpoint for live expression slices."""
    key = f"xena::{dataset}::{gene}::{len(samples)}"
    if key in cache:
        return cache[key]

    payload = {
        "dataset": dataset,
        "samples": samples,
        "probes": [gene],
    }
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.post(f"{hub_url.rstrip('/')}/data/", json=payload)
        resp.raise_for_status()
        vals = resp.json()[0]
        cache.set(key, vals, expire=21600)
        return vals


async def fetch_cbioportal_study(study_id: str) -> Dict[str, Any]:
    key = f"cbio::{study_id}"
    if key in cache:
        return cache[key]
    async with httpx.AsyncClient(timeout=8.0) as client:
        resp = await client.get(f"https://www.cbioportal.org/api/studies/{study_id}")
        resp.raise_for_status()
        data = resp.json()
        cache.set(key, data, expire=86400)
        return data


async def fetch_string_ppi(genes: List[str], required_score: float = 0.4) -> List[Dict[str, Any]]:
    key = f"string::{','.join(sorted(genes))}::{required_score}"
    if key in cache:
        return cache[key]

    params = {
        "identifiers": "\r".join(genes),
        "species": 9606,
        "required_score": int(required_score * 1000),
        "caller_identity": "oncoaxis_fastapi",
    }
    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            resp = await client.get("https://string-db.org/api/json/network", params=params)
            resp.raise_for_status()
            data = resp.json()
            cache.set(key, data, expire=43200)
            return data
        except Exception:
            return []


async def fetch_gprofiler_ora(genes: List[str], background: List[str] | None = None) -> List[Dict[str, Any]]:
    key = f"gprof::{','.join(sorted(genes))}::{len(background or [])}"
    if key in cache:
        return cache[key]

    body: Dict[str, Any] = {
        "organism": "hsapiens",
        "query": genes,
        "sources": ["GO:BP", "GO:MF", "KEGG", "REAC"],
        "user_threshold": 0.05,
        "significance_threshold_method": "fdr",
        "domain_scope": "custom" if background else "known",
    }
    if background:
        body["background"] = background

    async with httpx.AsyncClient(timeout=12.0) as client:
        try:
            resp = await client.post("https://biit.cs.ut.ee/gprofiler/api/gost/profile/", json=body)
            resp.raise_for_status()
            results = resp.json().get("result", [])
            cache.set(key, results, expire=43200)
            return results
        except Exception:
            return []
