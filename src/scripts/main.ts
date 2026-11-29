const root = document.documentElement;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------------------------------------------------------
   History: pick a point on the timeline to read it, filter by
   branch, and fold older commits away.
---------------------------------------------------------------- */
const history = document.querySelector<HTMLElement>("#history");

if (history) {
  const points = history.querySelectorAll<HTMLButtonElement>("[data-commit]");
  const details = history.querySelectorAll<HTMLElement>("[data-detail]");

  points.forEach((point) =>
    point.addEventListener("click", () => {
      const id = point.dataset.commit;
      points.forEach((p) => p.setAttribute("aria-pressed", String(p === point)));
      details.forEach((d) => (d.hidden = d.dataset.detail !== id));
    }),
  );

  const filterButtons = history.querySelectorAll<HTMLButtonElement>("[data-filter]");
  filterButtons.forEach((button) =>
    button.addEventListener("click", () => {
      const filter = button.dataset.filter!;
      filterButtons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      if (filter === "all") delete history.dataset.filter;
      else history.dataset.filter = filter;
      // A filtered view should show the whole branch, older commits included.
      if (filter !== "all") expandLog();
    }),
  );

  const log = history.querySelector<HTMLElement>("[data-log]");
  const more = history.querySelector<HTMLButtonElement>("[data-more]");

  function expandLog() {
    if (!log) return;
    delete log.dataset.collapsed;
    if (more) more.hidden = true;
  }

  if (log && more && log.querySelector("[data-older]")) {
    log.dataset.collapsed = "";
    more.hidden = false;
    more.addEventListener("click", expandLog);
  }
}

/* ---------------------------------------------------------------
   Theme switch: the new theme grows as a circle from the button.
---------------------------------------------------------------- */
const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
const toggles = document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]");

function labelToggles() {
  const label = root.dataset.theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  toggles.forEach((t) => t.setAttribute("aria-label", label));
}

function setTheme(theme: "light" | "dark") {
  root.dataset.theme = theme;
  themeMeta?.setAttribute("content", theme === "light" ? "#ffffff" : "#000000");
  labelToggles();
  try {
    localStorage.setItem("theme", theme);
  } catch {
    /* storage unavailable: the theme still applies for this visit */
  }
}

labelToggles();

toggles.forEach((toggle) =>
  toggle.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    if (reduceMotion || !document.startViewTransition) {
      setTheme(next);
      return;
    }
    const rect = toggle.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(() => setTheme(next)).ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" },
      );
    });
  }),
);

/* ---------------------------------------------------------------
   Local time in Kinniya, for people working across time zones.
---------------------------------------------------------------- */
const clockFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Colombo",
});

function tick() {
  const now = clockFormat.format(new Date());
  document.querySelectorAll<HTMLElement>("[data-clock-time]").forEach((el) => (el.textContent = now));
}

tick();
document.querySelectorAll<HTMLElement>("[data-clock]").forEach((el) => (el.hidden = false));
setInterval(tick, 30_000);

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
