"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ReactLenis, useLenis } from "lenis/react";
import { connectGsap } from "@plusguard/gsap-connector";
import { scrollCanvas, releaseScrollCanvas, type FrameSet } from "@plusguard/scroll-canvas";
import { initImage } from "@plusguard/image";
import { initLoadingProgress, startLoading } from "@plusguard/loading-progress";
import { initScrollbar } from "@plusguard/scrollbar";
import "lenis/dist/lenis.css";
import "@plusguard/scroll-canvas/index.css";
import "@plusguard/image/index.css";
import "@plusguard/skeleton/index.css";
import "@plusguard/loading-progress/index.css";
import "@plusguard/scrollbar/index.css";
import "../example.css";
// Demo only: the box at the top left. On a site, leave both out.
import { DemoWait, readWait } from "./DemoWait";
import "../demo.css";

/*
 * scroll-canvas, in practice: the same page as examples/react, the way we would
 * build it on a site — with our other packages doing their part.
 *
 *   skeleton           grey behind each canvas until its first frame is drawn
 *   loading-progress   the line along the top until the scenes' answers are in
 *   image              the picture that stands in for the desktop's film: AVIF or
 *                      JPEG, by width, not asked for while it is not shown
 *   gsap-connector     ScrollTrigger and Lenis on one clock — the package needs
 *                      it, here as in examples/react
 *   scrollbar, Lenis   Plus Scroll: the page's scroll and its bar — what we
 *                      recommend; the page works the same without them
 *
 * On the skeleton every site of ours has: .pg-body > .pg-bodyUp +
 * .pg-bodyDown.
 *
 * Next (App Router). Mount once, high in the tree — the root layout:
 *
 *   <body>
 *       <LoadingLine />
 *       <PlusGuard />
 *       <SmoothScroll />
 *       <Bar />
 *       <GsapConnector />
 *       <div className="pg-body">…</div>
 *   </body>
 *
 * On Next, loading-progress wants to hear of a route change as well:
 * doneLoading(), in its README.
 */
export function PlusGuard() {
    useEffect(() => {
        const stops = [initLoadingProgress(), initImage(), initScrollbar()];
        return () => stops.reverse().forEach((stop) => stop());
    }, []);
    return null;
}

/* Written "loading": it runs from the first paint, and fills once the page has
   loaded and nothing on it is aria-busy any more. */
export function LoadingLine() {
    return <div data-pg-loading-progress="" data-pg-loading-progress-state="loading" suppressHydrationWarning />;
}

/* Plus Scroll, recommended: Lenis and our own bar. Either works without the
   other, and there is nothing to hand over: the bar reads the real scroll, which
   Lenis moves. */
export function SmoothScroll() {
    return (
        <ReactLenis root options={{ autoRaf: true }}>
            <BarPress />
        </ReactLenis>
    );
}

/* The bar taken hold of: a glide still running stops there. */
function BarPress() {
    const lenis = useLenis();
    useEffect(() => {
        if (!lenis) return;
        const onPress = (e: PointerEvent) => {
            if ((e.target as Element).closest('[data-pg-scrollbar=""]')) lenis.scrollTo(lenis.scroll, { immediate: true });
        };
        addEventListener("pointerdown", onPress, true);
        return () => removeEventListener("pointerdown", onPress, true);
    }, [lenis]);
    return null;
}

/* The page's bar: the strip along the edge, the grip you hold, the thumb you
   see. Left out, the browser's own shows. */
export function Bar() {
    return (
        <div data-pg-scrollbar="">
            <div data-pg-scrollbar-grip="">
                <div data-pg-scrollbar-thumb="" />
            </div>
        </div>
    );
}

/* The server, played by a timer: on a site, a fetch. It takes as long as the box
   at the top left says. The line at the top runs meanwhile. */
function useServer(): boolean {
    const [ready, setReady] = useState(false);
    useEffect(() => {
        const done = startLoading();
        const timer = setTimeout(() => {
            setReady(true);
            done();
        }, readWait());
        return () => {
            clearTimeout(timer);
            done();
        };
    }, []);
    return ready;
}

