# System Map Schema (`_meta/schema.md`)

Closed node types, naming conventions, and verification rules for `titan-frontend/map/`.

## Naming convention

- File slugs: `kebab-case.md` (machine-facing).
- Generated indexes: `_index.md` inside each cluster and `processes/`, built solely by `map/_tools/index.py` (never hand-edited).
- Paths inside markdown links are always relative and must resolve cleanly under `python3 -I map/_tools/links.py map`.

## Closed node types

| `type:` | Folder | Template | Required frontmatter |
|---|---|---|---|
| `object` | `objects/<cluster>/` | `_templates/object.md` | `type`, `cluster`, `universe` (`live`/`leftover`/`ghost`), `status` (`verified`/`stale`/`stub`), `verified_date`, `verified_commit`, `entity`, `description` |
| `process` | `processes/` | `_templates/process.md` | `type`, `status`, `verified_date`, `verified_commit`, `consumes` (relative `.md` paths), `produces` (relative `.md` paths), `description` |
| `api-contract` | `cross-repo-api.md` | n/a | `type`, `status`, `verified_date`, `verified_commit`, `description` |

## Verification standard

- `status: verified` requires `verified_date`, `verified_commit`, and direct `path:line` citations verified against source.
- If comments/docs disagree with code, the code wins and the card records the discrepancy explicitly.
- **If you change this** lists first-order **Hits** and **Does not hit** (naming the plausible false neighbor).
