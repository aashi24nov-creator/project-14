"""Eight specialized agents for CropCycle AI orchestrated by SupervisorAgent."""

import json
import os
import re
import time
from typing import Any, Dict, List, Optional, Tuple

from data import CROP_PROFILES, STATE_PROFILES
from rag import retrieve_documents
from tools import (
    calculate_residue_baseline,
    compute_climate_equivalents,
    evaluate_pathways,
    validate_farm_input,
)

GEMINI_MODEL = "gemini-helium"


def _get_gemini_client():
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "MY_GEMINI_API_KEY":
        return None
    try:
        from google import genai
        return genai.Client(api_key=api_key)
    except Exception:
        return None


def _strip_json_fences(raw: str) -> str:
    text = raw.strip()
    text = re.sub(r"^```json\s*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"^```\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    return text.strip()


class SupervisorAgent:
    """Agent 01: Validates intake and coordinates downstream agents."""

    def run(self, farm: Dict[str, Any]) -> Tuple[List[str], Dict[str, Any]]:
        t0 = time.perf_counter()
        errors = validate_farm_input(farm)
        trace = {
            "step": 1,
            "name": "Supervisor Agent",
            "short_name": "Supervisor",
            "tool": "validate_farm_input()",
            "metric": "7 dispatched" if not errors else f"{len(errors)} blocked",
            "status": "completed" if not errors else "error",
            "duration_ms": max(1, round((time.perf_counter() - t0) * 1000)),
            "summary": (
                f"{farm['land_area_acres']} ac {farm['crop']} · {farm['state']}"
                if not errors
                else "; ".join(errors)
            ),
            "details": farm,
        }
        return errors, trace


class ResidueAssessmentAgent:
    """Agent 02: Estimates crop biomass, dry matter, and burning baseline."""

    def run(self, farm: Dict[str, Any]) -> Tuple[Dict[str, Any], Dict[str, Any]]:
        t0 = time.perf_counter()
        residue = calculate_residue_baseline(farm)
        trace = {
            "step": 2,
            "name": "Residue Assessment Agent",
            "short_name": "Residue",
            "tool": "calculate_residue_baseline()",
            "metric": f"{residue['estimated_tonnes']} t biomass",
            "status": "completed",
            "duration_ms": max(1, round((time.perf_counter() - t0) * 1000)),
            "summary": f"{residue['estimated_tonnes']} t ({residue['tonnes_per_acre']} t/ac) · {residue['moisture_pct']}% moisture",
            "details": residue,
        }
        return residue, trace


class RagRetrievalAgent:
    """Agent 03: Retrieves agricultural guidelines via TF-IDF + metadata RAG."""

    def run(self, farm: Dict[str, Any]) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
        t0 = time.perf_counter()
        query = (
            f"{farm['crop']} residue stubble {farm['state']} "
            f"{farm.get('machinery_access', 'rental')} {farm['sowing_window_days']} days "
            f"budget {farm['budget_inr']} subsidy baling compost happy seeder pusa"
        )
        matches = retrieve_documents(
            query=query,
            crop=farm["crop"],
            state=farm["state"],
            top_k=4,
        )
        top_pct = round(matches[0]["score"] * 100) if matches else 0
        trace = {
            "step": 3,
            "name": "RAG Retrieval Agent",
            "short_name": "RAG Docs",
            "tool": "retrieve_documents()",
            "metric": f"{len(matches)} docs ({top_pct}%)",
            "status": "completed",
            "duration_ms": max(1, round((time.perf_counter() - t0) * 1000)),
            "summary": f"Top match: {matches[0]['category']} ({top_pct}%)" if matches else "No docs",
            "details": {"query": query, "matches": [m["title"] for m in matches]},
        }
        return matches, trace


class AlternativeUtilisationAgent:
    """Agent 04: Filters compatible crop pathways and ranks them."""

    def run(self, farm: Dict[str, Any], residue: Dict[str, Any]) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
        t0 = time.perf_counter()
        pathways = evaluate_pathways(farm, residue)
        top = pathways[0]
        trace = {
            "step": 4,
            "name": "Alternative Utilisation Agent",
            "short_name": "Pathways",
            "tool": "evaluate_pathways()",
            "metric": f"{len(pathways)} ranked",
            "status": "completed",
            "duration_ms": max(1, round((time.perf_counter() - t0) * 1000)),
            "summary": f"Top pick: {top['short_name']} ({top['method_type']}, {top['turnaround_days']}d)",
            "details": {"options": [p["name"] for p in pathways], "top_option": top["name"]},
        }
        return pathways, trace


class CostSubsidyAgent:
    """Agent 05: Summarizes state subsidies, net cash cost, and ROI."""

    def run(self, farm: Dict[str, Any], top_pathway: Dict[str, Any]) -> Dict[str, Any]:
        t0 = time.perf_counter()
        state = STATE_PROFILES[farm["state"]]
        sign = "+" if top_pathway["net_return_inr"] >= 0 else "-"
        return {
            "step": 5,
            "name": "Cost & Subsidy Agent",
            "short_name": "Economics",
            "tool": "compute_subsidy_and_roi()",
            "metric": f"{sign}₹{abs(top_pathway['net_return_inr']):,}",
            "status": "completed" if top_pathway["within_budget"] else "warning",
            "duration_ms": max(1, round((time.perf_counter() - t0) * 1000)),
            "summary": f"Subsidy ₹{top_pathway['subsidy_inr']:,} · Cost ₹{top_pathway['net_cost_inr']:,} · {top_pathway['roi_pct']}% ROI",
            "details": {
                "scheme": state["scheme_name"],
                "gross_cost_inr": top_pathway["gross_cost_inr"],
                "subsidy_inr": top_pathway["subsidy_inr"],
                "net_cost_inr": top_pathway["net_cost_inr"],
                "net_return_inr": top_pathway["net_return_inr"],
                "roi_pct": top_pathway["roi_pct"],
            },
        }


class EnvironmentalImpactAgent:
    """Agent 06: Computes CO2e, PM2.5, soil carbon, and real-world equivalents."""

    def run(
        self,
        farm: Dict[str, Any],
        residue: Dict[str, Any],
        top_pathway: Dict[str, Any],
    ) -> Tuple[Dict[str, Any], Dict[str, Any]]:
        t0 = time.perf_counter()
        eq = compute_climate_equivalents(farm, residue, top_pathway)
        trace = {
            "step": 6,
            "name": "Environmental Impact Agent",
            "short_name": "Climate",
            "tool": "compute_climate_equivalents()",
            "metric": f"{round(top_pathway['co2_avoided_kg'] / 1000, 1)} t CO₂e",
            "status": "completed",
            "duration_ms": max(1, round((time.perf_counter() - t0) * 1000)),
            "summary": f"{eq['trees_equivalent_per_year']} trees/yr · {top_pathway['pm25_avoided_kg']} kg PM2.5 saved",
            "details": {**eq, "co2_avoided_kg": top_pathway["co2_avoided_kg"], "pm25_avoided_kg": top_pathway["pm25_avoided_kg"]},
        }
        return eq, trace


class GeminiAdvisoryAgent:
    """Agent 07: Calls Gemini API to generate a concise EN + HI farmer action plan."""

    def run(
        self,
        farm: Dict[str, Any],
        residue: Dict[str, Any],
        pathways: List[Dict[str, Any]],
        rag_matches: List[Dict[str, Any]],
        equivalents: Dict[str, Any],
    ) -> Tuple[Optional[Dict[str, Any]], Optional[str], Dict[str, Any]]:
        t0 = time.perf_counter()
        client = _get_gemini_client()
        if not client:
            err = "GEMINI_API_KEY is not set in .env (Gemini narrative unavailable)."
            trace = {
                "step": 7,
                "name": "Gemini Advisory Agent",
                "short_name": "Gemini AI",
                "tool": f"genai.Client().models.generate_content({GEMINI_MODEL})",
                "metric": "Key missing",
                "status": "warning",
                "duration_ms": max(1, round((time.perf_counter() - t0) * 1000)),
                "summary": err,
                "details": {"model": GEMINI_MODEL, "succeeded": False},
            }
            return None, err, trace

        prompt = (
            "You are the Gemini Advisory Agent inside CropCycle AI. "
            "Return ONLY valid JSON with keys: verdict_headline (string), executive_summary (1 sentence), "
            "consensus_bullets (list of 3 short strings), action_steps (list of 3 objects with day_range, phase, action), "
            "subsidy_guidance (1 short sentence), hindi_summary (2 short sentences in Hindi Devanagari).\n\n"
            f"Farm: {json.dumps(farm)}\n"
            f"Residue tonnes: {residue['estimated_tonnes']}\n"
            f"Top pathways: {json.dumps(pathways[:3])}\n"
            f"Climate equivalents: {json.dumps(equivalents)}\n"
            f"RAG excerpts: {json.dumps([{'title': m['title'], 'excerpt': m['excerpt']} for m in rag_matches])}"
        )

        try:
            response = client.models.generate_content(model=GEMINI_MODEL, contents=prompt)
            raw_text = response.text or ""
            advisory = json.loads(_strip_json_fences(raw_text))
            trace = {
                "step": 7,
                "name": "Gemini Advisory Agent",
                "short_name": "Gemini AI",
                "tool": f"generate_content({GEMINI_MODEL})",
                "metric": "EN + HI ready",
                "status": "completed",
                "duration_ms": max(1, round((time.perf_counter() - t0) * 1000)),
                "summary": advisory.get("verdict_headline", "Generated advisory"),
                "details": {"model": GEMINI_MODEL, "succeeded": True},
            }
            return advisory, None, trace
        except Exception as exc:
            err = f"Gemini API call failed: {exc}"
            trace = {
                "step": 7,
                "name": "Gemini Advisory Agent",
                "short_name": "Gemini AI",
                "tool": f"generate_content({GEMINI_MODEL})",
                "metric": "API error",
                "status": "warning",
                "duration_ms": max(1, round((time.perf_counter() - t0) * 1000)),
                "summary": err,
                "details": {"model": GEMINI_MODEL, "error": str(exc)},
            }
            return None, err, trace


class ValidationOversightAgent:
    """Agent 08: Runs 6 deterministic sanity checks and enforces farmer sign-off."""

    def run(
        self,
        farm: Dict[str, Any],
        residue: Dict[str, Any],
        pathways: List[Dict[str, Any]],
        top_pathway: Dict[str, Any],
        gemini_ok: bool,
    ) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
        t0 = time.perf_counter()
        profile = CROP_PROFILES[farm["crop"]]
        ratio = residue["tonnes_per_acre"] / profile["typical_residue_t_per_acre"]
        unusual = ratio < 0.3 or ratio > 2.4
        affordable = sum(1 for p in pathways if p["within_budget"])
        timely = sum(1 for p in pathways if p["within_window"])

        checks = [
            {
                "id": "chk_input_bounds",
                "rule": "Input Range Check",
                "status": "pass",
                "detail": f"{farm['land_area_acres']} ac {profile['label']} · {farm['state']}",
            },
            {
                "id": "chk_residue_sanity",
                "rule": "Residue Yield Sanity",
                "status": "warning" if unusual else "pass",
                "detail": (
                    f"{residue['tonnes_per_acre']} t/ac deviates from ~{profile['typical_residue_t_per_acre']} t/ac benchmark."
                    if unusual
                    else f"{residue['tonnes_per_acre']} t/ac matches expected crop range."
                ),
            },
            {
                "id": "chk_budget_feasibility",
                "rule": "Budget Feasibility",
                "status": "pass" if affordable > 0 else "warning",
                "detail": f"{affordable}/{len(pathways)} options fit ₹{int(farm['budget_inr']):,}.",
            },
            {
                "id": "chk_sowing_window",
                "rule": "Sowing Window Fit",
                "status": "pass" if timely > 0 else "warning",
                "detail": f"{timely} option(s) finish within {farm['sowing_window_days']} days.",
            },
            {
                "id": "chk_diversion_target",
                "rule": "Zero-Burn Diversion",
                "status": "pass" if top_pathway["diversion_pct"] >= 80 else "warning",
                "detail": f"{top_pathway['diversion_pct']}% diverted ({top_pathway['diverted_tonnes']} t).",
            },
            {
                "id": "chk_human_oversight",
                "rule": "Farmer Sign-Off Gate",
                "status": "warning",
                "detail": (
                    "Verify buyer rate & subsidy slot before booking."
                    if gemini_ok
                    else "AI summary unavailable; review figures manually."
                ),
            },
        ]

        pass_count = sum(1 for c in checks if c["status"] == "pass")
        trace = {
            "step": 8,
            "name": "Validation & Oversight Agent",
            "short_name": "Validator",
            "tool": "verify_guardrail_rules()",
            "metric": f"{pass_count}/{len(checks)} passed",
            "status": "completed",
            "duration_ms": max(1, round((time.perf_counter() - t0) * 1000)),
            "summary": f"{pass_count} passed · {len(checks) - pass_count} review flags",
            "details": {"checks": checks, "human_signoff_required": True},
        }
        return checks, trace


class CropCyclePipeline:
    """Runs all 8 specialized CropCycle AI agents sequentially."""

    def __init__(self):
        self.supervisor = SupervisorAgent()
        self.residue_agent = ResidueAssessmentAgent()
        self.rag_agent = RagRetrievalAgent()
        self.utilisation_agent = AlternativeUtilisationAgent()
        self.economics_agent = CostSubsidyAgent()
        self.climate_agent = EnvironmentalImpactAgent()
        self.gemini_agent = GeminiAdvisoryAgent()
        self.validator = ValidationOversightAgent()

    def execute(self, farm: Dict[str, Any]) -> Dict[str, Any]:
        errors, sup_trace = self.supervisor.run(farm)
        if errors:
            return {"ok": False, "errors": errors, "trace": [sup_trace]}

        residue, res_trace = self.residue_agent.run(farm)
        rag_matches, rag_trace = self.rag_agent.run(farm)
        pathways, util_trace = self.utilisation_agent.run(farm, residue)
        top = pathways[0]
        econ_trace = self.economics_agent.run(farm, top)
        equivalents, climate_trace = self.climate_agent.run(farm, residue, top)
        advisory, gemini_error, llm_trace = self.gemini_agent.run(
            farm, residue, pathways, rag_matches, equivalents
        )
        checks, val_trace = self.validator.run(farm, residue, pathways, top, advisory is not None)

        return {
            "ok": True,
            "input": farm,
            "residue": residue,
            "rag_matches": rag_matches,
            "pathways": pathways,
            "top_pathway": top,
            "equivalents": equivalents,
            "advisory": advisory,
            "gemini_error": gemini_error,
            "validation_checks": checks,
            "trace": [
                sup_trace,
                res_trace,
                rag_trace,
                util_trace,
                econ_trace,
                climate_trace,
                llm_trace,
                val_trace,
            ],
        }


def advisor_chat(question: str, active_result: Optional[Dict[str, Any]] = None) -> Tuple[str, List[Dict[str, Any]]]:
    """Answer farmer/mentor questions grounded in RAG docs and active analysis."""
    crop = active_result["input"]["crop"] if active_result else None
    state = active_result["input"]["state"] if active_result else None
    sources = retrieve_documents(question, crop=crop, state=state, top_k=3)

    client = _get_gemini_client()
    if not client:
        raise RuntimeError("GEMINI_API_KEY is not configured in .env.")

    context = {
        "active_farm": active_result["input"] if active_result else None,
        "top_pathway": active_result["top_pathway"] if active_result else None,
        "sources": [{"title": s["title"], "excerpt": s["excerpt"]} for s in sources],
    }
    prompt = (
        "Answer clearly in under 140 words using the context below. "
        "If asked in Hindi, answer in Hindi.\n\n"
        f"Question: {question}\nContext: {json.dumps(context)}"
    )
    response = client.models.generate_content(model=GEMINI_MODEL, contents=prompt)
    return response.text or "", sources
