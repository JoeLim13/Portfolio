"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { createBackdrop, createTitle, createTrail } from "./gl";

// Behaviour only: the page itself is server-rendered HTML in app/page.js.
export default function Experience() {
  const canvasRef = useRef(null);
  const countRef = useRef(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const root = document.documentElement;
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => gsap.utils.toArray(s);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const off = new AbortController();
    const on = (el, type, fn) => el.addEventListener(type, fn, { signal: off.signal });
    const cleanups = [];
    let cancelled = false;

    // ---- project previews: the thumbnail grows into a large frame, the strip drops into a filmstrip below it
    const viewer = $(".viewer");
    const stage = viewer.querySelector(".viewer-stage");
    const frame = viewer.querySelector(".viewer-frame");
    const strip = viewer.querySelector(".viewer-strip");
    const count = viewer.querySelector(".viewer-count");
    const speed = (s) => (reduce ? 0 : s);
    const pointer = { x: 0, y: 0 };
    let lenis;
    let shown = null;
    let parked = null; // where the pointer was on close, so the preview does not reopen under it
    let opener = 0;
    let closer = 0;
    const siblings = () => [...shown.parentElement.children];
    const hide = () => {
      if (!shown) return;
      shown = null;
      parked = { ...pointer };
      clearTimeout(closer);
      closer = 0;
      root.classList.remove("viewing");
      gsap.to(viewer, { autoAlpha: 0, duration: speed(0.4), ease: "power2.out", overwrite: true, onComplete: () => frame.replaceChildren() });
    };
    const show = (button) => {
      if (button === shown || Math.abs(lenis?.velocity ?? 0) > 5) return;
      const opening = !shown;
      shown = button;
      const all = siblings();
      const img = new Image();
      img.alt = "";
      img.src = button.dataset.shot;
      if (opening) {
        root.classList.add("viewing");
        frame.replaceChildren(img);
        strip.replaceChildren(...all.map((b) => {
          const thumb = Object.assign(document.createElement("button"), { type: "button", tabIndex: -1 });
          thumb.append(Object.assign(new Image(), { alt: "", src: b.dataset.shot }));
          return thumb;
        }));
        // start each piece exactly where its thumbnail sits on the page
        const from = (el, source) => {
          gsap.killTweensOf(el);
          gsap.set(el, { clearProps: "transform" });
          const a = source.getBoundingClientRect();
          const b = el.getBoundingClientRect();
          return { x: a.left + a.width / 2 - b.left - b.width / 2, y: a.top + a.height / 2 - b.top - b.height / 2, scale: a.width / b.width };
        };
        const still = { x: 0, y: 0, scale: 1 };
        gsap.to(viewer, { autoAlpha: 1, duration: speed(0.4), ease: "expo.out", overwrite: true });
        gsap.fromTo(frame, from(frame, button), { ...still, duration: speed(1), ease: "expo.out" });
        gsap.fromTo(img, { filter: "blur(14px)" }, { filter: "blur(0px)", duration: speed(0.8), ease: "power2.out" });
        [...strip.children].forEach((thumb, i) =>
          gsap.fromTo(thumb, from(thumb, all[i]), { ...still, duration: speed(0.9), delay: speed(i * 0.03), ease: "expo.out" }));
      } else {
        // moving along the strip: the next image develops on top of the last one
        frame.append(img);
        gsap.fromTo(img, { opacity: 0, scale: 1.06, filter: "blur(18px)" }, {
          opacity: 1, scale: 1, filter: "blur(0px)", duration: speed(0.6), ease: "power3.out",
          onComplete: () => { while (frame.firstChild && frame.firstChild !== img && frame.contains(img)) frame.firstChild.remove(); },
        });
      }
      const index = all.indexOf(button);
      [...strip.children].forEach((thumb, i) => thumb.toggleAttribute("data-current", i === index));
      count.textContent = `${button.parentElement.dataset.name} ${index + 1}/${all.length}`;
    };
    $$(".shots").forEach((shots) => {
      let target = null;
      on(shots, "pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        Object.assign(pointer, { x: e.clientX, y: e.clientY });
        if (parked && Math.hypot(e.clientX - parked.x, e.clientY - parked.y) < 60) return;
        parked = null;
        target = e.target.closest("[data-shot]") ?? target;
        // a short pause, so crossing the strip on the way elsewhere does not open it
        if (target && !opener) opener = setTimeout(() => { opener = 0; show(target); }, 90);
      });
      on(shots, "pointerleave", () => { clearTimeout(opener); opener = 0; target = null; });
      on(shots, "focusin", (e) => e.target.matches(":focus-visible") && show(e.target));
      on(shots, "focusout", (e) => !shots.contains(e.relatedTarget) && hide());
      on(shots, "click", (e) => { const b = e.target.closest("[data-shot]"); if (b) show(b); });
    });
    const pick = (e) => {
      const i = [...strip.children].indexOf(e.target.closest(".viewer-strip button"));
      if (shown && i >= 0) show(siblings()[i]);
    };
    on(viewer, "pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      Object.assign(pointer, { x: e.clientX, y: e.clientY });
      if (stage.contains(e.target)) {
        clearTimeout(closer);
        closer = 0;
        pick(e);
      } else if (!closer) closer = setTimeout(hide, 300);
    });
    on(viewer, "mousedown", (e) => e.preventDefault()); // keep keyboard focus on the page's own buttons
    on(viewer, "click", (e) => (!stage.contains(e.target) || e.target.closest(".viewer-close") ? hide() : pick(e)));
    on(document, "keydown", (e) => {
      if (!shown) return;
      if (e.key === "Escape") hide();
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const all = siblings();
      const next = all[(all.indexOf(shown) + step + all.length) % all.length];
      if (all.includes(document.activeElement)) next.focus({ preventScroll: true });
      show(next);
    });
    on(window, "scroll", () => { if (Math.abs(lenis?.velocity ?? 9) > 5) hide(); });
    cleanups.push(() => { clearTimeout(opener); clearTimeout(closer); root.classList.remove("viewing"); });

    // ---- links: a strip of torn tape is slapped on, then peels off the far side
    // Listens on the document, so links that React replaces later keep the effect.
    if (!reduce && window.matchMedia("(hover: hover)").matches) {
      const crossed = (e) => {
        const link = e.target.closest(".link");
        return link && !link.contains(e.relatedTarget) ? link : null;
      };
      on(document, "pointerover", (e) => {
        const link = crossed(e);
        if (!link) return;
        let layer = link.querySelector(".tape-layer");
        if (!layer) {
          layer = Object.assign(document.createElement("span"), { className: "tape-layer" });
          layer.setAttribute("aria-hidden", "true");
          link.append(layer);
        }
        const tape = Object.assign(document.createElement("span"), { className: "tape" });
        layer.append(tape);
        gsap.set(tape, { rotation: gsap.utils.random(-4, 4), scale: 1.1 });
        gsap.fromTo(tape, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.8, ease: "expo.out" });
      });
      on(document, "pointerout", (e) => {
        for (const tape of crossed(e)?.querySelectorAll(".tape") ?? [])
          gsap.to(tape, { clipPath: "inset(0% 0% 0% 100%)", duration: 0.8, ease: "expo.out", overwrite: true, onComplete: () => tape.remove() });
      });
      cleanups.push(() => $$(".tape-layer").forEach((layer) => layer.remove()));
    }

    const start = () => {
      if (cancelled) return;

      if (!reduce) {
        lenis = new Lenis({ lerp: 0.125, anchors: true });
        lenis.on("scroll", ScrollTrigger.update);
        cleanups.push(() => lenis.destroy());
      }

      // ---- showreel
      const dialog = $("#showreel");
      const film = dialog.querySelector("video");
      on($("#tv"), "click", () => {
        dialog.showModal();
        lenis?.stop();
        film.play().catch(() => {});
      });
      on(dialog, "close", () => {
        film.pause();
        lenis?.start();
      });

      // ---- WebGL
      const trail = createTrail();
      const backdrop = createBackdrop(canvasRef.current, {
        video: $("#tv video"),
        tv: $("#tv"),
        services: $("#services"),
        markPath: $(".hero-logo path").getAttribute("d"),
        trail,
        // [element, how bright the backdrop may get behind it]: exactly six, see uKeep in gl.js
        keep: [
          [$(".hero-name"), 0.05],
          [$(".hero-infos"), 0.05],
          [$(".start-project"), 0.05],
          [$(".hero-bottom span:first-child"), 0.05],
          [$(".hero-bottom span:last-child"), 0.05],
          [$("h1"), 0.22],
        ],
        still: reduce,
      });
      if (backdrop) root.classList.add("has-gl");
      const titles = $$("[data-ink]").map((el) => createTitle(el, trail)).filter(Boolean);
      const layers = [trail, backdrop, ...titles].filter(Boolean);
      const tick = (time) => {
        lenis?.raf(time * 1000);
        for (const layer of layers) layer.render(reduce ? 20 : time);
      };
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      on(window, "resize", () => layers.forEach((l) => l.resize()));
      cleanups.push(() => {
        gsap.ticker.remove(tick);
        layers.forEach((l) => l.destroy());
        root.classList.remove("has-gl");
      });

      if (reduce) {
        if (backdrop) backdrop.state.intro = 1;
        titles.forEach((t) => { t.state.reveal = 1; });
        root.dataset.ready = "";
        return;
      }

      // Safari only starts lazy images when they are almost on screen: fetch them once the page has settled
      const warm = setTimeout(() => $$("main img[loading=lazy]").forEach((img) => { img.loading = "eager"; }), 2500);
      cleanups.push(() => clearTimeout(warm));

      const ctx = gsap.context(() => {
        // ---- intro
        const quick = window.innerWidth < 768; // phones get to the content sooner
        const count = { n: 0 };
        const intro = gsap.timeline();
        intro.to(count, {
          n: 100,
          duration: quick ? 0.4 : 0.9,
          ease: "power2.inOut",
          onUpdate: () => { countRef.current.textContent = Math.round(count.n); },
          onComplete: () => { root.dataset.ready = ""; },
        });
        if (backdrop) intro.to(backdrop.state, { intro: 1, duration: 1.8, ease: "power2.inOut" }, ">-0.1");
        if (titles[0]) intro.to(titles[0].state, { reveal: 1, duration: 1.5, ease: "power1.inOut" }, "<0.7");
        intro.from(".hero-logo", { autoAlpha: 0, duration: 0.8 }, "<");

        // ---- text reveals
        $$("[data-lines]").forEach((el) => {
          const inHero = el.closest(".hero");
          SplitText.create(el, {
            type: "lines",
            mask: "lines",
            linesClass: "line",
            autoSplit: true,
            aria: "none", // whole lines still read correctly without a label
            onSplit: (split) =>
              gsap.from(split.lines, {
                yPercent: 120,
                duration: 1.2,
                stagger: 0.08,
                ease: "expo.out",
                delay: inHero && !("ready" in root.dataset) ? (quick ? 0.6 : 1.6) : 0,
                scrollTrigger: inHero ? undefined : { trigger: el, start: "top 88%", once: true },
              }),
          });
        });
        $$("[data-chars]").forEach((el) => {
          const { chars } = SplitText.create(el, { type: "words,chars" });
          gsap.from(chars, {
            yPercent: 110,
            rotationX: -70,
            transformOrigin: "50% 100%",
            stagger: 0.04,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 100%", end: "top 55%", scrub: 0.6 },
          });
        });
        $$(".case").forEach((el) => {
          const { chars } = SplitText.create(el.querySelector(".case-name"), { type: "lines,chars", mask: "lines", linesClass: "line" });
          gsap.from(chars, { yPercent: 110, duration: 1.2, ease: "expo.out", stagger: 0.06, scrollTrigger: { trigger: el, start: "top 80%", once: true } });
          // thumbnails fly in from both sides and settle from the centre out
          const shots = el.querySelector(".shots");
          const thumbs = gsap.utils.toArray(shots.children);
          const side = (i) => Math.sign(i - (thumbs.length - 1) / 2);
          shots.style.scrollSnapType = "none"; // or the strip snaps to a thumbnail that is still flying in
          gsap.from(thumbs, {
            xPercent: (i) => side(i) * 200,
            yPercent: (i) => side(i) * -20,
            scale: 0.6,
            opacity: 0,
            duration: 0.8,
            ease: "expo.out",
            stagger: { each: 0.045, from: "center" },
            onComplete: () => { shots.style.scrollSnapType = ""; },
            scrollTrigger: { trigger: el, start: "top 35%", once: true },
          });
          if (window.innerWidth >= 1024)
            gsap.fromTo(shots, { yPercent: 200 }, { yPercent: -200, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
          gsap.fromTo(el.querySelector(".case-image"), { yPercent: -13.7 }, {
            yPercent: 0,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
          });
        });
        if (titles[1])
          gsap.to(titles[1].state, {
            reveal: 1,
            duration: 1.6,
            ease: "power1.inOut",
            scrollTrigger: { trigger: ".footer .giant", start: "top 95%", once: true },
          });
      });
      cleanups.push(() => ctx.revert());

      // ---- desktop: sections hold still and darken while the next one slides over
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        $$("[data-pin]").forEach((el) => {
          gsap.to(el.querySelector(".shade"), {
            opacity: 0.85,
            ease: "none",
            scrollTrigger: { trigger: el, start: "bottom bottom", end: "+=100%", pin: true, pinSpacing: false, scrub: true },
          });
        });
      });
      mm.add("(min-width: 1024px) and (hover: hover)", () => {
        const section = $("#profile");
        const list = $(".profile-lines");
        const moves = gsap.utils.toArray(list.children).map((li, i) => ({
          x: gsap.quickTo(li, "x", { duration: 0.5 + i * 0.15, ease: "power3" }),
          y: gsap.quickTo(li, "y", { duration: 0.5 + i * 0.15, ease: "power3" }),
        }));
        const follow = (e) => {
          const r = section.getBoundingClientRect();
          const x = gsap.utils.clamp(20, r.width - list.offsetWidth - 20, e.clientX - r.left - list.offsetWidth / 2) - list.offsetLeft;
          const y = e.clientY - r.top - list.offsetHeight / 2 - list.offsetTop;
          moves.forEach((m) => { m.x(x); m.y(y); });
        };
        section.addEventListener("pointermove", follow);
        return () => section.removeEventListener("pointermove", follow);
      });
      cleanups.push(() => mm.revert());
    };

    // The titles are drawn to a canvas, so the font has to be there first.
    document.fonts.ready.then(start);

    return () => {
      cancelled = true;
      off.abort();
      cleanups.reverse().forEach((fn) => fn());
      delete root.dataset.ready;
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="backdrop" aria-hidden="true" />
      <div className="loader" aria-hidden="true"><span ref={countRef}>0</span></div>
    </>
  );
}
