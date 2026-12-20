import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

/**
 * Media existence guard. Remotion only reports missing public/ files deep
 * inside the render bundle; delaying the render until each referenced
 * narration file responds lets us cancel with an error that names the scene
 * and the exact path instead. Results are cached per path so replays of
 * the same timeline do not re-fetch.
 */

const verifiedPaths = new Set<string>();

export const ensureStaticMediaExists = (
  sceneId: string,
  path: string,
): void => {
  if (verifiedPaths.has(path)) return;

  const handle = delayRender(
    `Verifying media file "${path}" referenced by scene "${sceneId}".`,
  );
  verifiedPaths.add(path);

  fetch(staticFile(path))
    .then((response: Response) => {
      if (!response.ok) {
        cancelRender(
          new Error(
            `Scene "${sceneId}" references media file "${path}", which was not ` +
              `found under public/ (HTTP ${response.status}). Generate the ` +
              `narration audio before rendering this timeline.`,
          ),
        );
        return;
      }
      continueRender(handle);
    })
    .catch((error: unknown) => {
      cancelRender(
        new Error(
          `Scene "${sceneId}" references media file "${path}", which could not ` +
            `be loaded from public/: ${String(error)}`,
        ),
      );
    });
};
