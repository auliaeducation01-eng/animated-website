/* ============================================
   SURYA DANANG MOBILINDO — App JS
   White/Deep Blue, right-aligned canvas
   Exploded car view scroll animation
   ============================================ */

(function () {
  "use strict";

  // --- CONFIG ---
  const FRAME_COUNT = 192;
  const FRAME_SPEED = 2.0;
  const IMAGE_SCALE = 0.90;

  // --- ELEMENTS ---
  const loader = document.getElementById("loader");
  const loaderBar = document.getElementById("loader-bar");
  const loaderPercent = document.getElementById("loader-percent");
  const canvasWrap = document.getElementById("canvas-wrap");
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const scrollContainer = document.getElementById("scroll-container");
  const heroSection = document.getElementById("hero");
  const darkOverlay = document.getElementById("dark-overlay");
  const header = document.querySelector(".site-header");

  // --- STATE ---
  const frames = [];
  let currentFrame = -1;
  let sampledBg = "#ffffff";

  // --- CANVAS SIZING ---
  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvasWrap.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    canvas.style.width = rect.width + "px";
    canvas.style.height = rect.height + "px";
    if (currentFrame >= 0) drawFrame(currentFrame);
  }
  window.addEventListener("resize", resizeCanvas);

  // --- BG COLOR SAMPLER ---
  function sampleBgColor(img) {
    try {
      const tmp = document.createElement("canvas");
      tmp.width = img.naturalWidth;
      tmp.height = img.naturalHeight;
      const tctx = tmp.getContext("2d");
      tctx.drawImage(img, 0, 0);
      const corners = [
        tctx.getImageData(2, 2, 1, 1).data,
        tctx.getImageData(img.naturalWidth - 3, 2, 1, 1).data,
        tctx.getImageData(2, img.naturalHeight - 3, 1, 1).data,
        tctx.getImageData(img.naturalWidth - 3, img.naturalHeight - 3, 1, 1).data,
      ];
      const r = Math.round(corners.reduce((s, c) => s + c[0], 0) / 4);
      const g = Math.round(corners.reduce((s, c) => s + c[1], 0) / 4);
      const b = Math.round(corners.reduce((s, c) => s + c[2], 0) / 4);
      return `rgb(${r},${g},${b})`;
    } catch (e) {
      return "#ffffff";
    }
  }

  // --- DRAW FRAME ---
  function drawFrame(index) {
    const img = frames[index];
    if (!img) return;
    const dpr = window.devicePixelRatio || 1;
    const cw = canvas.width / dpr;
    const ch = canvas.height / dpr;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scale = Math.max(cw / iw, ch / ih) * IMAGE_SCALE;
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) / 2;
    const dy = (ch - dh) / 2;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // White fill — matches page background
    ctx.fillStyle = sampledBg;
    ctx.fillRect(0, 0, cw, ch);

    // Draw the video frame
    ctx.drawImage(img, dx, dy, dw, dh);

    // Edge feathering — soft blend into white background
    const featherH = cw * 0.16;
    const featherV = ch * 0.12;

    // Left edge (stronger fade for seamless text area blend)
    const gL = ctx.createLinearGradient(0, 0, featherH, 0);
    gL.addColorStop(0, "rgba(255,255,255,1)");
    gL.addColorStop(0.4, "rgba(255,255,255,0.55)");
    gL.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gL;
    ctx.fillRect(0, 0, featherH, ch);

    // Right edge
    const gR = ctx.createLinearGradient(cw, 0, cw - featherH * 0.5, 0);
    gR.addColorStop(0, "rgba(255,255,255,1)");
    gR.addColorStop(0.5, "rgba(255,255,255,0.35)");
    gR.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gR;
    ctx.fillRect(cw - featherH * 0.5, 0, featherH * 0.5, ch);

    // Top edge
    const gT = ctx.createLinearGradient(0, 0, 0, featherV);
    gT.addColorStop(0, "rgba(255,255,255,1)");
    gT.addColorStop(0.5, "rgba(255,255,255,0.35)");
    gT.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gT;
    ctx.fillRect(0, 0, cw, featherV);

    // Bottom edge
    const gB = ctx.createLinearGradient(0, ch, 0, ch - featherV);
    gB.addColorStop(0, "rgba(255,255,255,1)");
    gB.addColorStop(0.5, "rgba(255,255,255,0.35)");
    gB.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gB;
    ctx.fillRect(0, ch - featherV, cw, featherV);

    ctx.restore();
  }

  // --- FRAME LOADER (two-phase) ---
  function loadFrames() {
    return new Promise((resolve) => {
      let loaded = 0;

      function loadFrame(i) {
        return new Promise((res) => {
          const img = new Image();
          img.onload = () => {
            frames[i] = img;
            loaded++;
            const pct = Math.round((loaded / FRAME_COUNT) * 100);
            loaderBar.style.width = pct + "%";
            loaderPercent.textContent = pct + "%";
            if (i % 20 === 0) {
              sampledBg = sampleBgColor(img);
            }
            res();
          };
          img.onerror = () => { loaded++; res(); };
          img.src = `frames/frame_${String(i + 1).padStart(4, "0")}.jpg`;
        });
      }

      // Phase 1: first 10 frames
      const phase1 = [];
      for (let i = 0; i < Math.min(10, FRAME_COUNT); i++) {
        phase1.push(loadFrame(i));
      }
      Promise.all(phase1).then(() => {
        resizeCanvas();
        currentFrame = 0;
        drawFrame(0);

        // Phase 2: rest
        const phase2 = [];
        for (let i = 10; i < FRAME_COUNT; i++) {
          phase2.push(loadFrame(i));
        }
        Promise.all(phase2).then(() => {
          resolve();
        });
      });
    });
  }

  // --- LENIS SMOOTH SCROLL ---
  const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  // --- HERO ENTRANCE ANIMATION ---
  function animateHero() {
    const words = document.querySelectorAll(".hero-heading .word");
    const tagline = document.querySelector(".hero-tagline");
    const label = document.querySelector(".hero-standalone .section-label");
    const indicator = document.querySelector(".scroll-indicator");
    const searchBar = document.querySelector(".search-bar");

    const tl = gsap.timeline({ delay: 0.3 });
    tl.to(label, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, 0);
    tl.to(words, { opacity: 1, y: 0, stagger: 0.09, duration: 0.7, ease: "power3.out" }, 0.2);
    tl.to(tagline, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }, 0.7);
    if (searchBar) {
      tl.to(searchBar, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, 0.9);
    }
    tl.to(indicator, { opacity: 1, duration: 0.6, ease: "power2.out" }, 1.2);
  }

  // --- HERO TRANSITION ---
  function initHeroTransition() {
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;

        // Hero fades out smoothly
        const heroFade = Math.max(0, 1 - p * 10);
        heroSection.style.opacity = heroFade;

        // Canvas fades in
        const fadeStart = 0.005;
        const fadeEnd = 0.06;
        const canvasOpacity = Math.min(1, Math.max(0, (p - fadeStart) / (fadeEnd - fadeStart)));
        canvasWrap.style.opacity = canvasOpacity;
      },
    });
  }

  // --- FRAME-TO-SCROLL BINDING ---
  function initFrameScroll() {
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const accelerated = Math.min(self.progress * FRAME_SPEED, 1);
        const index = Math.min(
          Math.floor(accelerated * FRAME_COUNT),
          FRAME_COUNT - 1
        );
        if (index !== currentFrame) {
          currentFrame = index;
          if (frames[index] && index % 20 === 0) {
            sampledBg = sampleBgColor(frames[index]);
          }
          requestAnimationFrame(() => drawFrame(currentFrame));
        }
      },
    });
  }

  // --- HEADER SCROLL STATE ---
  function initHeaderScroll() {
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        if (self.progress > 0.01) {
          header.classList.add("scrolled");
        } else {
          header.classList.remove("scrolled");
        }
      },
    });
  }

  // --- SECTION ANIMATION SYSTEM ---
  function setupSections() {
    const sections = document.querySelectorAll(".scroll-section");
    const containerHeight = scrollContainer.offsetHeight;

    sections.forEach((section) => {
      const enter = parseFloat(section.dataset.enter) / 100;
      const leave = parseFloat(section.dataset.leave) / 100;
      const type = section.dataset.animation;
      const persist = section.dataset.persist === "true";

      const midpoint = (enter + leave) / 2;
      section.style.top = midpoint * containerHeight + "px";
      section.style.transform = "translateY(-50%)";
      section.style.left = "0";
      section.style.right = "0";

      const children = section.querySelectorAll(
        ".section-label, .section-heading, .section-body, .section-note, .cta-button, .stat"
      );

      const tl = gsap.timeline({ paused: true });

      switch (type) {
        case "fade-up":
          tl.from(children, { y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out" });
          break;
        case "slide-left":
          tl.from(children, { x: -80, opacity: 0, stagger: 0.14, duration: 0.9, ease: "power3.out" });
          break;
        case "slide-right":
          tl.from(children, { x: 80, opacity: 0, stagger: 0.14, duration: 0.9, ease: "power3.out" });
          break;
        case "scale-up":
          tl.from(children, { scale: 0.85, opacity: 0, stagger: 0.12, duration: 1.0, ease: "power2.out" });
          break;
        case "rotate-in":
          tl.from(children, { y: 40, rotation: 3, opacity: 0, stagger: 0.1, duration: 0.9, ease: "power3.out" });
          break;
        case "stagger-up":
          tl.from(children, { y: 60, opacity: 0, stagger: 0.15, duration: 0.8, ease: "power3.out" });
          break;
        case "clip-reveal":
          tl.from(children, { clipPath: "inset(100% 0 0 0)", opacity: 0, stagger: 0.15, duration: 1.2, ease: "power4.inOut" });
          break;
      }

      let isVisible = false;
      let hasPersisted = false;

      ScrollTrigger.create({
        trigger: scrollContainer,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;
          const fadeIn = 0.03;
          const fadeOut = 0.03;

          if (p >= enter && p <= leave) {
            let opacity = 1;
            if (p < enter + fadeIn) {
              opacity = (p - enter) / fadeIn;
            } else if (p > leave - fadeOut && !persist) {
              opacity = (leave - p) / fadeOut;
            }
            section.style.opacity = Math.max(0, Math.min(1, opacity));
            section.classList.add("active");

            if (!isVisible) {
              isVisible = true;
              tl.play();
            }
          } else if (persist && p > leave && isVisible) {
            section.style.opacity = 1;
            hasPersisted = true;
          } else {
            if (isVisible && !hasPersisted) {
              isVisible = false;
              section.style.opacity = 0;
              section.classList.remove("active");
              tl.pause(0);
            }
          }
        },
      });
    });
  }

  // --- COUNTER ANIMATIONS ---
  function initCounters() {
    document.querySelectorAll(".stat-number").forEach((el) => {
      const target = parseFloat(el.dataset.value);
      const decimals = parseInt(el.dataset.decimals || "0");

      ScrollTrigger.create({
        trigger: scrollContainer,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          const section = el.closest(".scroll-section");
          const enter = parseFloat(section.dataset.enter) / 100;
          const leave = parseFloat(section.dataset.leave) / 100;
          const mid = enter + (leave - enter) * 0.3;

          if (self.progress >= enter && self.progress <= leave) {
            const countProgress = Math.min(1, (self.progress - enter) / (mid - enter));
            const eased = 1 - Math.pow(1 - countProgress, 3);
            const val = Math.round(target * eased);
            el.textContent = decimals > 0
              ? (target * eased).toFixed(decimals)
              : val.toLocaleString();
          }
        },
      });
    });
  }

  // --- MARQUEE ---
  function initMarquee() {
    document.querySelectorAll(".marquee-wrap").forEach((wrap) => {
      const text = wrap.querySelector(".marquee-text");
      const speed = parseFloat(wrap.dataset.scrollSpeed) || -25;

      gsap.to(text, {
        xPercent: speed,
        ease: "none",
        scrollTrigger: {
          trigger: scrollContainer,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
        },
      });

      ScrollTrigger.create({
        trigger: scrollContainer,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;
          const fadeIn = 0.50;
          const fadeOut = 0.72;
          let opacity = 0;
          if (p >= fadeIn && p <= fadeOut) {
            if (p < fadeIn + 0.03) opacity = (p - fadeIn) / 0.03;
            else if (p > fadeOut - 0.03) opacity = (fadeOut - p) / 0.03;
            else opacity = 1;
          }
          wrap.style.opacity = Math.max(0, Math.min(1, opacity));
        },
      });
    });
  }

  // --- DARK OVERLAY ---
  function initDarkOverlay() {
    const enter = 0.50;
    const leave = 0.72;
    const fadeRange = 0.04;

    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        let opacity = 0;
        if (p >= enter - fadeRange && p <= enter) {
          opacity = ((p - (enter - fadeRange)) / fadeRange) * 0.92;
        } else if (p > enter && p < leave) {
          opacity = 0.92;
        } else if (p >= leave && p <= leave + fadeRange) {
          opacity = 0.92 * (1 - (p - leave) / fadeRange);
        }
        darkOverlay.style.opacity = Math.max(0, opacity);
      },
    });
  }

  // --- INIT ---
  async function init() {
    lenis.stop();

    await loadFrames();

    loader.classList.add("hidden");
    lenis.start();

    resizeCanvas();
    animateHero();
    initHeroTransition();
    initFrameScroll();
    initHeaderScroll();
    initDarkOverlay();
    initMarquee();

    requestAnimationFrame(() => {
      setupSections();
      initCounters();
      ScrollTrigger.refresh();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
