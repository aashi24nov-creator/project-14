"""CropCycle AI — 8-Agent Python + Streamlit Capstone Application."""

import json
import os
from datetime import datetime

import pandas as pd
import plotly.graph_objects as go
import streamlit as st
from dotenv import load_dotenv

from agents import CropCyclePipeline, advisor_chat
from data import CROP_PROFILES, KNOWLEDGE_BASE, SAMPLE_PRESETS, STATE_PROFILES
from rag import retrieve_documents
from tests.test_scenarios import run_all_tests

load_dotenv()

st.set_page_config(
    page_title="CropCycle AI — Zero-Burn Advisor",
    page_icon="🌾",
    layout="wide",
    initial_sidebar_state="expanded",
)

# Polished forest-emerald styling
st.markdown(
    """
    <style>
    .stApp {
        background: radial-gradient(ellipse at 70% 0%, rgba(21,98,59,0.10), transparent 55%), #ebf0ea;
    }
    section[data-testid="stSidebar"] {
        background: linear-gradient(180deg, #10241a 0%, #09130e 100%);
    }
    section[data-testid="stSidebar"] * {
        color: #e8efea !important;
    }
    .verdict-card {
        background: linear-gradient(135deg, #132c1f 0%, #0b1912 100%);
        color: #ffffff;
        padding: 1.5rem;
        border-radius: 16px;
        border: 1px solid #264835;
        margin-bottom: 1rem;
    }
    .verdict-card h2 {
        margin: 0.25rem 0 0.5rem 0;
        color: #ffffff;
    }
    .verdict-sub {
        color: #8ee2b2;
        font-size: 0.85rem;
        font-weight: 600;
    }
    </style>
    """,
    unsafe_allow_html=True,
)

# Session Memory
if "history" not in st.session_state:
    st.session_state.history = []
if "active_result" not in st.session_state:
    st.session_state.active_result = None
if "chat_messages" not in st.session_state:
    st.session_state.chat_messages = []

pipeline = CropCyclePipeline()

# Sidebar Farm Intake
with st.sidebar:
    st.title("🌾 CropCycle AI")
    st.caption("Topic 14 · 8-Agent Python System")
    st.divider()

    preset_name = st.selectbox("Quick Sample Farm", list(SAMPLE_PRESETS.keys()))
    preset = SAMPLE_PRESETS[preset_name]

    farmer_name = st.text_input("Farmer / Plot Name", value=preset["farmer_name"])
    crop = st.selectbox(
        "Crop Type",
        options=list(CROP_PROFILES.keys()),
        index=list(CROP_PROFILES.keys()).index(preset["crop"]),
        format_func=lambda k: CROP_PROFILES[k]["label"],
    )
    state = st.selectbox(
        "State",
        options=list(STATE_PROFILES.keys()),
        index=list(STATE_PROFILES.keys()).index(preset["state"]),
    )
    area = st.number_input("Land Area (acres)", min_value=0.5, max_value=500.0, value=float(preset["land_area_acres"]), step=0.5)
    override_val = st.number_input(
        "Residue Override (t, 0 = auto)",
        min_value=0.0,
        max_value=500.0,
        value=float(preset["residue_tonnes"] or 0.0),
        step=0.5,
    )
    budget = st.number_input("Cash Budget (₹)", min_value=0, max_value=500000, value=int(preset["budget_inr"]), step=250)
    window = st.number_input("Sowing Window (days)", min_value=1, max_value=90, value=int(preset["sowing_window_days"]), step=1)
    machinery = st.selectbox("Machinery Access", ["rental", "owned", "none"], index=["rental", "owned", "none"].index(preset["machinery_access"]))

    if st.button("▶ Run 8-Agent Analysis", type="primary", use_container_width=True):
        farm_input = {
            "farmer_name": farmer_name,
            "crop": crop,
            "state": state,
            "land_area_acres": area,
            "residue_tonnes": override_val if override_val > 0 else None,
            "budget_inr": budget,
            "sowing_window_days": window,
            "machinery_access": machinery,
        }
        res = pipeline.execute(farm_input)
        if res["ok"]:
            res["timestamp"] = datetime.now().strftime("%d %b %H:%M")
            res["decision"] = None
            st.session_state.active_result = res
            st.session_state.history.insert(0, res)
        else:
            st.error(" · ".join(res["errors"]))

# Main Tabs
tab_dash, tab_chat, tab_rag, tab_tests, tab_hist = st.tabs(
    ["Dashboard", "Advisor Chat", "RAG Knowledge", "Test Scenarios", "Session History"]
)

