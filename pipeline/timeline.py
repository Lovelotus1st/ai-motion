"""Build a deterministic frame timeline for the how-internet-works video.

Experiment 4, step 3: narration-driven timeline.

Reads the video plan and the measured narration metadata, lays each scene out
on a 30 FPS timeline with a fixed breathing-room gap after each scene's
narration, validates that every subtitle cue fits inside its scene, and
writes projects/how-internet-works/timeline.json.
"""

from __future__ import annotations

import json
import math
import re
import sys
from dataclasses import dataclass
from pathlib import Path

FPS = 30
PAD_SECONDS = 0.4
EPSILON_SECONDS = 0.05  # tolerance for subtitle fit checks

PROJECT_ROOT = Path(__file__).resolve().parents[1]
PROJECT_DIR = PROJECT_ROOT / "projects" / "how-internet-works"
VIDEO_PLAN_PATH = PROJECT_DIR / "video_plan.json"
NARRATION_METADATA_PATH = PROJECT_DIR / "narration_metadata.json"
TIMELINE_PATH = PROJECT_DIR / "timeline.json"

# Media assets live under Remotion's public directory; timeline references are
# relative to that directory (staticFile-compatible).
PUBLIC_ROOT = PROJECT_ROOT / "public"

SRT_TIMING_RE = re.compile(
    r"^(\d{2}):(\d{2}):(\d{2}),(\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2}),(\d{3})$"
)


@dataclass
class Cue:
    index: int
    start_seconds: float
    end_seconds: float
    text: str


def to_public_relative(file_ref: str) -> str:
    """Convert a project-relative media path to one relative to public/."""
    posix = file_ref.replace("\\", "/")
    prefix = "public/"
    if posix.startswith(prefix):
        return posix[len(prefix):]
    path = Path(file_ref)
    if path.is_absolute():
        return path.resolve().relative_to(PUBLIC_ROOT).as_posix()
    return str(path.relative_to(PUBLIC_ROOT)).replace("\\", "/")


def parse_srt(path: Path) -> list[Cue]:
    """Parse an SRT file into cues with timestamps relative to its audio."""
    cues: list[Cue] = []
    blocks = re.split(r"\n\s*\n", path.read_text(encoding="utf-8").strip())
    for block in blocks:
        lines = [line for line in block.splitlines() if line.strip()]
        if len(lines) < 2:
            continue
        match = SRT_TIMING_RE.match(lines[1].strip())
        if not match:
            continue
        h1, m1, s1, ms1, h2, m2, s2, ms2 = map(int, match.groups())
        start = ((h1 * 60 + m1) * 60 + s1) + ms1 / 1000
        end = ((h2 * 60 + m2) * 60 + s2) + ms2 / 1000
        cues.append(
            Cue(index=len(cues) + 1, start_seconds=start, end_seconds=end,
                text=" ".join(lines[2:]))
        )
    return cues


def seconds_to_frames(seconds: float) -> int:
    return math.ceil(seconds * FPS - 1e-9)


def main() -> int:
    plan = json.loads(VIDEO_PLAN_PATH.read_text(encoding="utf-8"))
    metadata = json.loads(NARRATION_METADATA_PATH.read_text(encoding="utf-8"))

    narration_by_id = {scene["id"]: scene for scene in metadata["scenes"]}

    scene_entries = []
    failures: list[str] = []
    next_start_frame = 0

    for index, scene in enumerate(plan["scenes"], start=1):
        scene_id = scene["id"]
        narration_meta = narration_by_id.get(scene_id)
        if narration_meta is None:
            failures.append(f"{scene_id}: missing narration metadata")
            continue

        narration_seconds = float(narration_meta["durationSeconds"])
        scene_seconds = narration_seconds + PAD_SECONDS
        duration_frames = seconds_to_frames(scene_seconds)
        start_frame = next_start_frame
        end_frame = start_frame + duration_frames

        # Narration audio begins when the scene begins.
        scene_end_seconds = duration_frames / FPS

        narration_public_rel = to_public_relative(narration_meta["audioFile"])
        subtitle_public_rel = to_public_relative(narration_meta["subtitleFile"])
        subtitle_path = PROJECT_ROOT / narration_meta["subtitleFile"]

        cues = parse_srt(subtitle_path)
        if not cues:
            failures.append(f"{scene_id}: subtitle file has no cues")
        for cue in cues:
            if cue.start_seconds < -EPSILON_SECONDS:
                failures.append(
                    f"{scene_id} cue {cue.index}: starts before scene start"
                )
            if cue.end_seconds > scene_end_seconds + EPSILON_SECONDS:
                failures.append(
                    f"{scene_id} cue {cue.index}: ends at {cue.end_seconds:.3f}s, "
                    f"beyond scene end {scene_end_seconds:.3f}s"
                )

        scene_entries.append(
            {
                "id": scene_id,
                "title": scene["title"],
                "description": scene.get(
                    "visualDescription", scene.get("description", "")
                ),
                "visualType": scene["visualType"],
                "visual": {"nodes": scene.get("visualNodes", [])},
                "startFrame": start_frame,
                "durationInFrames": duration_frames,
                "endFrame": end_frame,
                "startSeconds": round(start_frame / FPS, 3),
                "durationSeconds": round(scene_end_seconds, 3),
                "narrationDurationSeconds": round(narration_seconds, 3),
                "narrationFile": narration_public_rel,
                "subtitleFile": subtitle_public_rel,
                "narrationStartFrame": start_frame,
                "subtitleCues": len(cues),
                "captions": [
                    {
                        "start": round(cue.start_seconds, 3),
                        "end": round(cue.end_seconds, 3),
                        "text": cue.text,
                    }
                    for cue in cues
                ],
            }
        )
        next_start_frame = end_frame

    # Overlap check on the computed layout.
    for previous, current in zip(scene_entries, scene_entries[1:]):
        if current["startFrame"] < previous["endFrame"]:
            failures.append(
                f"{current['id']} starts at frame {current['startFrame']} before "
                f"{previous['id']} ends at frame {previous['endFrame']}"
            )

    total_frames = scene_entries[-1]["endFrame"] if scene_entries else 0
    timeline = {
        "project": plan.get("project"),
        "topic": plan.get("topic"),
        "fps": FPS,
        "paddingSeconds": PAD_SECONDS,
        "totalDurationInFrames": total_frames,
        "totalDurationSeconds": round(total_frames / FPS, 3),
        "scenes": scene_entries,
    }

    if failures:
        print("Timeline validation failed:", file=sys.stderr)
        for failure in failures:
            print(f"  - {failure}", file=sys.stderr)
        return 1

    TIMELINE_PATH.write_text(
        json.dumps(timeline, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )

    print(f"Timeline written to {TIMELINE_PATH}")
    for scene in scene_entries:
        print(
            f"{scene['id']}: frames {scene['startFrame']}-{scene['endFrame']} "
            f"({scene['durationInFrames']} frames, {scene['durationSeconds']}s)"
        )
    print(
        f"Total: {timeline['totalDurationInFrames']} frames, "
        f"{timeline['totalDurationSeconds']}s at {FPS} FPS"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
