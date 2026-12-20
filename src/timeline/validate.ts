import type { CaptionCue, GenericScene, GenericTimeline } from "./types";

/**
 * Structural validation for timelines that arrive from input props
 * (defaultProps, Studio, or --props JSON files). Every rule throws an
 * error that names the offending scene and field, so a bad timeline
 * fails loudly before any frame is rendered instead of inside a scene.
 */

type RawObject = Record<string, unknown>;

const isObject = (value: unknown): value is RawObject =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const invalid = (message: string): Error =>
  new Error(`Invalid timeline: ${message}`);

const requireString = (
  value: unknown,
  where: string,
  field: string,
): string => {
  if (!isNonEmptyString(value)) {
    throw invalid(
      `${where} has a missing or empty "${field}" (expected a non-empty string).`,
    );
  }
  return value;
};

const requirePositiveInteger = (
  value: unknown,
  where: string,
  field: string,
): number => {
  if (!isFiniteNumber(value) || !Number.isInteger(value) || value < 1) {
    throw invalid(
      `${where} has an invalid "${field}" (expected an integer >= 1, got ${String(value)}).`,
    );
  }
  return value;
};

/**
 * Validate a path meant for staticFile(): it must be relative, stay inside
 * public/, and carry no query, fragment, protocol or traversal segments.
 */
const requireStaticPath = (
  value: unknown,
  where: string,
  field: string,
): string => {
  const raw = requireString(value, where, field);
  const path = raw.replace(/\\/g, "/").trim();

  if (path.startsWith("/")) {
    throw invalid(
      `${where} "${field}" must be relative to public/, got an absolute path "${raw}".`,
    );
  }
  if (/^[a-zA-Z]:/.test(path)) {
    throw invalid(
      `${where} "${field}" must be relative to public/, got a Windows path "${raw}".`,
    );
  }
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(path)) {
    throw invalid(
      `${where} "${field}" must be a public/ path, got a URL "${raw}".`,
    );
  }
  if (path.split("/").some((segment) => segment === ".." || segment === ".")) {
    throw invalid(
      `${where} "${field}" must stay inside public/, got traversal in "${raw}".`,
    );
  }
  if (/[?#]/.test(path)) {
    throw invalid(
      `${where} "${field}" must be a plain public/ path, got "${raw}".`,
    );
  }
  return path;
};

const parseCaptions = (value: unknown, where: string): CaptionCue[] => {
  if (!Array.isArray(value)) {
    throw invalid(`${where} "captions" must be an array.`);
  }
  return value.map((cue: unknown, cueIndex: number): CaptionCue => {
    const cueWhere = `${where} caption ${cueIndex}`;
    if (!isObject(cue)) {
      throw invalid(`${cueWhere} must be an object.`);
    }
    if (
      !isFiniteNumber(cue.start) ||
      !isFiniteNumber(cue.end) ||
      cue.start < 0 ||
      cue.end < cue.start
    ) {
      throw invalid(
        `${cueWhere} needs numeric "start"/"end" in seconds with end >= start >= 0 ` +
          `(got start=${String(cue.start)}, end=${String(cue.end)}).`,
      );
    }
    if (!isNonEmptyString(cue.text)) {
      throw invalid(`${cueWhere} has a missing or empty "text".`);
    }
    const { start, end, text } = cue;
    return { start, end, text };
  });
};

const parseScene = (value: unknown, index: number): GenericScene => {
  const where = `scene ${index + 1}`;
  if (!isObject(value)) {
    throw invalid(`${where} must be an object.`);
  }
  const scene: RawObject = value;

  if (!isFiniteNumber(scene.startFrame) || scene.startFrame < 0) {
    throw invalid(
      `${where} has an invalid "startFrame" (got ${String(scene.startFrame)}).`,
    );
  }
  const durationInFrames = requirePositiveInteger(
    scene.durationInFrames,
    where,
    "durationInFrames",
  );
  if (!isFiniteNumber(scene.endFrame) || scene.endFrame < 0) {
    throw invalid(
      `${where} has an invalid "endFrame" (got ${String(scene.endFrame)}).`,
    );
  }
  const expectedEnd = scene.startFrame + durationInFrames;
  if (scene.endFrame !== expectedEnd) {
    throw invalid(
      `${where} has "endFrame" ${String(scene.endFrame)}, but startFrame + ` +
        `durationInFrames is ${expectedEnd}.`,
    );
  }

  const visual: GenericScene["visual"] = (() => {
    if (scene.visual === undefined) return undefined;
    if (!isObject(scene.visual)) {
      throw invalid(`${where} "visual" must be an object.`);
    }
    if (scene.visual.nodes === undefined) return {};
    const nodes = scene.visual.nodes;
    if (
      !Array.isArray(nodes) ||
      !nodes.every((node) => isNonEmptyString(node))
    ) {
      throw invalid(
        `${where} "visual.nodes" must be an array of non-empty strings.`,
      );
    }
    return { nodes };
  })();

  return {
    id: requireString(scene.id, where, "id"),
    title: requireString(scene.title, where, "title"),
    description: isNonEmptyString(scene.description)
      ? scene.description
      : undefined,
    visualType: requireString(scene.visualType, where, "visualType"),
    startFrame: scene.startFrame,
    durationInFrames,
    endFrame: scene.endFrame,
    narrationFile: requireStaticPath(
      scene.narrationFile,
      where,
      "narrationFile",
    ),
    subtitleFile: requireStaticPath(
      scene.subtitleFile,
      where,
      "subtitleFile",
    ),
    visual,
    captions: parseCaptions(scene.captions, where),
  };
};

/** Validate and normalize an unknown timeline value into a GenericTimeline. */
export const parseTimeline = (value: unknown): GenericTimeline => {
  if (!isObject(value)) {
    throw invalid(
      "expected a timeline object with project, topic, fps and scenes.",
    );
  }
  const timeline: RawObject = value;

  const fps = requirePositiveInteger(timeline.fps, "timeline", "fps");
  if (!Array.isArray(timeline.scenes) || timeline.scenes.length === 0) {
    throw invalid('"scenes" must be a non-empty array.');
  }
  const scenes = timeline.scenes;

  return {
    project: requireString(timeline.project, "timeline", "project"),
    topic: requireString(timeline.topic, "timeline", "topic"),
    fps,
    scenes: scenes.map(parseScene),
  };
};
