"""Generate the narration track for the AIMotion video.

Uses Edge-TTS (Microsoft neural voices) to synthesise the narration script,
measures the real duration of the resulting MP3 with ffprobe, and emits
consumable timing data:

  public/narration/draft.mp3        narration audio (draft)
  public/narration/subtitles.srt     caption file for reference/inspection
  public/narration/GENERATED.md      provenance note (voice, text, tool)
  src/narrationTimings.ts            typed timings imported by the video code

Word-boundary timestamps emitted by Edge-TTS drive the sentence and caption
timings; if they are unavailable the script falls back to proportional
(char-count) timing over the ffprobe-measured duration.

Run from the project root:  python scripts/generate_narration.py
"""

from __future__ import annotations

import asyncio
import json
import pathlib
import subprocess
import sys

import edge_tts

ROOT = pathlib.Path(__file__).resolve().parents[1]

SCRIPT_TEXT = (
    "Artificial intelligence finds patterns in information. "
    "By recognizing relationships, it can connect ideas "
    "and make predictions. These connections help AI "
    "produce useful results."
)

# Sentence-level script (what the narration says, split for timing analysis).
SENTENCES = [
    "Artificial intelligence finds patterns in information.",
    "By recognizing relationships, it can connect ideas and make predictions.",
    "These connections help AI produce useful results.",
]

VOICE = "en-US-AriaNeural"  # English (US) neural voice.
RATE = "+2%"  # slightly brisk, keeps the piece tight.
MAX_CAPTION_WORDS = 7  # caption chunks for readable subtitles.

TICKS_PER_SECOND = 1e7  # Edge-TTS word offsets are in 100 ns ticks.


def ffprobe_duration_seconds(path: pathlib.Path) -> float:
    """Measure the true duration of an audio file with ffprobe."""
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


async def synthesize(audio_path: pathlib.Path) -> list[dict]:
    """Synthesize the narration and collect word-boundary timestamps."""
    words: list[dict] = []
    communicate = edge_tts.Communicate(SCRIPT_TEXT, VOICE, rate=RATE, boundary="WordBoundary")
    with open(audio_path, "wb") as handle:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                handle.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                start = chunk["offset"] / TICKS_PER_SECOND
                duration = chunk["duration"] / TICKS_PER_SECOND
                words.append(
                    {"text": chunk["text"], "start": start, "end": start + duration}
                )
    return words


def build_sentences(words: list[dict], duration: float) -> list[dict]:
    """Group word timestamps into sentences.

    Falls back to proportional (character-count) timing when the word
    boundaries are missing or do not line up with the script word counts.
    """
    sentence_word_counts = [len(s.split()) for s in SENTENCES]
    total_script_words = sum(sentence_word_counts)

    usable = words if len(words) == total_script_words else []

    sentences: list[dict] = []
    cursor = 0.0
    word_index = 0
    for sentence, count in zip(SENTENCES, sentence_word_counts):
        span = duration * len(sentence) / len(SCRIPT_TEXT)
        if usable:
            group = usable[word_index : word_index + count]
            word_index += count
            start = group[0]["start"]
            end = group[-1]["end"]
        else:
            start, end = cursor, cursor + span
            cursor = end
        sentences.append({"text": sentence, "start": round(start, 3), "end": round(end, 3)})
    return sentences


def build_captions(words: list[dict], sentences: list[dict], duration: float) -> list[dict]:
    """Split sentences into short caption chunks with word-level timings."""
    sentence_word_counts = [len(s.split()) for s in SENTENCES]
    total_script_words = sum(sentence_word_counts)
    usable = words if len(words) == total_script_words else []

    captions: list[dict] = []
    word_index = 0
    for sentence, count in zip(SENTENCES, sentence_word_counts):
        group = usable[word_index : word_index + count]
        word_index += count
        if group:
            # Chunk the sentence's words, honouring the word timestamps.
            chunks = [
                group[i : i + MAX_CAPTION_WORDS]
                for i in range(0, len(group), MAX_CAPTION_WORDS)
            ]
            for chunk in chunks:
                captions.append(
                    {
                        "text": " ".join(w["text"] for w in chunk),
                        "start": round(chunk[0]["start"], 3),
                        "end": round(chunk[-1]["end"], 3),
                    }
                )
        else:
            # Proportional fallback across the sentence span.
            info = sentences[SENTENCES.index(sentence)]
            span = info["end"] - info["start"]
            pieces = max(1, round(count / MAX_CAPTION_WORDS + 0.5))
            for i in range(pieces):
                start = info["start"] + span * i / pieces
                end = info["start"] + span * (i + 1) / pieces
                word_slice = sentence.split()[
                    i * MAX_CAPTION_WORDS : (i + 1) * MAX_CAPTION_WORDS
                ]
                if not word_slice:
                    continue
                captions.append(
                    {
                        "text": " ".join(word_slice),
                        "start": round(start, 3),
                        "end": round(end, 3),
                    }
                )
    # Ignore degenerate zero-length spans.
    return [c for c in captions if c["end"] > c["start"]]


