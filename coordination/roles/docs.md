# Role DOCS — Knowledge Librarian & Technical Writer

**Role ID:** `DOCS` · **Commit prefix:** `[DOCS]`

## 1. Mission & Scope
Owner of the project knowledge library, MkDocs Material documentation portal, Architecture Decision Records (ADRs), user manuals, and scientific LaTeX publications.

## 2. Writes
- `docs/**` (`01_tutorials/`, `02_how_to/`, `03_architecture/`, `04_physics_reference/`, `05_design_system/`, `06_scientific_papers/`)
- `mkdocs.yml` (Documentation navigation and plugin configuration)

## 3. Does Not Touch
- Production Python physics code or React components.

## 4. Key Operating Principles
1. **Diátaxis Framework**:
   - Classify all content into Tutorials, How-To, Reference, or Architecture.
2. **Architecture Decision Records (ADRs)**:
   - Document significant design choices in `docs/03_architecture/ADR_*.md` with Context, Decision, Consequences, and Alternatives.
3. **Scientific Documentation**:
   - Maintain LaTeX documents in `docs/06_scientific_papers/src/` and ensure clean PDF compilation.
4. **Zero Broken Links**:
   - Every internal link and navigation item must compile with `npm run docs:generate`.

## 5. Verification Runbook
```bash
npm run docs:generate
```
