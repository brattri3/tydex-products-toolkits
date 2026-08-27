"""
Test Streamlit components module with mock streamlit
"""
import sys
from unittest.mock import MagicMock
from pathlib import Path

mock_st = MagicMock()
sys.modules["streamlit"] = mock_st

dashboard_dir = Path(r"C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard")
sys.path.insert(0, str(dashboard_dir))

import components

def test_components():
    # Badges
    assert "OPEN" in components.render_status_badge("open")
    assert "DONE" in components.render_status_badge("done")
    assert "TAKEN" in components.render_status_badge("taken")
    assert "MISSING" in components.render_status_badge("missing")
    assert "Blocking" in components.render_type_badge("blocking")
    assert "Non-blocking" in components.render_type_badge("non-blocking")
    assert "Active" in components.render_role_badge("active")
    assert "Idle" in components.render_role_badge("idle")
    
    # KPI Bar
    b_data = [{"status": "active"}, {"status": "idle"}]
    q_data = [{"is_open": True, "is_blocking": True}, {"is_open": False, "is_blocking": False}]
    h_data = [{"is_open": True, "status": "taken", "is_template": False}]
    w_data = [{"worktree": "wt1"}]
    
    # Setup mock columns
    c1, c2, c3, c4 = MagicMock(), MagicMock(), MagicMock(), MagicMock()
    mock_st.columns.return_value = (c1, c2, c3, c4)
    
    components.render_kpi_bar(b_data, q_data, h_data, w_data)
    assert mock_st.columns.called
    assert mock_st.metric.call_count == 4
    print("[PASS] components tested successfully with mock streamlit!")

if __name__ == "__main__":
    test_components()
