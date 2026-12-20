"""Shared project-slug path resolution for the pipeline scripts.

Every pipeline script takes the same ``--project <slug>`` argument and
resolves all input and output locations from it, so new topics only need a
``projects/<slug>/video_plan.json`` file. No per-topic scripts.
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]


@dataclass(frozen=True)
class ProjectPaths:
    slug: str
    project_dir: Path
    video_plan_path: Path
    narration_metadata_path: Path
    timeline_path: Path
    narration_dir: Path
    public_root: Path

    @property
    def ts_module_name(self) -> str:
        """Identifier used for the exported Remotion timeline module.

        ``how-internet-works`` -> ``internet``, ``how-gps-works`` -> ``gps``;
        anything else falls back to the slug with dashes stripped.
        """
        core = self.slug
        if core.startswith("how-"):
            core = core[len("how-"):]
        if core.endswith("-works"):
            core = core[: -len("-works")]
        return core.replace("-", "") or self.slug.replace("-", "")


def add_project_arg(parser: argparse.ArgumentParser) -> None:
    parser.add_argument(
        "--project",
        required=True,
        help="Project slug, e.g. how-internet-works or how-gps-works",
    )


def resolve_project(slug: str) -> ProjectPaths:
    if not slug or "/" in slug or "\\" in slug or slug in (".", ".."):
        raise SystemExit(f"Invalid project slug: {slug!r}")

    project_dir = PROJECT_ROOT / "projects" / slug
    video_plan_path = project_dir / "video_plan.json"
    if not video_plan_path.is_file():
        known = sorted(
            p.name
            for p in (PROJECT_ROOT / "projects").iterdir()
            if (p / "video_plan.json").is_file()
        )
        raise SystemExit(
            f"No video plan at {video_plan_path}. Known projects: {', '.join(known)}"
        )

    return ProjectPaths(
        slug=slug,
        project_dir=project_dir,
        video_plan_path=video_plan_path,
        narration_metadata_path=project_dir / "narration_metadata.json",
        timeline_path=project_dir / "timeline.json",
        narration_dir=PROJECT_ROOT / "public" / "generated" / slug / "narration",
        public_root=PROJECT_ROOT / "public",
    )
