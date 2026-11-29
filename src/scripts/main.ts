import Lenis from "lenis";

const root = document.documentElement;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------------------------------------------------------
   Smooth scrolling (wheel and anchor links). Native scroll is kept
   for touch devices and for anyone who prefers reduced motion.
---------------------------------------------------------------- */
let lenis: Lenis | null = null;

if (!reduceMotion) {
  const headerOffset = () =>
    -(document.querySelector<HTMLElement>(".site-header")?.offsetHeight ?? 64) - 16;

  lenis = new Lenis({
    autoRaf: true,
    lerp: 0.11,
    anchors: { offset: headerOffset(), duration: 1.1 },
  });
}

/* ---------------------------------------------------------------
   Theme toggle: the new theme grows as a circle from the button.
---------------------------------------------------------------- */
const toggle = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");
const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

function setTheme(theme: "light" | "dark") {
  root.dataset.theme = theme;
  themeMeta?.setAttribute("content", theme === "light" ? "#ffffff" : "#000000");
  toggle?.setAttribute("aria-label", theme === "light" ? "Switch to dark theme" : "Switch to light theme");
  try {
    localStorage.setItem("theme", theme);
  } catch {
    /* storage unavailable: theme still applies for this visit */
  }
}

if (toggle) {
  toggle.setAttribute(
    "aria-label",
    root.dataset.theme === "light" ? "Switch to dark theme" : "Switch to light theme",
  );

  toggle.addEventListener("click", () => {
    const next = root.dataset.theme === "light" ? "dark" : "light";

    if (reduceMotion || !document.startViewTransition) {
      setTheme(next);
      return;
    }

    const rect = toggle.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    const transition = document.startViewTransition(() => setTheme(next));
    transition.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" },
      );
    });
  });
}

/* ---------------------------------------------------------------
   Mobile menu: close after choosing a section.
---------------------------------------------------------------- */
const menu = document.getElementById("menu");
document.querySelectorAll<HTMLAnchorElement>("[data-menu-link]").forEach((link) => {
  link.addEventListener("click", () => menu?.hidePopover?.());
});
menu?.addEventListener("toggle", (e) => {
  const open = (e as ToggleEvent).newState === "open";
  if (open) lenis?.stop();
  else lenis?.start();
});

/* ---------------------------------------------------------------
   Highlight the nav item for the section in view.
---------------------------------------------------------------- */
const navLinks = new Map<string, HTMLAnchorElement>();
document.querySelectorAll<HTMLAnchorElement>(".nav a").forEach((a) => {
  navLinks.set(a.hash.slice(1), a);
});

const spy = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      navLinks.forEach((a) => a.removeAttribute("aria-current"));
      // Certifications, education and community sit between Skills and Writing.
      const id = entry.target.id;
      const key = navLinks.has(id)
        ? id
        : ["certifications", "education", "community"].includes(id)
          ? "skills"
          : null;
      if (key) navLinks.get(key)?.setAttribute("aria-current", "true");
    }
  },
  { rootMargin: "-45% 0px -50% 0px" },
);
document.querySelectorAll("main section[id]").forEach((s) => spy.observe(s));

/* ---------------------------------------------------------------
   Contact form: send in the background, fall back to a normal POST
   if JavaScript fails to load.
---------------------------------------------------------------- */
const form = document.querySelector<HTMLFormElement>("[data-contact-form]");

if (form) {
  const status = form.querySelector<HTMLElement>(".form-status")!;
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const endpoint = form.dataset.endpoint!;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (data._honey) return;

    button.setAttribute("aria-busy", "true");
    button.disabled = true;
    button.textContent = "Sending…";
    status.textContent = "";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...data, _subject: `Portfolio contact from ${data.name}` }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body.success === "false" || body.success === false) {
        throw new Error(body.message || `Request failed (${res.status})`);
      }
      form.reset();
      status.textContent = "Message sent. I'll reply by email.";
    } catch {
      status.textContent = "Message not sent. Check your connection and try again, or email me directly.";
    } finally {
      button.removeAttribute("aria-busy");
      button.disabled = false;
      button.textContent = "Send message";
    }
  });
}
