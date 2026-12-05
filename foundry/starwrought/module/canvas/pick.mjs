/**
 * STARWROUGHT: one click on the map (0.48.0; Strike at a square, ruling 554).
 *
 * `pickPoint()` asks the user for a place on the scene shown and answers it in scene pixels, or
 * null when the user backs out (a right-click, or Escape). While it waits, a transparent sheet lies
 * over the whole scene and takes the click, so the click selects no token and starts no drag. One
 * pick at a time: a second call while one waits backs the first out.
 *
 * Nothing here knows what the point is for.
 */

/** The pick that is waiting, so a second one can back it out. */
let waiting = null;

/** Where the sheet sorts among the interface group's layers: above them all. */
const PICK_Z = 100000;

/**
 * Ask for one point of the scene shown.
 * @param {object} [options]
 * @param {string} [options.hint]  Said as a notice while the pick waits.
 * @returns {Promise<{x: number, y: number}|null>}
 */
export function pickPoint({ hint = "" } = {}) {
  if (!globalThis.canvas?.ready || !canvas.stage) return Promise.resolve(null);
  if (waiting) waiting(null);
  return new Promise(resolve => {
    const sheet = new PIXI.Container();
    sheet.eventMode = "static";
    sheet.cursor = "crosshair";
    sheet.hitArea = canvas.dimensions.rect;
    // ABOVE EVERY LAYER. The interface group sorts its children by zIndex at the next frame (the
    // token layer is 200, the controls 1000), so a sheet left at 0 sinks under the tokens and a
    // click on a square with a token in it selects the token and picks nothing.
    sheet.zIndex = PICK_Z;
    let notice = null;

    const done = value => {
      if (waiting !== done) return;
      waiting = null;
      window.removeEventListener("keydown", onKey, true);
      sheet.off("pointerdown", onDown);
      try { sheet.destroy(); } catch { /* the canvas was torn down under the pick */ }
      try { if (notice) ui.notifications.remove?.(notice); } catch { /* an older notice API */ }
      resolve(value);
    };
    const onDown = event => {
      event.stopPropagation();
      // The left button picks; anything else backs out.
      if (event.button !== 0) return done(null);
      const point = event.getLocalPosition(canvas.stage);
      done({ x: Math.round(point.x), y: Math.round(point.y) });
    };
    const onKey = event => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      done(null);
    };

    waiting = done;
    sheet.on("pointerdown", onDown);
    window.addEventListener("keydown", onKey, true);
    (canvas.interface ?? canvas.stage).addChild(sheet);
    if (hint) notice = ui.notifications.info(hint, { permanent: true });
  });
}
