"""
Test dashboard.py headless simulation with mock streamlit
"""
import sys
import tempfile
from pathlib import Path
from unittest.mock import MagicMock

mock_st = MagicMock()
# Setup mock context managers for st.tabs, st.columns, st.expander, st.container
class MockContextManager:
    def __enter__(self):
        return MagicMock()
    def __exit__(self, exc_type, exc_val, exc_tb):
        pass

mock_st.tabs.return_value = [MockContextManager() for _ in range(5)]
mock_st.columns.side_effect = lambda n: [MockContextManager() for _ in range(n if isinstance(n, int) else len(n))]
mock_st.expander.return_value = MockContextManager()
mock_st.container.return_value = MockContextManager()
mock_st.sidebar = MagicMock()
mock_st.sidebar.selectbox.return_value = "ORCH"
mock_st.sidebar.checkbox.return_value = True
mock_st.sidebar.button.return_value = False
mock_st.sidebar.text_input.return_value = ""

# Return false for buttons by default
mock_st.button.return_value = False
mock_st.selectbox.return_value = "All"
mock_st.text_input.return_value = ""
mock_st.text_area.return_value = ""
mock_st.radio.return_value = "blocking"

sys.modules["streamlit"] = mock_st

dashboard_dir = Path(r"C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard")
sys.path.insert(0, str(dashboard_dir))

import dashboard

def test_dashboard_simulation():
    with tempfile.TemporaryDirectory() as td:
        coord = Path(td)
        board = coord / "BOARD.md"
        board.write_text("| Role | Status (date) | One-line summary |\n|---|---|---|\n| orch | active (2026-08-20) | summary |\n", encoding="utf-8")
        questions = coord / "QUESTIONS.md"
        questions.write_text("| # | Question | Owner's answer | Type | Status |\n|---|---|---|---|---|\n| Q-1 | text | — | blocking | open |\n", encoding="utf-8")
        handoffs = coord / "HANDOFFS.md"
        handoffs.write_text("## [2026-08-20] FROM orch TO qa — Test\n- What: w\n- Context: c\n- Done when: d\n- **Status:** open\n", encoding="utf-8")
        
        # Test index rebuild
        idx = dashboard.rebuild_index_file(coord)
        assert idx.exists()
        raw_idx = idx.read_text(encoding="utf-8")
        assert "QUESTIONS.md — open (1 of 1)" in raw_idx
        assert "HANDOFFS.md — open or missing status (1 of 1)" in raw_idx
        print("  [OK] rebuild_index_file generated accurate markdown summary")

        # Test coordination dir discovery
        found = dashboard.discover_coordination_dir(coord)
        assert found.exists()
        print("  [OK] discover_coordination_dir located workspace")

        # Mock sidebar path input
        mock_st.sidebar.text_input.return_value = str(coord)

        # Execute main()
        dashboard.main()
        print("  [OK] dashboard.main() executed completely without exception")

if __name__ == "__main__":
    test_dashboard_simulation()
