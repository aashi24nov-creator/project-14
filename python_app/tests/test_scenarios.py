"""Six automated capstone verification scenarios for CropCycle AI."""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from agents import CropCyclePipeline


def run_all_tests() -> bool:
    pipeline = CropCyclePipeline()
    passed = 0
    total = 6

    # 1. Standard Punjab Wheat
    res1 = pipeline.execute({
        "farmer_name": "Gurpreet Singh",
        "crop": "wheat",
        "land_area_acres": 5,
        "residue_tonnes": 14.5,
        "state": "Punjab",
        "budget_inr": 5000,
        "sowing_window_days": 15,
        "machinery_access": "rental",
    })
    ok1 = res1["ok"] and len(res1["trace"]) == 8 and res1["top_pathway"]["diversion_pct"] >= 85
    print(f"[{'PASS' if ok1 else 'FAIL'}] Scenario 1: Standard Punjab Wheat ({res1['top_pathway']['short_name']})")
    passed += int(ok1)

    # 2. Urgent Haryana Paddy
    res2 = pipeline.execute({
        "farmer_name": "Rajesh Malik",
        "crop": "paddy",
        "land_area_acres": 8,
        "residue_tonnes": None,
        "state": "Haryana",
        "budget_inr": 12000,
        "sowing_window_days": 7,
        "machinery_access": "rental",
    })
    ok2 = res2["ok"] and res2["top_pathway"]["turnaround_days"] <= 7
    print(f"[{'PASS' if ok2 else 'FAIL'}] Scenario 2: Urgent Haryana Paddy ({res2['top_pathway']['turnaround_days']}d)")
    passed += int(ok2)

    # 3. Marginal Low-Budget UP Farm
    res3 = pipeline.execute({
        "farmer_name": "Sunita Devi",
        "crop": "paddy",
        "land_area_acres": 2,
        "residue_tonnes": None,
        "state": "Uttar Pradesh",
        "budget_inr": 1800,
        "sowing_window_days": 24,
        "machinery_access": "none",
    })
    ok3 = res3["ok"] and res3["top_pathway"]["diversion_pct"] >= 85
    print(f"[{'PASS' if ok3 else 'FAIL'}] Scenario 3: Marginal Low-Budget UP ({res3['top_pathway']['short_name']})")
    passed += int(ok3)

    # 4. Maharashtra Woody Cotton Stalks (fodder must be excluded)
    res4 = pipeline.execute({
        "farmer_name": "Anil Deshmukh",
        "crop": "cotton",
        "land_area_acres": 6,
        "residue_tonnes": None,
        "state": "Maharashtra",
        "budget_inr": 14000,
        "sowing_window_days": 20,
        "machinery_access": "rental",
    })
    fodder_included = any(p["id"] == "fodder_silage" for p in res4["pathways"])
    ok4 = res4["ok"] and not fodder_included
    print(f"[{'PASS' if ok4 else 'FAIL'}] Scenario 4: Maharashtra Cotton Fodder Exclusion")
    passed += int(ok4)

    # 5. Extreme Residue Sanity Warning
    res5 = pipeline.execute({
        "farmer_name": "Sanity Test",
        "crop": "wheat",
        "land_area_acres": 2,
        "residue_tonnes": 45,
        "state": "Punjab",
        "budget_inr": 8000,
        "sowing_window_days": 14,
        "machinery_access": "owned",
    })
    sanity = next(c for c in res5["validation_checks"] if c["id"] == "chk_residue_sanity")
    ok5 = res5["ok"] and sanity["status"] == "warning"
    print(f"[{'PASS' if ok5 else 'FAIL'}] Scenario 5: Extreme Residue Sanity Flag ({sanity['status']})")
    passed += int(ok5)

    # 6. Invalid Zero-Area Input Guardrail
    res6 = pipeline.execute({
        "farmer_name": "Invalid Test",
        "crop": "paddy",
        "land_area_acres": 0,
        "residue_tonnes": None,
        "state": "Punjab",
        "budget_inr": -500,
        "sowing_window_days": 0,
        "machinery_access": "rental",
    })
    ok6 = (not res6["ok"]) and len(res6["errors"]) >= 1
    print(f"[{'PASS' if ok6 else 'FAIL'}] Scenario 6: Invalid Input Blocked ({len(res6.get('errors', []))} errors)")
    passed += int(ok6)

    print(f"\nResult: {passed}/{total} scenarios passed.")
    return passed == total


def test_all_scenarios():
    assert run_all_tests(), "One or more capstone scenarios failed."


if __name__ == "__main__":
    ok = run_all_tests()
    sys.exit(0 if ok else 1)