/*
 * GSAP is the site's own — npm install gsap @gsap/react —
 * registered once. gsap-connector's GsapConnector, mounted once in the root
 * layout, joins ScrollTrigger to the page — and to Lenis, where there is
 * one (see its example). This page has its own copy, below.
 *
 * early.js goes in the root layout's <head>, inline (README, React): on a
 * reload with a scene on screen, its frame shows from the first moment.
 * data-pg-scroll-canvas-id names each canvas for it.
 */
gsap.registerPlugin(ScrollTrigger, useGSAP);

export function GsapConnector() {
    const lenis = useLenis();
    useEffect(() => connectGsap({ gsap, ScrollTrigger, lenis }), [lenis]);
    return null;
}

/*
 * The frames live in public/frames: made from a video with tools/convert.html
 * (or exported from a 3D program). Two sets, by name; which one a screen uses is
 * in the CSS:
 *
 *   .scene canvas { --pg-scroll-canvas-set: phone; }
 *   @media (min-width: 48rem) { .scene canvas { --pg-scroll-canvas-set: wide; } }
 *
 * Outside the component: the same object on every render.
 */
type Frames = Record<string, FrameSet>;

export const SOFA: Frames = {
    wide: { src: "/frames/sofa/wide/{0000}.webp", count: 256 },
    phone: { src: "/frames/sofa/phone/{0000}.webp", count: 128 },
};
/* A laptop: 100 frames, 3.3 seconds at 30 a second. */
export const LAPTOP: Frames = {
    wide: { src: "/frames/macbook/wide/{0000}.webp", count: 100 },
    phone: { src: "/frames/macbook/phone/{0000}.webp", count: 50 },
};
/* A desktop: 180 frames, 6 seconds. */
export const DESKTOP: Frames = {
    wide: { src: "/frames/macpro/wide/{0000}.webp", count: 180 },
    phone: { src: "/frames/macpro/phone/{0000}.webp", count: 90 },
};

/*
 * A scene held on screen for five screens of scrolling: the frames play
 * through the whole timeline, a title comes in at 30%, a button at 80%.
 *
 * Held by CSS, not GSAP's pin: the section is six screens tall from the
 * server's HTML, the stage inside it sticky. A pin adds that length only
 * once the script runs — a reload halfway down landed on the shorter page,
 * then everything was pushed down and the scene flashed by. overflow is on
 * the stage: on the section it would stop the sticky.
 *
 *   .scene { height: 600svh; }
 *   .scene .stage { position: sticky; top: 0; height: 100svh; overflow: hidden; }
 *
 * Its frames, title and button are the server's: grey until the first frame is
 * drawn — behind the canvas, which says so itself, so on a reload early.js's
 * picture covers it at once. As tall from the first HTML: the page does not wait.
 *
 * scrub: one smoothing — the site's Lenis glides already, so true with it;
 * 1 without. set and fit set what a stylesheet would: --pg-scroll-canvas-set
 * (which set, rather than the CSS's choice by screen) and
 * --pg-scroll-canvas-fit (cover or contain).
 *
 * useGSAP reverts the timeline and its ScrollTrigger on unmount and, with
 * revertOnUpdate, when a setting changes; the returned function lets
 * scroll-canvas go too — its observers, its frames.
 */
