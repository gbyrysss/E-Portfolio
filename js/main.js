const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Smooth, inertial scrolling. Falls back to normal scrolling if the library fails to load.
let lenis = null;
if (window.Lenis && !reduceMotion) {
  lenis = new Lenis({ duration: 1.8 });
  const raf = (time) => {
    lenis.raf(time);
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);
}

// Background colors from the top of the page to the bottom
const COLORS = ["#111a29", "#1a2b3c", "#242c42", "#172231"];

const STOPS = COLORS.map((hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
});

function colorAt(p) {
  const scaled = p * (STOPS.length - 1);
  const i = Math.min(Math.floor(scaled), STOPS.length - 2);
  const t = scaled - i;
  const rgb = STOPS[i].map((c, k) => Math.round(c + (STOPS[i + 1][k] - c) * t));
  return `rgb(${rgb.join(",")})`;
}

let target = 0;
let current = 0;
let running = false;

function tick() {
  current = reduceMotion ? target : current + (target - current) * 0.05;
  if (Math.abs(target - current) < 0.0005) current = target;
  root.style.setProperty("--bg", colorAt(current));
  root.style.setProperty("--progress", current);
  if (current !== target) {
    requestAnimationFrame(tick);
  } else {
    running = false;
  }
}

// The front page shrinks, drifts down, and fades as you scroll away from it
const hero = document.querySelector(".hero-inner");

if (!reduceMotion) {
  document.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    root.style.setProperty("--pointer-x", `${(event.clientX / window.innerWidth) * 100}%`);
    root.style.setProperty("--pointer-y", `${(event.clientY / window.innerHeight) * 100}%`);
  }, { passive: true });
}

function updateHero() {
  if (reduceMotion) return;
  const p = Math.min(window.scrollY / window.innerHeight, 1);
  hero.style.transform = `translateY(${p * 120}px) scale(${1 - p * 0.2})`;
  hero.style.opacity = 1 - p * 1.1;
}

let previousScrollY = window.scrollY;
let expertiseResetTimer;
let expertiseSpeedFrame = null;
let expertiseTargetRate = 1;
let expertiseCurrentRate = 1;
const expertiseTracks = document.querySelectorAll(".expertise-track");

function easeExpertiseSpeed() {
  expertiseCurrentRate += (expertiseTargetRate - expertiseCurrentRate) * 0.08;
  expertiseTracks.forEach((track) => {
    track.getAnimations().forEach((animation) => animation.updatePlaybackRate(expertiseCurrentRate));
  });

  if (Math.abs(expertiseTargetRate - expertiseCurrentRate) < 0.01) {
    expertiseCurrentRate = expertiseTargetRate;
    expertiseTracks.forEach((track) => {
      track.getAnimations().forEach((animation) => animation.updatePlaybackRate(expertiseCurrentRate));
    });
    expertiseSpeedFrame = null;
    return;
  }
  expertiseSpeedFrame = requestAnimationFrame(easeExpertiseSpeed);
}

function updateExpertiseMarqueeSpeed() {
  const delta = Math.abs(window.scrollY - previousScrollY);
  previousScrollY = window.scrollY;
  if (reduceMotion || delta < 1) return;

  expertiseTargetRate = Math.min(1.55, 1 + delta / 180);
  if (expertiseSpeedFrame === null) expertiseSpeedFrame = requestAnimationFrame(easeExpertiseSpeed);
  clearTimeout(expertiseResetTimer);
  expertiseResetTimer = setTimeout(() => {
    expertiseTargetRate = 1;
    if (expertiseSpeedFrame === null) expertiseSpeedFrame = requestAnimationFrame(easeExpertiseSpeed);
  }, 240);
}

function readScroll() {
  const max = root.scrollHeight - window.innerHeight;
  target = max > 0 ? window.scrollY / max : 0;
  updateExpertiseMarqueeSpeed();
  updateHero();
  if (!running) {
    running = true;
    requestAnimationFrame(tick);
  }
}

window.addEventListener("scroll", readScroll, { passive: true });
window.addEventListener("resize", readScroll);
readScroll();

// Elements in the same section appear one after another
document.querySelectorAll(".section").forEach((section) => {
  section.querySelectorAll(".reveal").forEach((el, i) => {
    el.style.transitionDelay = `${i * 0.12}s`;
  });
});

// Fade elements in when they enter the screen
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.2 }
);
document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

// Nav links glide to their section
const links = document.querySelectorAll(".nav__link");
links.forEach((link) => {
  link.addEventListener("click", (e) => {
    if (!lenis) return;
    e.preventDefault();
    lenis.scrollTo(link.getAttribute("href"), { duration: 2 });
  });
});

// Highlight the nav link of the section in the middle of the screen
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        links.forEach((link) =>
          link.classList.toggle("active", link.getAttribute("href") === "#" + entry.target.id)
        );
      }
    });
  },
  { rootMargin: "-45% 0px -45% 0px" }
);
document.querySelectorAll("section").forEach((s) => sectionObserver.observe(s));