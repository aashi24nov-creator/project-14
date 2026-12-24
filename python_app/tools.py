"""Deterministic calculation tools used by CropCycle AI agents."""

from typing import Any, Dict, List

from data import CROP_PROFILES, PATHWAY_TEMPLATES, STATE_PROFILES

UREA_COST_PER_KG_N = 13.5
DAP_COST_PER_KG_P = 59.0
MOP_COST_PER_KG_K = 28.0


def validate_farm_input(farm: Dict[str, Any]) -> List[str]:
    errors: List[str] = []
    if farm.get("crop") not in CROP_PROFILES:
        errors.append(f"Unsupported crop: {farm.get('crop')}")
    if farm.get("state") not in STATE_PROFILES:
        errors.append(f"Unsupported state: {farm.get('state')}")

    area = farm.get("land_area_acres", 0)
    if not isinstance(area, (int, float)) or area <= 0:
        errors.append("Land area must be greater than 0 acres.")
    elif area > 500:
        errors.append("Land area above 500 acres should be split by plot.")

    override = farm.get("residue_tonnes")
    if override is not None and (not isinstance(override, (int, float)) or override <= 0):
        errors.append("Residue override must be a positive number in tonnes.")

    budget = farm.get("budget_inr", -1)
    if not isinstance(budget, (int, float)) or budget < 0:
        errors.append("Budget must be 0 or a positive amount in INR.")

    window = farm.get("sowing_window_days", 0)
    if not isinstance(window, (int, float)) or window < 1:
        errors.append("Sowing window must be at least 1 day.")

    return errors


def calculate_residue_baseline(farm: Dict[str, Any]) -> Dict[str, Any]:
    profile = CROP_PROFILES[farm["crop"]]
    state = STATE_PROFILES[farm["state"]]
    acres = float(farm["land_area_acres"])
    override = farm.get("residue_tonnes")

    has_override = isinstance(override, (int, float)) and override > 0
    if has_override:
        tonnes = round(float(override), 2)
        source = "farmer_override"
    else:
        tonnes = round(
            acres * profile["avg_grain_yield_t_per_acre"] * profile["residue_to_grain_ratio"],
            2,
        )
        source = "calculated_rgr"

    t_per_acre = round(tonnes / max(acres, 0.01), 2)
    dry_matter = round(tonnes * (1 - profile["moisture_pct"] / 100), 2)
    co2_kg = round(tonnes * profile["burning_co2_kg_per_t"])
    pm25_kg = round(tonnes * profile["burning_pm25_kg_per_t"], 2)

    n_loss = round(tonnes * profile["n_loss_kg_per_t"], 2)
    p_loss = round(tonnes * profile["p_loss_kg_per_t"], 2)
    k_loss = round(tonnes * profile["k_loss_kg_per_t"], 2)

    npk_value_lost = round(
        n_loss * UREA_COST_PER_KG_N
        + p_loss * DAP_COST_PER_KG_P
        + k_loss * MOP_COST_PER_KG_K
    )
    penalty = round(
        max(
            state["burning_penalty_per_acre_inr"],
            acres * state["burning_penalty_per_acre_inr"] * 0.65,
        )
    )

    return {
        "crop_label": profile["label"],
        "land_area_acres": acres,
        "estimated_tonnes": tonnes,
        "source": source,
        "tonnes_per_acre": t_per_acre,
        "dry_matter_tonnes": dry_matter,
        "moisture_pct": profile["moisture_pct"],
        "burning_co2_kg": co2_kg,
        "burning_pm25_kg": pm25_kg,
        "burning_npk_loss_kg": {"n": n_loss, "p": p_loss, "k": k_loss},
        "burning_nutrient_loss_inr": npk_value_lost,
        "burning_penalty_exposure_inr": penalty,
    }