export function ScrollCanvasScene({
    frames = SOFA,
    scrub,
    set,
    fit = "cover",
    extras = true,
}: {
    frames?: Frames;
    scrub?: true | number;
    set?: string;
    fit?: "cover" | "contain";
    extras?: boolean;
}) {
    const scene = useRef<HTMLElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const ready = useServer();
    const lenis = useLenis();
    const smoothing = scrub ?? (lenis ? true : 1);

    useGSAP(
        () => {
            const c = canvas.current;
            if (!c || !ready) return;
            const tl = gsap.timeline({
                // The section's scroll: its top at the screen's top to its
                // bottom at the screen's bottom — five screens.
                scrollTrigger: { id: "scene", trigger: scene.current, start: "top top", end: "bottom bottom", scrub: smoothing },
            });
            tl.add(scrollCanvas(c, { gsap, frames }), 0);
            if (extras) tl.from(".title", { opacity: 0, y: 30, duration: 0.1 }, 0.3).from(".btn", { opacity: 0, y: 40, duration: 0.1 }, 0.8);
            else gsap.set([".title", ".btn"], { opacity: 0 });
            return () => releaseScrollCanvas(c);
        },
        { scope: scene, dependencies: [ready, frames, smoothing, extras], revertOnUpdate: true },
    );

    const style = { "--pg-scroll-canvas-fit": fit, ...(set ? { "--pg-scroll-canvas-set": set } : {}) } as CSSProperties;

    return (
        <section ref={scene} className="scene" aria-busy={!ready}>
            <div className="stage">
                <div className="grey" data-pg-skeleton="" aria-hidden="true" />
                <canvas
                    ref={canvas}
                    id="canvas"
                    data-pg-scroll-canvas-id="sofa"
                    style={style}
                    aria-label="The Yan Yana sofa, taken apart and put together"
                />
                {ready && (
                    <>
                        <p className="title">Every module, more possibilities</p>
                        {/* The tool that made these frames: a video in, frames out. */}
                        <a className="btn" href="../../tools/convert.html" target="_blank" rel="noopener">
                            Make frames from a video →
                        </a>
                    </>
                )}
            </div>
        </section>
    );
}

/*
 * Played once, when it comes into view: play: true. When half the canvas is
 * on screen and every frame is in, it plays by itself — at 30 frames a
 * second, or play.duration — and stops on its last frame. Its timeline is
 * its own, so the caption on it is in seconds.
 *
 * Not everywhere: --pg-scroll-canvas-motion: none rests it on its last
 * frame, and data-pg-scroll-canvas-still lets a picture of its own take its
 * place. Only on a wide Retina screen, in CSS:
 *
 *   #retina canvas { --pg-scroll-canvas-motion: none; }
 *   @media (min-width: 64rem) and (min-resolution: 2x) { #retina canvas { --pg-scroll-canvas-motion: auto; } }
 *   .once .picture { display: none; }
 *   .once:has(canvas[data-pg-scroll-canvas-still="true"]) .picture { display: flex; }
 *
 * Nor when the frames are late: not in within 5 seconds of coming into view
 * (timeout), it rests on the last frame with the caption in.
 */
export function PlayOnce({
    id,
    frames,
    name,
    label,
    caption,
    captionAt,
    tone,
    motion,
    picture,
    badge,
}: {
    id: string;
    frames: Frames;
    name: string;
    label: string;
    caption: string;
    captionAt: number;
    tone: "light" | "dark";
    motion?: "auto" | "none";
    picture?: ReactNode;
    badge: string;
}) {
    const box = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const ready = useServer();

    useGSAP(
        () => {
            const c = canvas.current;
            if (!c || !ready) return;
            gsap.timeline()
                .add(scrollCanvas(c, { gsap, frames, play: true }), 0)
                .from(".caption", { opacity: 0, y: 20, duration: 0.6 }, captionAt);
            return () => releaseScrollCanvas(c);
        },
        { scope: box, dependencies: [ready, frames, motion], revertOnUpdate: true },
    );

    return (
        <div ref={box} id={id} className={`once ${tone}`} aria-busy={!ready}>
            <div className="grey" data-pg-skeleton="" aria-hidden="true" />
            <canvas
                ref={canvas}
                data-pg-scroll-canvas-id={name}
                style={motion ? ({ "--pg-scroll-canvas-motion": motion } as CSSProperties) : undefined}
                aria-label={label}
            />
            {ready && (
                <>
                    {picture && (
                        <div className="picture pg-imageGroup" data-pg-image-frame="">
                            {picture}
                        </div>
                    )}
                    <p className="caption">{caption}</p>
                    <span className="badge">{badge}</span>
                </>
            )}
        </div>
    );
}

