Copied from https://github.com/NVIDIA/SkillSpector at commit e71ddcfc6b28 (SkillSpector 2.13.7) on 2026-12-03.
Licence: Apache-2.0 (see LICENSE).

SkillSpector is NVIDIA's scanner for agent skills: it reads a skill (its `SKILL.md`, scripts,
dependency files, MCP manifests) and reports known risk patterns — prompt injection, data
exfiltration, privilege escalation, supply chain, persistence, obfuscation — with a 0–100 risk
score. The Owner asked for it to be installed and every skill this project uses to be checked
with it (3 December 2026).

**Copied:** the `skill-inspector` skill (`skills/skill-inspector/SKILL.md`, unchanged): how to
decide whether a skill is safe to install, by SkillSpector's static scan and a reading of the
source together, ending in APPROVE, CAUTION or REJECT. The manifest is written here, in the shape
the other sets use, so the skill is `skillspector:skill-inspector`. Before it was copied it was
read in full and scanned with SkillSpector itself: it is instructions only, with no scripts, and
its two HIGH findings are its own words about self-updaters and generated files, which it tells
the reader to look out for.

**Installed beside it, not in this folder:** the scanner, as a tool environment of its own,
pinned to the same commit:

    uv tool install --python 3.13 "git+https://github.com/NVIDIA/SkillSpector@e71ddcfc6b28bbf56d79f0cf11f8da31f1168823"

That gives `skillspector` on the path. A cloud session's machine is built fresh, so it has to be
installed again in a new session (a few seconds) unless the environment's setup script does it.

**How it is used here:** static scans only, `skillspector scan <dir> --no-llm --format json`.
Its LLM stage sends the skill to a model provider and needs a key; it is not used unless the
Owner asks. The skill's own rule stands: the score is a posture, not a verdict — a static scan of
instructions flags words (a skill that says "never run rm -rf" is flagged for `rm -rf`), so every
HIGH or CRITICAL finding is read in its source before anything is called a risk.

**Left out:** the OpenCode and Pi extensions, the MCP server (`skillspector mcp`), the Docker
image and the batch-scan contrib script. The CLI does all this project needs.