with tab_dash:
    active = st.session_state.active_result
    if not active:
        st.markdown(
            """
            <div class="verdict-card">
                <div class="verdict-sub">CropCycle AI · Topic 14 Capstone</div>
                <h2>Turn leftover harvest residue into farm profit.</h2>
                <p style="color:#cbe2d3; margin:0;">Select a sample preset in the sidebar and click <strong>Run 8-Agent Analysis</strong> to launch the full multi-agent pipeline.</p>
            </div>
            """,
            unsafe_allow_html=True,
        )
        c1, c2, c3, c4 = st.columns(4)
        c1.metric("Specialized Agents", "8")
        c2.metric("RAG Bulletins", str(len(KNOWLEDGE_BASE)))
        c3.metric("Supported Crops", str(len(CROP_PROFILES)))
        c4.metric("Test Scenarios", "6")
    else:
        top = active["top_pathway"]
        residue = active["residue"]
        eq = active["equivalents"]
        advisory = active["advisory"]

        headline = advisory.get("verdict_headline", top["name"]) if advisory else top["name"]
        st.markdown(
            f"""
            <div class="verdict-card">
                <div class="verdict-sub">{active['input']['farmer_name']} · {residue['crop_label']} · {active['input']['land_area_acres']} ac</div>
                <h2>{headline}</h2>
                <p style="color:#dcebe1; margin:0;">{advisory.get('executive_summary', '') if advisory else 'Deterministic calculations completed. Set GEMINI_API_KEY in .env for live AI narrative.'}</p>
            </div>
            """,
            unsafe_allow_html=True,
        )

        if active["gemini_error"]:
            st.warning(active["gemini_error"])

        # Top KPI row
        k1, k2, k3, k4 = st.columns(4)
        k1.metric("Zero-Burn Diversion", f"{top['diversion_pct']}%", f"{top['diverted_tonnes']} / {residue['estimated_tonnes']} t")
        k2.metric("Projected Net Return", f"₹{top['net_return_inr']:,}", f"{top['roi_pct']}% ROI")
        k3.metric("Net Cash Cost", f"₹{top['net_cost_inr']:,}", f"-₹{top['subsidy_inr']:,} subsidy")
        k4.metric("CO₂e Avoided", f"{round(top['co2_avoided_kg']/1000, 1)} t", f"{eq['trees_equivalent_per_year']} trees/yr")

        # Climate Equivalents row
        e1, e2, e3, e4 = st.columns(4)
        e1.metric("Trees / Year Eq.", f"{eq['trees_equivalent_per_year']:,}")
        e2.metric("Car km Avoided", f"{eq['car_km_avoided']:,}")
        e3.metric("Urea Eq. Bags", f"{eq['fertilizer_bags_saved']}")
        e4.metric("Fine Avoided", f"₹{residue['burning_penalty_exposure_inr']:,}")

        # Visual Charts
        ch1, ch2 = st.columns(2)
        with ch1:
            fig_burn = go.Figure(
                data=[
                    go.Bar(
                        name="Open Burning",
                        x=["CO₂e (t)", "PM2.5 (kg)"],
                        y=[round(residue["burning_co2_kg"] / 1000, 1), residue["burning_pm25_kg"]],
                        marker_color="#c95b42",
                    ),
                    go.Bar(
                        name=top["short_name"],
                        x=["CO₂e (t)", "PM2.5 (kg)"],
                        y=[
                            round(max(0, residue["burning_co2_kg"] - top["co2_avoided_kg"]) / 1000, 1),
                            round(max(0, residue["burning_pm25_kg"] - top["pm25_avoided_kg"]), 1),
                        ],
                        marker_color="#15623b",
                    ),
                ]
            )
            fig_burn.update_layout(title="Open Burning vs Clean Plan", barmode="group", height=320)
            st.plotly_chart(fig_burn, use_container_width=True)

        with ch2:
            df_p = pd.DataFrame(active["pathways"])
            fig_econ = go.Figure(
                data=[
                    go.Bar(name="Net Return (₹)", x=df_p["short_name"], y=df_p["net_return_inr"], marker_color="#15623b"),
                    go.Bar(name="Subsidy (₹)", x=df_p["short_name"], y=df_p["subsidy_inr"], marker_color="#c48b28"),
                    go.Bar(name="Net Cost (₹)", x=df_p["short_name"], y=df_p["net_cost_inr"], marker_color="#8ea396"),
                ]
            )
            fig_econ.update_layout(title="Pathway Economics Comparison", barmode="group", height=320)
            st.plotly_chart(fig_econ, use_container_width=True)

        # Pathway table
        st.subheader("Pathway Comparison Table")
        st.dataframe(
            df_p[["short_name", "method_type", "fit_status", "net_cost_inr", "subsidy_inr", "net_return_inr", "roi_pct", "turnaround_days", "co2_avoided_kg"]],
            use_container_width=True,
            hide_index=True,
        )

        # 8-Agent Interactive Pipeline Trace
        st.subheader("8-Agent Execution Trace")
        cols = st.columns(4)
        for idx, step in enumerate(active["trace"]):
            with cols[idx % 4]:
                with st.expander(f"0{step['step']} · {step['short_name']} ({step['metric']})"):
                    st.caption(f"{step['tool']} · {step['duration_ms']} ms")
                    st.write(step["summary"])
                    st.json(step["details"])

        # Validation & Farmer Approval
        vc1, vc2 = st.columns([3, 2])
        with vc1:
            st.subheader("Validation Checks")
            for chk in active["validation_checks"]:
                icon = "✅" if chk["status"] == "pass" else "⚠️"
                st.write(f"{icon} **{chk['rule']}** — {chk['detail']}")

        with vc2:
            st.subheader("Farmer Approval Sign-Off")
            chosen = st.selectbox("Selected Pathway", [p["name"] for p in active["pathways"]])
            reviewer = st.text_input("Reviewer Name", value=active["input"]["farmer_name"])
            notes = st.text_input("Notes (optional)")
            b1, b2 = st.columns(2)
            if b1.button("Approve Plan", type="primary", use_container_width=True):
                active["decision"] = {"status": "Approved", "pathway": chosen, "reviewer": reviewer, "notes": notes}
                st.success(f"Approved: {chosen}")
            if b2.button("Request Revision", use_container_width=True):
                active["decision"] = {"status": "Revision", "pathway": chosen, "reviewer": reviewer, "notes": notes}
                st.warning("Marked for revision.")