/* The desktop's picture, where its film does not play. AVIF where the browser takes
   it, JPEG where not, the file as wide as the box; lazy: not asked for while it is
   not shown. */
export function DesktopPicture() {
    const files = (type: "avif" | "jpg") => [400, 800, 1120].map((w) => `/images/desktop-${w}.${type} ${w}w`).join(", ");
    const sizes = "(min-width: 46rem) 43.5rem, calc(100vw - 2.5rem)";
    return (
        <picture>
            <source type="image/avif" srcSet={files("avif")} sizes={sizes} />
            <img
                data-pg-image=""
                suppressHydrationWarning
                loading="lazy"
                src="/images/desktop-800.jpg"
                srcSet={files("jpg")}
                sizes={sizes}
                width={1120}
                height={840}
                alt="A desktop computer, opened up"
            />
        </picture>
    );
}

/* ---------------------------------------------------------------------
 * The example page, as the static one: the same sections, in the same
 * order, and the same switches in the address — each a link to this page
 * with one value changed, read once the page is on screen.
 * ------------------------------------------------------------------- */

function useQuery(): URLSearchParams {
    const [query, setQuery] = useState(() => new URLSearchParams());
    useEffect(() => setQuery(new URLSearchParams(location.search)), []);
    return query;
}

function Switches({ query, rows }: { query: URLSearchParams; rows: [string, string, [string, string][]][] }) {
    return (
        <div className="switches">
            {rows.map(([label, q, options]) => (
                <div key={q}>
                    <span>{label}</span>
                    {options.map(([v, text]) => {
                        const next = new URLSearchParams(query);
                        if (v) next.set(q, v);
                        else next.delete(q);
                        return (
                            <a key={v} href={`?${next}`} aria-current={(query.get(q) ?? "") === v ? "true" : undefined}>
                                {text}
                            </a>
                        );
                    })}
                </div>
            ))}
        </div>
    );
}

/* What is running, redrawn every frame. (The browser keeps 250 timings by
   default; the panel counts up to 256 frames.) */
function Status() {
    const lenis = useLenis();
    const [text, setText] = useState("");
    useEffect(() => {
        performance.setResourceTimingBufferSize(1000);
        const play = (sel: string) => {
            const c = document.querySelector(sel);
            return `${c?.getAttribute("data-pg-scroll-canvas-play") ?? "asked for"}${c?.getAttribute("data-pg-scroll-canvas-still") === "true" ? ", still" : ""}`;
        };
        let frame = 0;
        const show = () => {
            const canvas = document.getElementById("canvas") as HTMLCanvasElement | null;
            if (canvas) {
                const set = getComputedStyle(canvas).getPropertyValue("--pg-scroll-canvas-set").trim() || "wide";
                const count = SOFA[set]?.count ?? 0;
                const loaded = performance.getEntriesByType("resource").filter((r) => r.name.includes(`/frames/sofa/${set}/`)).length;
                const progress = ScrollTrigger.getById("scene")?.animation?.progress() ?? 0;
                setText(
                    `Lenis  : ${lenis ? "on, via gsap-connector" : "off"}\n` +
                        `set    : ${set} · ${canvas.width}×${canvas.height}px\n` +
                        `loaded : ${Math.min(loaded, count)} / ${count}\n` +
                        `state  : ${canvas.getAttribute("data-pg-scroll-canvas") ?? "asked for"}\n` +
                        `frame  : ${Math.round(progress * (count - 1))}\n` +
                        `once   : ${play("#always canvas")}\n` +
                        `retina : ${play("#retina canvas")}`,
                );
            }
            frame = requestAnimationFrame(show);
        };
        show();
        return () => cancelAnimationFrame(frame);
    }, [lenis]);
    return <div className="status">{text}</div>;
}

