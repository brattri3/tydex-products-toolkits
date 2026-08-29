## 2026-08-27T18:12:20Z

You are survey_explorer_be. Read C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\ORIGINAL_REQUEST.md.
Your working directory is C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\survey_explorer_be.
Survey the backend, tests, data, docs, scripts, and root configs:
1. Survey current backend/ (backend/physics/, backend/api/, backend/data/, backend/tests/, backend/benchmarks/), scripts/, docs/ (including LaTeX files and build artifacts), arhive/, project_meta/, root files.
2. Find all occurrences of Python imports that reference backend.physics or backend.api across all python files (in backend, tests, scripts, etc.).
3. Inspect pyproject.toml or setup files, how package discovery should be configured for polarization_engine and api under core/.
4. Inspect pytest setup, test discovery paths, and pytest tests/unit/backend.
5. Check .gitignore and identify all redundant configs, build artifacts (.egg-info/, .coverage, intermediate LaTeX artifacts .aux, .log, .out, .toc, .pdf).
Write handoff.md in your working directory and notify parent with send_message.
