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

  const select = (id: string) => {
    points.forEach((p) => p.setAttribute("aria-pressed", String(p.dataset.commit === id)));
    details.forEach((d) => (d.hidden = d.dataset.detail !== id));
  };

  points.forEach((point) =>
    point.addEventListener("click", () => {
      stopReplay();
      select(point.dataset.commit!);
    }),
  );

  /* Replay: a playhead sweeps from 2019 to now. Bars grow and dots pop
     as it passes, and the card shows each commit in turn. */
  const timeline = history.querySelector<HTMLElement>("[data-timeline]");
  const replay = history.querySelector<HTMLButtonElement>("[data-replay]");
  const replayLabel = replay?.querySelector<HTMLElement>("[data-replay-label]");
  const playhead = timeline?.querySelector<HTMLElement>(".tl-head");
  const DURATION = 9000;
  let running: Animation[] = [];
  let timers: number[] = [];
  let lastSelected = "";

  function stopReplay() {
    if (!timeline || timeline.dataset.playing === undefined) return;
    running.forEach((a) => a.cancel());
    timers.forEach((t) => clearTimeout(t));
    running = [];
    timers = [];
    delete timeline.dataset.playing;
    if (replayLabel) replayLabel.textContent = "Replay history";
  }

  function playReplay() {
    if (!timeline || !playhead) return;
    timeline.dataset.playing = "";
    if (replayLabel) replayLabel.textContent = "Stop";
    lastSelected = history!.querySelector<HTMLElement>("[data-detail]:not([hidden])")?.dataset.detail ?? "";

    running.push(
      playhead.animate([{ transform: "translateX(0)" }, { transform: `translateX(${playhead.parentElement!.clientWidth}px)` }], {
        duration: DURATION,
        easing: "linear",
        fill: "forwards",
      }),
    );

    const events = [...points]
      .map((el) => ({ el, from: Number(el.dataset.from), to: el.dataset.to ? Number(el.dataset.to) : null }))
      .sort((a, b) => a.from - b.from);

    for (const { el, from, to } of events) {
      const delay = from * DURATION;
      if (to !== null) {
        running.push(
          el.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], {
            duration: Math.max(240, (to - from) * DURATION),
            delay,
            easing: "linear",
            fill: "backwards",
          }),
        );
      } else {
        running.push(
          el.animate(
            [
              { transform: "scale(0)", opacity: 0 },
              { transform: "scale(1.8)", opacity: 1, offset: 0.5 },
              { transform: "scale(1)", opacity: 1 },
            ],
            { duration: 560, delay, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" },
          ),
        );
      }
      timers.push(window.setTimeout(() => select(el.dataset.commit!), delay));
    }

    timers.push(
      window.setTimeout(() => {
        stopReplay();
        if (lastSelected) select(lastSelected);
      }, DURATION + 600),
    );
  }

  if (timeline && replay && !reduceMotion) {
    replay.hidden = false;
    replay.addEventListener("click", () =>
      timeline.dataset.playing === undefined ? playReplay() : stopReplay(),
    );
  }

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

  /* HEAD follows the reader: the row crossing the middle of the screen is
     checked out, a band slides to it and a bar pinned to the top names it. */
  const band = history.querySelector<HTMLElement>("[data-log-band]");
  const bar = document.querySelector<HTMLElement>("[data-head-bar]");
  const barText = bar?.querySelector<HTMLElement>("[data-head-text]");
  let headRow: HTMLElement | null = null;

  const placeBand = () => {
    if (!band || !headRow) return;
    band.style.transform = `translateY(${headRow.offsetTop}px)`;
    band.style.height = `${headRow.offsetHeight}px`;
    band.style.opacity = "1";
  };

  const checkout = (row: HTMLElement) => {
    if (row === headRow) return;
    headRow?.classList.remove("is-head");
    row.classList.add("is-head");
    headRow = row;
    placeBand();
    if (barText) {
      barText.textContent = row.dataset.head ?? "";
      if (!reduceMotion) {
        barText.animate(
          [
            { opacity: 0, transform: "translateY(6px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 220, easing: "ease-out" },
        );
      }
    }
  };

  if (log) {
    const middle = { rootMargin: "-45% 0px -54% 0px" };
    const rowWatcher = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) checkout(e.target as HTMLElement);
    }, middle);
    log.querySelectorAll<HTMLElement>(".row").forEach((r) => rowWatcher.observe(r));

    new IntersectionObserver(([e]) => bar?.classList.toggle("is-visible", e.isIntersecting), middle).observe(
      log.parentElement ?? log,
    );

    // Opening a role, or resizing, changes row heights.
    log.addEventListener("toggle", placeBand, true);
    window.addEventListener("resize", placeBand);
  }
}

/* ---------------------------------------------------------------
   Ink lens: the hero photo is printed in 1-bit dots. A lens under
   the mouse shows the real photo; on touch a scan line develops it.
---------------------------------------------------------------- */
const frame = document.querySelector<HTMLElement>("[data-lens]");

if (frame && !reduceMotion) {
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    frame.dataset.lens = "on";
    const hint = document.querySelector<HTMLElement>("[data-lens-hint]");
    if (hint) hint.hidden = false;

    let raf = 0;
    let px = 0;
    let py = 0;
    frame.addEventListener("pointermove", (e) => {
      const r = frame.getBoundingClientRect();
      px = e.clientX - r.left;
      py = e.clientY - r.top;
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          frame.style.setProperty("--mx", `${px}px`);
          frame.style.setProperty("--my", `${py}px`);
        });
      }
    });
  } else {
    frame.dataset.lens = "scan";
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        frame.classList.add("is-scanning");
        seen.disconnect();
      },
      { threshold: 0.6 },
    );
    seen.observe(frame);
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