export default function InPractice() {
    const query = useQuery();
    const withLenis = query.get("lenis") !== "0";
    const withBar = query.get("bar") !== "0";
    const set = query.get("set") === "wide" || query.get("set") === "phone" ? query.get("set")! : undefined;
    const fit = query.get("fit") === "contain" ? "contain" : "cover";
    const scrubAsked = query.get("scrub");
    const scrub = scrubAsked === "true" ? true : scrubAsked === "1" ? 1 : withLenis ? true : 1;
    const extras = query.get("extras") !== "0";
    const retina = query.get("retina");

    const explain =
        (fit === "cover"
            ? "cover — the frames fill the screen; what is over is cut. "
            : "contain — every frame shown whole, the rest of the screen left to the page. ") +
        (scrub === 1
            ? "scrub: 1 — the frames catch up with the scroll over a second: soft." +
              (withLenis ? " On top of Lenis's glide that is twice: heavy." : "")
            : "scrub: true — the frame is exactly where the scroll is." +
              (withLenis ? " Lenis smooths the scroll itself." : " Without Lenis, a mouse wheel's steps show."));

    return (
        <>
            {/* Demo only: how long the made-up server takes. */}
            <DemoWait />
            <LoadingLine />
            <PlusGuard />
            {withLenis && <SmoothScroll />}
            {withBar && <Bar />}
            <GsapConnector />

            {/* The skeleton: the page in .pg-bodyUp, the footer in .pg-bodyDown. What
                is fixed over the page stands outside it. */}
            <div className="pg-body">
                <div className="pg-bodyUp">
                    <main>
                    <div className="page" data-pg-scrollbar-gutter="">
                        <h1>scroll-canvas</h1>
                        <p>
                            Scroll down: the sofa below comes apart and goes back together with the scroll, forwards and back —
                            256 frames drawn on a canvas, the way Apple&apos;s product pages do it. CSS sticky holds the scene on
                            screen, GSAP&apos;s ScrollTrigger drives the timeline;{" "}
                            <code>scrollCanvas(canvas, {"{ gsap, frames }"})</code> is the sequence&apos;s part of it, and the
                            title and the button are two more tweens on it.
                        </p>
                        <SchemeSwitch />
                        <Switches
                            query={query}
                            rows={[
                                ["Smooth scroll", "lenis", [["", "with Lenis (and gsap-connector)"], ["0", "without Lenis"]]],
                                ["Scrollbar", "bar", [["", "our scrollbar"], ["0", "the browser's"]]],
                                ["Frame set", "set", [["", "by screen — CSS"], ["wide", "wide · 256 × 2176px"], ["phone", "phone · 128 × 1088px"]]],
                                ["Fit", "fit", [["", "cover — fill, cut the rest"], ["contain", "contain — show it all"]]],
                                [
                                    "The frames follow",
                                    "scrub",
                                    [["", "once smoothed — true with Lenis, 1 without"], ["1", "scrub: 1"], ["true", "scrub: true"]],
                                ],
                                ["Also on the timeline", "extras", [["", "a title, a button"], ["0", "the frames alone"]]],
                            ]}
                        />
                        <Status />
                        <p>{explain}</p>
                        <p>↓ Scroll</p>
                        <div style={{ height: "30svh" }} />
                    </div>

                    <ScrollCanvasScene scrub={scrub} set={set} fit={fit} extras={extras} />

                    <div className="page" data-pg-scrollbar-gutter="">
                        <h2>After the scene</h2>
                        <p>
                            Scroll back up: it plays backwards just as smoothly — each frame is a picture already in memory, only
                            drawn. Watch the panel on a slow connection: the first frame comes at once, then frames here and
                            there across the whole sequence, then the gaps between. Until the server has answered and that first
                            frame is drawn, the scene is grey.
                        </p>
                        <div style={{ height: "40svh" }} />

                        <h2>Played once, when it comes into view</h2>
                        <p>
                            <code>play: true</code> — no scroll needed: when half of it is on screen and every frame is in, it
                            plays by itself and stops on its last frame, the way Apple&apos;s hero films do. The caption is on the
                            same timeline, at 2 seconds. Reload to see it again. Frames not in within <code>timeout</code> (5 s)
                            after it came into view: it does not play — the last frame, the caption in. Here it has loaded its
                            frames already as you scrolled near; to see it give up, slow the network in the browser&apos;s tools
                            (Network › Slow 4G, cache off) and reload.
                        </p>
                        <Switches query={query} rows={[["This scene", "once", [["", "plays"], ["still", "rests — motion: none"]]]]} />
                        <PlayOnce
                            id="always"
                            frames={LAPTOP}
                            name="laptop"
                            label="A laptop opening"
                            caption="Opens in seconds"
                            captionAt={2}
                            tone="light"
                            motion={query.get("once") === "still" ? "none" : undefined}
                            badge="still"
                        />

                        <div style={{ height: "50svh" }} />

                        <h2>Only on a wide Retina screen</h2>
                        <p>
                            The same, but CSS says where it moves: <code>--pg-scroll-canvas-motion</code> is <code>none</code>,
                            and <code>auto</code> only in <code>@media (min-width: 64rem) and (min-resolution: 2x)</code> — on a
                            phone, or a screen that is not Retina, it rests, and <code>data-pg-scroll-canvas-still=&quot;true&quot;</code> lets a picture of its own take its
                            place.
                        </p>
                        <Switches
                            query={query}
                            rows={[
                                [
                                    "This screen",
                                    "retina",
                                    [["", "as it is — CSS decides"], ["play", "plays — as on a wide Retina"], ["still", "rests — as on a phone"]],
                                ],
                            ]}
                        />
                        <PlayOnce
                            id="retina"
                            frames={DESKTOP}
                            name="desktop"
                            label="A desktop computer, turning and coming apart"
                            caption="Every part, in its place"
                            captionAt={4}
                            tone="dark"
                            motion={retina === "play" ? "auto" : retina === "still" ? "none" : undefined}
                            picture={<DesktopPicture />}
                            badge="a picture, not the film"
                        />
                        <div style={{ height: "60svh" }} />
                    </div>
                    </main>
                </div>
                <div className="pg-bodyDown">
                    <footer data-pg-scrollbar-gutter="">A footer, kept to the bottom of the screen on a short page.</footer>
                </div>
            </div>
        </>
    );
}

