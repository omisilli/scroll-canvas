/*
 * scroll-canvas — early.js: on a reload, the scene's picture from the start.
 *
 * A canvas is empty until scrollCanvas() has run and its frame has come in
 * — a moment after the page is drawn. On a reload with a scene on screen,
 * the browser puts the page back where it was at once, but the picture
 * comes a moment later: its section's ground first, then the laptop.
 *
 * scrollCanvas() notes, as the page is left, the frame each named canvas
 * (data-pg-scroll-canvas-id) was showing — only those on screen. This
 * little script reads that before anything is drawn and, for each:
 *   - asks for the frame at once — a preload, ahead of the scripts;
 *   - puts it behind the canvas as its background, centred and sized by
 *     --pg-scroll-canvas-fit (cover or contain) — as scrollCanvas() draws
 *     it, so the picture does not move when the canvas takes over.
 * scrollCanvas() takes both away once it has drawn its first frame.
 *
 * Only on a reload or Back/Forward to the same address, where the browser
 * restores the scroll, and at the same window width — another width may
 * mean another frame set. A fresh visit starts at the top, where the scene
 * is not.
 *
 * A classic script in <head> — not deferred, not a module: this file from
 * the CDN as its src, or its text written inline there (README). No
 * dependencies; nothing to call. Nothing here may spell the tag that ends
 * a script, so that the text can be inlined as it is.
 */
(function () {
    var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    var type = nav ? nav.type : "";
    if (type !== "reload" && type !== "back_forward") return;
    if (history.scrollRestoration === "manual") return;
    var saved;
    try {
        saved = JSON.parse(sessionStorage.getItem("pg-scroll-canvas-early") || "{}")[location.pathname + location.search];
    } catch (e) {
        return;
    }
    if (!saved || typeof saved !== "object") return;
    for (var id in saved) {
        var frame = saved[id];
        if (!frame || typeof frame.src !== "string" || frame.width !== innerWidth) continue;
        // Both marked with the canvas's name: scrollCanvas() finds them by it.
        var link = document.createElement("link");
        link.rel = "preload";
        link.as = "image";
        link.href = frame.src;
        link.setAttribute("data-pg-scroll-canvas-early", id);
        document.head.appendChild(link);
        var style = document.createElement("style");
        style.setAttribute("data-pg-scroll-canvas-early", id);
        style.textContent =
            "canvas[data-pg-scroll-canvas-id=" + JSON.stringify(id) + "]{background:url(" + JSON.stringify(frame.src) +
            ") center/var(--pg-scroll-canvas-fit,cover) no-repeat content-box}";
        document.head.appendChild(style);
    }
})();