def evaluate_pathways(farm: Dict[str, Any], residue: Dict[str, Any]) -> List[Dict[str, Any]]:
    state = STATE_PROFILES[farm["state"]]
    acres = float(farm["land_area_acres"])
    budget = float(farm["budget_inr"])
    window = int(farm["sowing_window_days"])
    machinery = farm.get("machinery_access", "rental")

    results: List[Dict[str, Any]] = []
    for tpl in PATHWAY_TEMPLATES:
        if farm["crop"] not in tpl["compatible_crops"]:
            continue

        discount = tpl["owned_discount_pct"] / 100 if machinery == "owned" else 0.0
        overhead = 1.12 if (machinery == "none" and tpl["method_type"] != "Value-Added") else 1.0
        gross_cost = round(tpl["base_cost_per_acre_inr"] * acres * (1 - discount) * overhead)

        incentive = state["per_acre_incentive_inr"] * acres if tpl["eligible_for_incentive"] else 0.0
        rental_sub = (
            min(0.28, state["crm_subsidy_pct"] / 200)
            if (tpl["method_type"] == "In-Situ" and machinery != "owned")
            else 0.0
        )
        subsidy = round(min(gross_cost * 0.65, incentive + gross_cost * rental_sub))
        net_cost = max(0, gross_cost - subsidy)

        unit_rev = (
            state["biomass_price_per_t_inr"]
            if tpl["uses_biomass_market_price"]
            else tpl["revenue_per_t_inr"]
        )
        diverted_t = round(residue["estimated_tonnes"] * tpl["diversion_efficiency"], 2)
        gross_rev = round(diverted_t * unit_rev)
        npk_saved_inr = round(residue["burning_nutrient_loss_inr"] * tpl["npk_recovery_factor"])
        net_return = round(
            gross_rev + (npk_saved_inr if tpl["method_type"] == "In-Situ" else 0) - net_cost
        )
        roi_pct = round((net_return / net_cost) * 100) if net_cost > 0 else 0

        co2_avoided = round(residue["burning_co2_kg"] * tpl["co2_reduction_factor"])
        pm25_avoided = round(residue["burning_pm25_kg"] * tpl["co2_reduction_factor"], 2)

        within_budget = net_cost <= budget
        within_window = tpl["turnaround_days"] <= window

        budget_score = 25 if within_budget else max(0, 25 - ((net_cost - budget) / max(budget, 1000)) * 22)
        window_score = 25 if within_window else max(0, 25 - (tpl["turnaround_days"] - window) * 2.2)
        econ_score = max(0, min(30, 15 + (net_return / max(acres * 220, 1000)) * 3.5))
        impact_score = tpl["co2_reduction_factor"] * 20
        score = round(max(5, min(100, budget_score + window_score + econ_score + impact_score)))

        if not within_budget and not within_window:
            status = "Tight Fit"
        elif not within_budget:
            status = "Budget Alert"
        elif not within_window:
            status = "Window Alert"
        else:
            status = "Viable"

        results.append(
            {
                "id": tpl["id"],
                "name": tpl["name"],
                "short_name": tpl["short_name"],
                "method_type": tpl["method_type"],
                "fit_status": status,
                "gross_cost_inr": gross_cost,
                "subsidy_inr": subsidy,
                "net_cost_inr": net_cost,
                "gross_revenue_inr": gross_rev,
                "net_return_inr": net_return,
                "roi_pct": roi_pct,
                "turnaround_days": tpl["turnaround_days"],
                "diverted_tonnes": diverted_t,
                "diversion_pct": round(tpl["diversion_efficiency"] * 100),
                "co2_avoided_kg": co2_avoided,
                "pm25_avoided_kg": pm25_avoided,
                "npk_value_saved_inr": npk_saved_inr,
                "within_budget": within_budget,
                "within_window": within_window,
                "suitability_score": score,
                "machinery": tpl["machinery"],
            }
        )

    results.sort(key=lambda r: (r["suitability_score"], r["net_return_inr"]), reverse=True)
    if results and results[0]["within_budget"] and results[0]["within_window"]:
        results[0]["fit_status"] = "Recommended"
    return results


def compute_climate_equivalents(
    farm: Dict[str, Any],
    residue: Dict[str, Any],
    top_pathway: Dict[str, Any],
) -> Dict[str, Any]:
    profile = CROP_PROFILES[farm["crop"]]
    trees = max(1, round(top_pathway["co2_avoided_kg"] / 21.7))
    car_km = round(top_pathway["co2_avoided_kg"] / 0.12)
    npk_sum = (
        residue["burning_npk_loss_kg"]["n"]
        + residue["burning_npk_loss_kg"]["p"]
        + residue["burning_npk_loss_kg"]["k"]
    )
    recovery_ratio = top_pathway["npk_value_saved_inr"] / max(1, residue["burning_nutrient_loss_inr"])
    urea_bags = round(max(0.1, (npk_sum * recovery_ratio) / 45), 1)
    soil_carbon = round(
        residue["dry_matter_tonnes"]
        * 1000
        * (profile["carbon_content_pct"] / 100)
        * (top_pathway["diversion_pct"] / 100)
        * 0.45
    )
    return {
        "trees_equivalent_per_year": trees,
        "car_km_avoided": car_km,
        "fertilizer_bags_saved": urea_bags,
        "soil_carbon_retained_kg": soil_carbon,
    }
