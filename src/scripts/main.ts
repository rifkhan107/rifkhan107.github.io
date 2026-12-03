const root = document.documentElement;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------------------------------------------------------
   History: pick a point on the timeline to read it, filter by
   branch, and fold older commits away.
---------------------------------------------------------------- */
const history = document.querySelector<HTMLElement>("#history");

// Lets the command palette open a commit in the timeline and unfold the log.
const historyApi = { select: (_id: string) => {}, expand: () => {} };

if (history) {
  const points = history.querySelectorAll<HTMLButtonElement>("[data-commit]");
  const details = history.querySelectorAll<HTMLElement>("[data-detail]");

  const select = (id: string) => {
    points.forEach((p) => p.setAttribute("aria-pressed", String(p.dataset.commit === id)));
    details.forEach((d) => (d.hidden = d.dataset.detail !== id));
  };
  historyApi.select = select;
  historyApi.expand = () => expandLog();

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
   Scenes under the photo. One is chosen before paint (inline script
   in Scenes.astro); this wires up the interactive ones, the "another
   one" button, and pauses animation while off screen.
---------------------------------------------------------------- */
const scenesRoot = document.querySelector<HTMLElement>("[data-scenes]");

// Restart CSS animations on elements by removing and re-adding a class.
const restart = (els: Iterable<Element>, cls: string) => {
  const list = [...els];
  list.forEach((el) => el.classList.remove(cls));
  void (list[0] as HTMLElement | undefined)?.offsetWidth;
  list.forEach((el) => el.classList.add(cls));
};

if (scenesRoot) {
  new IntersectionObserver(([e]) => scenesRoot.classList.toggle("is-visible", e.isIntersecting)).observe(
    scenesRoot,
  );

  const scenes = [...scenesRoot.querySelectorAll<HTMLElement>("[data-scene]")];
  const next = scenesRoot.querySelector<HTMLButtonElement>("[data-scene-next]");
  if (next) {
    next.hidden = false;
    next.addEventListener("click", () => {
      const i = scenes.findIndex((s) => s.hasAttribute("data-active"));
      const n = (i + 1) % scenes.length;
      scenes.forEach((s, k) => s.toggleAttribute("data-active", k === n));
      try {
        localStorage.setItem("scene", String(n));
      } catch {
        /* fine without storage */
      }
    });
  }

  const timers = new Map<string, number[]>();
  const later = (key: string, ms: number, fn: () => void) => {
    const list = timers.get(key) ?? [];
    list.push(window.setTimeout(fn, ms));
    timers.set(key, list);
  };

  /* 1. Pods: click one to kill it; the ReplicaSet brings it back. */
  const podScene = scenesRoot.querySelector<HTMLElement>('[data-scene="pods"]');
  if (podScene) {
    const pods = [...podScene.querySelectorAll<HTMLElement>(".pod")];
    const status = podScene.querySelector<HTMLElement>("[data-pods-status]")!;
    const kills = podScene.querySelector<HTMLElement>("[data-pods-kills]")!;
    let killed = 0;
    const updateStatus = () => {
      const up = pods.filter((p) => p.dataset.phase === "alive").length;
      status.textContent = up === pods.length ? "replicas 3/3 Running" : `replicas ${up}/3, self-healing…`;
    };
    pods.forEach((pod, i) => {
      const btn = pod.querySelector<HTMLButtonElement>("[data-pod]")!;
      const name = pod.querySelector<HTMLElement>("[data-pod-name]")!;
      btn.addEventListener("click", () => {
        if (pod.dataset.phase !== "alive") return;
        pod.classList.remove("is-born");
        pod.dataset.phase = "dead";
        btn.disabled = true;
        kills.textContent = String(++killed);
        updateStatus();
        later(`pod${i}`, 1300, () => (pod.dataset.phase = "pending"));
        later(`pod${i}`, 2300, () => {
          const fresh = `web-${Math.random().toString(16).slice(2, 7)}`;
          name.textContent = fresh;
          btn.setAttribute("aria-label", `Kill pod ${fresh}`);
          pod.dataset.phase = "alive";
          restart([pod], "is-born");
          btn.disabled = false;
          updateStatus();
        });
      });
    });
  }

  /* 2. Deploy on Friday: fire, rollback, weekend saved. */
  const friday = scenesRoot.querySelector<HTMLElement>('[data-scene="friday"]');
  if (friday) {
    const btn = friday.querySelector<HTMLButtonElement>("[data-friday-deploy]")!;
    const hint = friday.querySelector<HTMLElement>("[data-friday-hint]")!;
    let survived = 0;
    btn.addEventListener("click", () => {
      if (friday.dataset.phase !== "idle") return;
      btn.disabled = true;
      friday.dataset.phase = "fire";
      later("friday", 2600, () => (friday.dataset.phase = "rollback"));
      later("friday", 4200, () => (friday.dataset.phase = "saved"));
      later("friday", 6800, () => {
        friday.dataset.phase = "idle";
        btn.disabled = false;
        btn.textContent = "Deploy again?";
        hint.textContent = `deploys survived: ${++survived}`;
      });
    });
  }

  /* 3. Whale: each click loads a container; the sixth topples the stack. */
  const whaleScene = scenesRoot.querySelector<HTMLElement>('[data-scene="whale"]');
  if (whaleScene) {
    const whale = whaleScene.querySelector<HTMLButtonElement>("[data-whale]")!;
    const boxes = [...whaleScene.querySelectorAll<SVGGElement>("[data-box]")];
    const stack = whaleScene.querySelector<SVGGElement>("[data-whale-stack]")!;
    const spout = whaleScene.querySelector<SVGGElement>("[data-whale-spout]")!;
    const status = whaleScene.querySelector<HTMLElement>("[data-whale-status]")!;
    const note = whaleScene.querySelector<HTMLElement>("[data-whale-note]")!;
    let count = 2;
    let toppling = false;
    const show = () => {
      boxes.forEach((b, i) => (b.style.display = i < count ? "" : "none"));
      status.textContent = `containers ${count}/5`;
      note.textContent = count >= 5 ? "At capacity. One more?" : "docker run: the whale carries whatever you load.";
    };
    whale.addEventListener("click", () => {
      if (toppling) return;
      restart([spout], "is-now");
      if (count < 5) {
        count++;
        show();
        return;
      }
      toppling = true;
      status.textContent = "CrashLoopBackOff";
      note.textContent = "Too many containers. Restarting with one.";
      restart([stack], "is-toppled");
      later("whale", 1300, () => {
        stack.classList.remove("is-toppled");
        count = 1;
        toppling = false;
        show();
      });
    });
  }

  /* 6. git push --force, then git reflog. */
  const force = scenesRoot.querySelector<HTMLElement>('[data-scene="force"]');
  if (force) {
    const btn = force.querySelector<HTMLButtonElement>("[data-force-btn]")!;
    const status = force.querySelector<HTMLElement>("[data-force-status]")!;
    const hint = force.querySelector<HTMLElement>("[data-force-hint]")!;
    const block = force.querySelector<HTMLElement>(".force-block")!;
    btn.addEventListener("click", () => {
      btn.disabled = true;
      if (force.dataset.phase === "calm") {
        force.dataset.phase = "forced";
        restart([block], "is-shoving");
        status.textContent = "Everything up-to-date. It wasn't.";
        later("force", 900, () => {
          btn.textContent = "git reflog";
          hint.textContent = "undo, quietly";
          btn.disabled = false;
        });
      } else {
        force.dataset.phase = "restored";
        status.textContent = "reflog: 4 commits restored";
        hint.textContent = "apologised in #devops";
        later("force", 1400, () => {
          force.dataset.phase = "calm";
          status.textContent = "main: 4 commits from teammates";
          btn.textContent = "git push --force";
          hint.textContent = "what could go wrong, part two";
          btn.disabled = false;
        });
      }
    });
  }

  /* 7. Coffee: click the mug to refill and restart the slow drain. */
  const coffee = scenesRoot.querySelector<HTMLElement>('[data-scene="coffee"]');
  if (coffee) {
    const mug = coffee.querySelector<HTMLButtonElement>("[data-mug]")!;
    const pour = coffee.querySelector<SVGGElement>(".pour")!;
    const brewing = [...coffee.querySelectorAll(".brew")];
    mug.addEventListener("click", () => {
      restart(brewing, "brew");
      restart([pour], "is-pouring");
    });
  }

  /* 8. Works on my machine: ship it in a container. */
  const machine = scenesRoot.querySelector<HTMLElement>('[data-scene="machine"]');
  if (machine) {
    const btn = machine.querySelector<HTMLButtonElement>("[data-machine-btn]")!;
    const status = machine.querySelector<HTMLElement>("[data-machine-status]")!;
    const hint = machine.querySelector<HTMLElement>("[data-machine-hint]")!;
    btn.addEventListener("click", () => {
      btn.disabled = true;
      machine.dataset.phase = "shipping";
      status.textContent = "docker build && docker push…";
      later("machine", 1200, () => {
        machine.dataset.phase = "fixed";
        status.textContent = "prod: works. same container.";
        hint.textContent = "the machine was the problem all along";
      });
      later("machine", 5200, () => {
        machine.dataset.phase = "broken";
        status.textContent = "laptop: works. prod: 500.";
        hint.textContent = "someone edited prod by hand again";
        btn.textContent = "Ship it again";
        btn.disabled = false;
      });
    });
  }

  /* 9. Rubber duck: every click, a better question than yours. */
  const duckScene = scenesRoot.querySelector<HTMLElement>('[data-scene="duck"]');
  if (duckScene) {
    const duck = duckScene.querySelector<HTMLButtonElement>("[data-duck]")!;
    const bubble = duckScene.querySelector<HTMLElement>("[data-duck-bubble]")!;
    const count = duckScene.querySelector<HTMLElement>("[data-duck-count]")!;
    const questions = [
      "Quack. Is it DNS?",
      "Quack. What do the logs actually say?",
      "Quack. Did you try turning it off and on again?",
      "Quack. Is the env var set where it runs?",
      "Quack. Did you push to the right branch?",
      "Quack. Is the pod even running?",
      "Quack. Have you checked the YAML indentation?",
      "Quack. Could it be cached?",
      "Quack. What changed since it last worked?",
      "Quack. Did you read the error, all of it?",
    ];
    let asked = 0;
    let last = -1;
    duck.addEventListener("click", () => {
      let i = Math.floor(Math.random() * questions.length);
      if (i === last) i = (i + 1) % questions.length;
      last = i;
      bubble.textContent = questions[i];
      count.textContent = String(++asked);
      restart([duck], "is-quack");
      restart([bubble], "is-new");
    });
  }

  /* 10. 3 AM on-call: tap the buzzing phone to acknowledge. */
  const pager = scenesRoot.querySelector<HTMLElement>('[data-scene="pager"]');
  if (pager) {
    const phone = pager.querySelector<HTMLButtonElement>("[data-pager]")!;
    const status = pager.querySelector<HTMLElement>("[data-pager-status]")!;
    const card = pager.querySelector<HTMLElement>("[data-pager-card]")!;
    const note = pager.querySelector<HTMLElement>("[data-pager-note]")!;
    let acks = 0;
    phone.addEventListener("click", () => {
      if (pager.dataset.phase === "awake") return;
      pager.dataset.phase = "awake";
      acks++;
      status.textContent = "ack'd. it was DNS.";
      card.textContent = "acknowledged: disk 97% on prod-db";
      note.textContent = `Pages acknowledged at 3 AM: ${acks}`;
      later("pager", 4000, () => {
        pager.dataset.phase = "asleep";
        status.textContent = "on-call. asleep.";
        card.textContent = "PagerDuty: disk 97% on prod-db";
      });
    });
  }

  /* 11. YAML: one space breaks it; fix it and another line breaks. */
  const yaml = scenesRoot.querySelector<HTMLElement>('[data-scene="yaml"]');
  if (yaml) {
    const btn = yaml.querySelector<HTMLButtonElement>("[data-yaml-btn]")!;
    const status = yaml.querySelector<HTMLElement>("[data-yaml-status]")!;
    const hint = yaml.querySelector<HTMLElement>("[data-yaml-hint]")!;
    const lines = [...yaml.querySelectorAll<HTMLElement>("[data-yaml-line]")];
    btn.addEventListener("click", () => {
      btn.disabled = true;
      yaml.dataset.phase = "fixed";
      status.textContent = "deployment.apps/web configured";
      hint.textContent = "it deployed. for now.";
      later("yaml", 3200, () => {
        const bad = lines.findIndex((l) => l.classList.contains("y-bad"));
        lines[bad]?.classList.remove("y-bad");
        let n = Math.floor(Math.random() * lines.length);
        if (n === bad) n = (n + 1) % lines.length;
        lines[n].classList.add("y-bad");
        yaml.dataset.phase = "broken";
        status.textContent = "error: mapping values are not allowed here";
        hint.textContent = "someone touched it again";
        btn.disabled = false;
      });
    });
  }

  /* 12. Load balancer: round-robin requests; click a server to take it down. */
  const lb = scenesRoot.querySelector<HTMLElement>('[data-scene="lb"]');
  if (lb) {
    const stage = lb.querySelector<HTMLElement>("[data-lb-stage]")!;
    const servers = [...lb.querySelectorAll<HTMLButtonElement>("[data-lb-server]")];
    const status = lb.querySelector<HTMLElement>("[data-lb-status]")!;
    const served = lb.querySelector<HTMLElement>("[data-lb-served]")!;
    const centres = [18, 56, 94];
    let next = 0;
    let total = 0;

    const healthy = () => servers.filter((s) => !s.hasAttribute("data-down"));
    const updateStatus = () => {
      const up = healthy().length;
      status.textContent =
        up === 3 ? "3/3 healthy" : up === 0 ? "0/3 healthy. it's a holiday." : `${up}/3 healthy, rerouting`;
    };

    servers.forEach((server, i) =>
      server.addEventListener("click", () => {
        if (server.hasAttribute("data-down")) return;
        server.setAttribute("data-down", "");
        server.setAttribute("aria-label", `Server ${i + 1} is down`);
        updateStatus();
        later(`lb${i}`, 6000, () => {
          server.removeAttribute("data-down");
          server.setAttribute("aria-label", `Take server ${i + 1} down`);
          updateStatus();
        });
      }),
    );

    window.setInterval(() => {
      if (reduceMotion || !lb.hasAttribute("data-active") || !scenesRoot.classList.contains("is-visible")) return;
      const up = healthy();
      if (!up.length) return;
      let target = servers[next % 3];
      for (let k = 0; k < 3 && target.hasAttribute("data-down"); k++) target = servers[++next % 3];
      next++;
      const index = servers.indexOf(target);
      const dot = document.createElement("span");
      dot.className = "lb-dot";
      dot.style.setProperty("--ty", `${centres[index]}px`);
      stage.append(dot);
      dot.addEventListener("animationend", () => {
        dot.remove();
        served.textContent = String(++total);
        target.classList.add("is-hit");
        window.setTimeout(() => target.classList.remove("is-hit"), 140);
      });
    }, 420);
  }

  /* 13. Flaky test: re-run until green. */
  const flaky = scenesRoot.querySelector<HTMLElement>('[data-scene="flaky"]');
  if (flaky) {
    const btn = flaky.querySelector<HTMLButtonElement>("[data-flaky-btn]")!;
    const status = flaky.querySelector<HTMLElement>("[data-flaky-status]")!;
    const runs = flaky.querySelector<HTMLElement>("[data-flaky-runs]")!;
    const hint = flaky.querySelector<HTMLElement>("[data-flaky-hint]")!;
    let count = 0;
    btn.addEventListener("click", () => {
      btn.disabled = true;
      flaky.dataset.result = "running";
      status.textContent = "CI: running…";
      runs.textContent = String(++count);
      later("flaky", 1200, () => {
        const pass = Math.random() < 0.45;
        flaky.dataset.result = pass ? "pass" : "fail";
        status.textContent = pass ? "CI: 242 passed. ship it before it notices." : "CI: 241 passed, 1 failed";
        hint.textContent = pass ? `green after ${count} re-run${count === 1 ? "" : "s"}` : "retrying is a strategy";
        btn.disabled = false;
      });
    });
  }

  /* 14. Autoscaling: post on Hacker News, watch the HPA scale out and back. */
  const hpa = scenesRoot.querySelector<HTMLElement>('[data-scene="hpa"]');
  if (hpa) {
    const btn = hpa.querySelector<HTMLButtonElement>("[data-hpa-btn]")!;
    const status = hpa.querySelector<HTMLElement>("[data-hpa-status]")!;
    const hint = hpa.querySelector<HTMLElement>("[data-hpa-hint]")!;
    const box = hpa.querySelector<HTMLElement>("[data-hpa-pods]")!;
    const POD =
      '<svg viewBox="0 0 26 24" width="26" height="24" aria-hidden="true"><rect x="2" y="2" width="22" height="20" rx="7" fill="var(--bg)" stroke="currentColor" stroke-width="2"></rect><circle cx="9.5" cy="11" r="1.8" fill="currentColor"></circle><circle cx="16.5" cy="11" r="1.8" fill="currentColor"></circle></svg>';
    const cpu = [0, 0, 180, 140, 112, 95, 82, 74, 68];
    const setPods = (n: number) => {
      while (box.children.length < n) {
        const pod = document.createElement("span");
        pod.className = "mini-pod";
        pod.innerHTML = POD;
        box.append(pod);
      }
      while (box.children.length > n) box.lastElementChild?.remove();
    };
    setPods(2);
    btn.addEventListener("click", () => {
      btn.disabled = true;
      hpa.dataset.phase = "spike";
      status.textContent = "pods 2, cpu 180%";
      hint.textContent = "front page. oh no. oh yes.";
      for (let n = 3; n <= 8; n++) {
        later("hpa", (n - 2) * 380, () => {
          setPods(n);
          status.textContent = `pods ${n}, cpu ${cpu[n]}%`;
        });
      }
      later("hpa", 4800, () => {
        hpa.dataset.phase = "calm";
        hint.textContent = "traffic gone. scaling in…";
      });
      for (let n = 7; n >= 2; n--) {
        later("hpa", 4800 + (8 - n) * 420, () => {
          setPods(n);
          status.textContent = `pods ${n}, cpu ${Math.round(35 + (n - 2) * 3)}%`;
        });
      }
      later("hpa", 4800 + 6 * 420 + 200, () => {
        status.textContent = "pods 2, cpu 35%";
        hint.textContent = "scaled back to 2. the bill survived.";
        btn.textContent = "Post it again";
        btn.disabled = false;
      });
    });
  }

  /* 15. Cloud bill: it only goes up, until someone turns dev off. */
  const bill = scenesRoot.querySelector<HTMLElement>('[data-scene="bill"]');
  if (bill) {
    const btn = bill.querySelector<HTMLButtonElement>("[data-bill-btn]")!;
    const totalEl = bill.querySelector<HTMLElement>("[data-bill-total]")!;
    const hint = bill.querySelector<HTMLElement>("[data-bill-hint]")!;
    const burn = bill.querySelector<HTMLElement>("[data-bill-burn]")!;
    let total = 1204.17;
    let rate = 0.42;
    const money = (n: number) => n.toFixed(2);
    window.setInterval(() => {
      if (!bill.hasAttribute("data-active") || !scenesRoot.classList.contains("is-visible")) return;
      total += rate * (0.6 + Math.random() * 0.8);
      totalEl.textContent = money(total);
    }, 400);
    btn.addEventListener("click", () => {
      btn.disabled = true;
      const saved = total * 0.38;
      total -= saved;
      rate = 0.18;
      totalEl.textContent = money(total);
      burn.textContent = "$0.18 per minute";
      hint.textContent = `saved $${money(saved)}. pizza for the team.`;
      later("bill", 4200, () => {
        total += 480;
        rate = 0.42;
        totalEl.textContent = money(total);
        burn.textContent = "$0.42 per minute";
        hint.textContent = "someone left a GPU running. again.";
        btn.disabled = false;
      });
    });
  }

  /* 16. git blame, git log, git revert. */
  const blame = scenesRoot.querySelector<HTMLElement>('[data-scene="blame"]');
  if (blame) {
    const btn = blame.querySelector<HTMLButtonElement>("[data-blame-btn]")!;
    const status = blame.querySelector<HTMLElement>("[data-blame-status]")!;
    const hint = blame.querySelector<HTMLElement>("[data-blame-hint]")!;
    const note = blame.querySelector<HTMLElement>("[data-blame-note]")!;
    const steps = [
      { status: "who wrote this?", note: "you, 3 years ago", hint: "find out who did this", next: "git blame" },
      { status: "the culprit has been found", note: "you, 3 years ago", hint: "it was you", next: "git log -1" },
      { status: 'commit message: "temporary fix"', note: "temporary fix, 3 years ago", hint: "nothing is more permanent", next: "git revert" },
      { status: "reverted. the race condition is back.", note: "reverted just now", hint: "put it back. quietly.", next: "start over" },
    ];
    btn.addEventListener("click", () => {
      const step = (Number(blame.dataset.step) + 1) % steps.length;
      blame.dataset.step = String(step);
      status.textContent = steps[step].status;
      note.textContent = steps[step].note;
      hint.textContent = steps[step].hint;
      btn.textContent = steps[step].next;
    });
  }

  /* 17. Merge conflict: current, incoming, or (worst) both. */
  const conflict = scenesRoot.querySelector<HTMLElement>('[data-scene="conflict"]');
  if (conflict) {
    const btn = conflict.querySelector<HTMLButtonElement>("[data-conflict-btn]")!;
    const status = conflict.querySelector<HTMLElement>("[data-conflict-status]")!;
    const hint = conflict.querySelector<HTMLElement>("[data-conflict-hint]")!;
    const states = [
      { choice: "none", status: "CONFLICT: merge conflict in values.yaml", hint: "pick a side", next: "Accept current" },
      { choice: "current", status: "resolved. marketing is sad.", hint: "3 replicas for Black Friday", next: "Accept incoming" },
      { choice: "incoming", status: "resolved. finance is sad.", hint: "30 replicas, every day", next: "Accept both" },
      { choice: "both", status: "YAML is valid. the cluster is confused.", hint: "duplicate key, last one wins", next: "Undo merge" },
    ];
    let i = 0;
    btn.addEventListener("click", () => {
      i = (i + 1) % states.length;
      conflict.dataset.choice = states[i].choice;
      status.textContent = states[i].status;
      hint.textContent = states[i].hint;
      btn.textContent = states[i].next;
    });
  }
}

/* ---------------------------------------------------------------
   Command palette: Ctrl/⌘ K, or the header button. Type to filter
   sections, roles, certifications, articles and repositories.
---------------------------------------------------------------- */
const palette = document.querySelector<HTMLDialogElement>("[data-palette]");
const toastEl = document.querySelector<HTMLElement>("[data-toast]");
let toastTimer = 0;

function toast(message: string) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove("is-visible"), 2200);
}