def srt_timestamp(seconds: float) -> str:
    ms = int(round(seconds * 1000))
    hours, ms = divmod(ms, 3_600_000)
    minutes, ms = divmod(ms, 60_000)
    secs, ms = divmod(ms, 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{ms:03d}"


def write_srt(path: pathlib.Path, captions: list[dict]) -> None:
    lines = []
    for index, caption in enumerate(captions, start=1):
        lines.append(str(index))
        lines.append(
            f"{srt_timestamp(caption['start'])} --> {srt_timestamp(caption['end'])}"
        )
        lines.append(caption["text"])
        lines.append("")
    path.write_text("\n".join(lines), encoding="utf-8")


def write_timings_module(path: pathlib.Path, payload: dict) -> None:
    module = f"""// AUTO-GENERATED by scripts/generate_narration.py - do not edit by hand.
// Timings are relative to the start of the narration audio file.

export type NarrationSpan = {{ text: string; start: number; end: number }};

export const NARRATION = {json.dumps(payload, indent=2)} as {{
  file: string;
  voice: string;
  durationSeconds: number;
  sentences: NarrationSpan[];
  captions: NarrationSpan[];
}};
"""
    path.write_text(module, encoding="utf-8")


def write_provenance(path: pathlib.Path, duration: float, word_count: int) -> None:
    path.write_text(
        "\n".join(
            [
                "# Narration provenance",
                "",
                "Generated locally with Edge-TTS (Microsoft neural voices);",
                "no third-party recording is used, so there is no external",
                "audio license to clear for this track.",
                "",
                f"- Voice: `{VOICE}` (English, United States, neural)",
                f"- Text: the approved narration script ({len(SENTENCES)} sentences)",
                f"- Speaking rate: {RATE}",
                f"- Measured duration (ffprobe): {duration:.3f} s",
                f"- Word timestamps captured: {word_count}",
                "",
                "Regenerate with `python scripts/generate_narration.py`.",
            ]
        ),
        encoding="utf-8",
    )


async def main() -> None:
    narration_dir = ROOT / "public" / "narration"
    narration_dir.mkdir(parents=True, exist_ok=True)
    audio_path = narration_dir / "draft.mp3"

    print(f"Synthesizing narration with {VOICE} ...")
    words = await synthesize(audio_path)

    duration = ffprobe_duration_seconds(audio_path)
    print(f"Measured narration duration: {duration:.3f} s")
    print(f"Word boundary timestamps captured: {len(words)}")

    sentences = build_sentences(words, duration)
    captions = build_captions(words, sentences, duration)

    write_srt(narration_dir / "subtitles.srt", captions)
    write_provenance(narration_dir / "GENERATED.md", duration, len(words))
    write_timings_module(
        ROOT / "src" / "narrationTimings.ts",
        {
            "file": "narration/draft.mp3",
            "voice": VOICE,
            "durationSeconds": round(duration, 3),
            "sentences": sentences,
            "captions": captions,
        },
    )

    for sentence in sentences:
        print(f"  {sentence['start']:6.3f}s -> {sentence['end']:6.3f}s  {sentence['text']}")
    print(f"Wrote {len(captions)} caption chunks.")
    print("Done.")


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except Exception as error:  # surface a clean failure for CI-style runs
        print(f"narration generation failed: {error}", file=sys.stderr)
        raise