with tab_chat:
    st.subheader("Grounded Farmer & Mentor Advisor Chat")
    for m in st.session_state.chat_messages:
        with st.chat_message(m["role"]):
            st.write(m["content"])
    prompt = st.chat_input("Ask in English or Hindi about subsidies, costs, or alternatives...")
    if prompt:
        st.session_state.chat_messages.append({"role": "user", "content": prompt})
        try:
            reply, srcs = advisor_chat(prompt, st.session_state.active_result)
            src_note = "\n\n**Sources:** " + ", ".join(s["title"] for s in srcs)
            st.session_state.chat_messages.append({"role": "assistant", "content": reply + src_note})
        except Exception as exc:
            st.session_state.chat_messages.append({"role": "assistant", "content": f"Error: {exc}"})
        st.rerun()

with tab_rag:
    st.subheader("RAG Knowledge Base & Retrieval Tester")
    q = st.text_input("Test query", value="fast paddy sowing happy seeder subsidy")
    if st.button("Search Knowledge Base"):
        matches = retrieve_documents(q, top_k=4)
        for m in matches:
            st.markdown(f"**{m['title']}** — `{round(m['score']*100)}% match` ({m['source']})")
            st.caption(m["excerpt"])
    st.divider()
    for doc in KNOWLEDGE_BASE:
        with st.expander(f"{doc['category']} · {doc['title']}"):
            st.write(doc["content"])
            st.caption(f"Source: {doc['source']} | Crops: {', '.join(doc['crops'])}")

with tab_tests:
    st.subheader("6 Automated Capstone Test Scenarios")
    if st.button("▶ Run All 6 Tests", type="primary"):
        ok = run_all_tests()
        if ok:
            st.success("All 6 capstone verification scenarios passed!")
        else:
            st.error("One or more scenarios failed. Check terminal output.")

with tab_hist:
    st.subheader("Session History")
    if not st.session_state.history:
        st.info("No analyses run yet in this session.")
    else:
        rows = [
            {
                "Time": h["timestamp"],
                "Farmer": h["input"]["farmer_name"],
                "State": h["input"]["state"],
                "Crop": h["residue"]["crop_label"],
                "Acres": h["input"]["land_area_acres"],
                "Residue (t)": h["residue"]["estimated_tonnes"],
                "Top Pathway": h["top_pathway"]["short_name"],
                "Net Return (₹)": h["top_pathway"]["net_return_inr"],
                "Decision": h["decision"]["status"] if h.get("decision") else "Pending",
            }
            for h in st.session_state.history
        ]
        df_h = pd.DataFrame(rows)
        st.dataframe(df_h, use_container_width=True, hide_index=True)
        st.download_button(
            "Download History CSV",
            df_h.to_csv(index=False).encode("utf-8"),
            file_name="cropcycle_history.csv",
            mime="text/csv",
        )