/* ---------- The example's own: the colour scheme, one for every example ---- */

function SchemeSwitch() {
    const [choice, setChoice] = useScheme();
    // Before the paint, not after it: no flash of the other one.
    useLayoutEffect(() => {
        const system = matchMedia("(prefers-color-scheme: dark)");
        const apply = () => {
            const dark = choice === "dark" || (choice === "system" && system.matches);
            document.documentElement.dataset.scheme = dark ? "dark" : "light";
        };
        apply();
        system.addEventListener("change", apply);
        return () => system.removeEventListener("change", apply);
    }, [choice]);
    return (
        <div className="scheme" role="group" aria-label="Colour scheme">
            {["system", "light", "dark"].map((c) => (
                <button key={c} type="button" aria-pressed={c === choice} onClick={() => setChoice(c)}>
                    {c[0].toUpperCase() + c.slice(1)}
                </button>
            ))}
        </div>
    );
}

function useScheme() {
    const value = useSyncExternalStore(
        listen,
        () => localStorage.getItem("pg-example-scheme") || "system",
        () => "system",
    );
    const set = (next: string) => {
        localStorage.setItem("pg-example-scheme", next);
        dispatchEvent(new Event("pg-example:kept"));
    };
    return [value, set] as const;
}
function listen(changed: () => void) {
    addEventListener("storage", changed);
    addEventListener("pg-example:kept", changed);
    return () => {
        removeEventListener("storage", changed);
        removeEventListener("pg-example:kept", changed);
    };
}