if (palette) {
  const input = palette.querySelector<HTMLInputElement>("[data-pal-input]")!;
  const items = [...palette.querySelectorAll<HTMLElement>(".pal-item")];
  const groups = [...palette.querySelectorAll<HTMLElement>("[data-pal-group]")];
  const empty = palette.querySelector<HTMLElement>("[data-pal-empty]");
  const email = document.querySelector<HTMLAnchorElement>('a[href^="mailto:"]')?.href.replace("mailto:", "") ?? "";
  let visible = items;
  let active = 0;

  if (/Mac|iPhone|iPad/.test(navigator.platform)) {
    document.querySelectorAll("[data-pal-kbd]").forEach((k) => (k.textContent = "⌘K"));
  }

  const setActive = (i: number) => {
    visible[active]?.setAttribute("aria-selected", "false");
    active = Math.max(0, Math.min(i, visible.length - 1));
    const el = visible[active];
    if (el) {
      el.setAttribute("aria-selected", "true");
      input.setAttribute("aria-activedescendant", el.id);
      el.scrollIntoView({ block: "nearest" });
    } else {
      input.removeAttribute("aria-activedescendant");
    }
  };

  const render = () => {
    const q = input.value.trim().toLowerCase();
    items.forEach((it) => it.setAttribute("aria-selected", "false"));
    visible = [];
    for (const it of items) {
      const match = !q || q.split(/\s+/).every((word) => it.dataset.search!.includes(word));
      it.hidden = !match;
      if (match) visible.push(it);
    }
    groups.forEach((g) => (g.hidden = !g.querySelector(".pal-item:not([hidden])")));
    if (empty) empty.hidden = visible.length > 0;
    active = 0;
    setActive(0);
  };

  const open = () => {
    if (palette.open) return;
    input.value = "";
    render();
    palette.showModal();
    input.focus();
  };

  const goTo = (hash: string) => {
    const target = document.querySelector<HTMLElement>(hash);
    if (!target) return;
    if (target.matches(".row[data-older]")) historyApi.expand();
    if (target.matches(".row")) historyApi.select(target.id.slice(2));
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: target.matches(".row") ? "center" : "start" });
    target.focus({ preventScroll: true });
    window.history.replaceState(null, "", hash);
  };

  const run = (el: HTMLElement) => {
    const { action, href } = el.dataset;
    palette.close();
    if (action === "copy-email") {
      navigator.clipboard?.writeText(email).then(
        () => toast("Email address copied"),
        () => toast(email),
      );
    } else if (action === "theme") {
      document.querySelector<HTMLButtonElement>("[data-theme-toggle]")?.click();
    } else if (href && el.dataset.external !== undefined) {
      window.open(href, "_blank", "noopener");
    } else if (href) {
      goTo(href);
    }
  };

  input.addEventListener("input", render);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive(active + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive(active - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (visible[active]) run(visible[active]);
    }
  });

  items.forEach((it) => {
    it.addEventListener("click", () => run(it));
    it.addEventListener("pointermove", () => {
      const i = visible.indexOf(it);
      if (i >= 0 && i !== active) setActive(i);
    });
  });

  // A click on the backdrop lands on the dialog itself.
  palette.addEventListener("click", (e) => {
    if (e.target === palette) palette.close();
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (palette.open) palette.close();
      else open();
    }
  });

  document.querySelectorAll<HTMLButtonElement>("[data-pal-open]").forEach((b) => {
    b.hidden = false;
    b.addEventListener("click", open);
  });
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
