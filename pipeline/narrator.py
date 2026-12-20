"""Generate narration audio and subtitles from a video plan.

Experiment 4, step 2: topic-to-video narration pipeline.

Reads projects/<slug>/video_plan.json for the project given via --project,
synthesizes one MP3 and one SRT per scene with edge-tts, measures real
durations with ffprobe, and writes narration metadata back next to the video
plan. Generated media lands under public/generated/<slug>/narration/.
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

import edge_tts

from paths import PROJECT_ROOT, add_project_arg, resolve_project

VOICE = "en-US-AriaNeural"

# 100-ns ticks used by the edge-tts word boundary events.
TICKS_PER_SECOND = 10_000_000

# SRT cue shaping: at most this many words or this much time per cue.
MAX_CUE_WORDS = 8
MAX_CUE_SECONDS = 4.0


def ticks_to_seconds(ticks: int) -> float:
    return ticks / TICKS_PER_SECOND


def format_srt_timestamp(seconds: float) -> str:
    clamped = max(0.0, seconds)
    millis = int(round(clamped * 1000))
    hours, millis = divmod(millis, 3_600_000)
    minutes, millis = divmod(millis, 60_000)
    secs, millis = divmod(millis, 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{millis:03d}"


def msg_field(message: object, name: str):
    """Read a field from an edge-tts stream message (dict or attribute)."""
    if isinstance(message, dict):
        return message.get(name)
    return getattr(message, name, None)


async def synthesize_scene(text: str, mp3_path: Path, srt_path: Path) -> None:
    """Synthesize one scene to MP3 and derive an SRT from word boundaries."""
    communicate = edge_tts.Communicate(text, VOICE, boundary="WordBoundary")

    audio_chunks: list[bytes] = []
    words: list[tuple[float, float, str]] = []  # (start, duration, text)

    async for message in communicate.stream():
        kind = msg_field(message, "type")
        if kind == "audio":
            data = msg_field(message, "data")
            if data:
                audio_chunks.append(bytes(data))
        elif kind in ("WordBoundary", "SentenceBoundary"):
            offset = msg_field(message, "offset")
            duration = msg_field(message, "duration")
            word_text = msg_field(message, "text")
            if offset is None or duration is None or word_text is None:
                continue
            words.append(
                (
                    ticks_to_seconds(int(offset)),
                    ticks_to_seconds(int(duration)),
                    str(word_text),
                )
            )

    mp3_path.write_bytes(b"".join(audio_chunks))
    srt_path.write_text(build_srt(words), encoding="utf-8")


def build_srt(words: list[tuple[float, float, str]]) -> str:
    """Group word timings into readable cues and render SRT content."""
    cues: list[str] = []
    cue_words: list[tuple[float, float, str]] = []
    cue_start = 0.0

    def flush(next_start: float | None = None) -> None:
        if not cue_words:
            return
        last_start, last_duration, _ = cue_words[-1]
        end = last_start + last_duration
        if next_start is not None:
            # Keep the cue on screen until the next cue begins.
            end = max(end, min(next_start - 0.001, end + MAX_CUE_SECONDS))
        text = " ".join(w[2] for w in cue_words)
        cues.append(
            f"{format_srt_timestamp(cue_start)} --> {format_srt_timestamp(end)}\n{text}"
        )
        cue_words.clear()

    for position, (start, duration, text) in enumerate(words):
        if not cue_words:
            cue_start = start
        cue_words.append((start, duration, text))
        span = (start + duration) - cue_start
        sentence_final = text.rstrip().endswith((".", "!", "?"))
        next_start = words[position + 1][0] if position + 1 < len(words) else None
        if len(cue_words) >= MAX_CUE_WORDS or span >= MAX_CUE_SECONDS or sentence_final:
            flush(next_start)
    flush(None)

    blocks = [f"{index}\n{cue}" for index, cue in enumerate(cues, start=1)]
    return "\n\n".join(blocks) + "\n"


def probe_duration_seconds(path: Path) -> float:
    result = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(result.stdout.strip())


async def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    add_project_arg(parser)
    paths = resolve_project(parser.parse_args().project)

    plan = json.loads(paths.video_plan_path.read_text(encoding="utf-8"))
    if plan.get("project") not in (None, paths.slug):
        print(
            f"Warning: plan declares project {plan.get('project')!r} "
            f"but was selected as {paths.slug!r}",
            file=sys.stderr,
        )
    scenes = plan.get("scenes", [])
    if not scenes:
        print(f"No scenes found in {paths.video_plan_path}", file=sys.stderr)
        return 1

    paths.narration_dir.mkdir(parents=True, exist_ok=True)

    scene_entries = []
    for index, scene in enumerate(scenes, start=1):
        scene_id = scene["id"]
        narration = scene["narration"]
        mp3_path = paths.narration_dir / f"scene-{index:02d}.mp3"
        srt_path = paths.narration_dir / f"scene-{index:02d}.srt"

        print(f"Synthesizing {scene_id} -> {mp3_path.name}")
        await synthesize_scene(narration, mp3_path, srt_path)

        duration = probe_duration_seconds(mp3_path)
        scene_entries.append(
            {
                "id": scene_id,
                "title": scene["title"],
                "audioFile": mp3_path.relative_to(PROJECT_ROOT).as_posix(),
                "subtitleFile": srt_path.relative_to(PROJECT_ROOT).as_posix(),
                "durationSeconds": round(duration, 3),
                "narration": narration,
            }
        )
        print(f"  {mp3_path.name}: {duration:.3f}s, {srt_path.name} written")

    metadata = {
        "project": plan.get("project"),
        "voice": VOICE,
        "scenes": scene_entries,
    }
    paths.narration_metadata_path.write_text(
        json.dumps(metadata, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    print(f"Metadata written to {paths.narration_metadata_path}")
    return 0


if __name__ == "__main__":
    import asyncio

    raise SystemExit(asyncio.run(main()))
