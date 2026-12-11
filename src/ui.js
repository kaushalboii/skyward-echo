(() => {
  const I18n = window.SkyHopI18n;
  const Storage = window.SkyHopStorage;
  const Audio = window.SkyHopAudio;
  const World = window.SkyHopWorld;
  const Renderer = window.SkyHopRenderer;
  const Input = window.SkyHopInput;

  const ICONS = {
    stats: `<svg viewBox="0 0 24 24" class="sh-line" aria-hidden="true"><path d="M5 20v-7M12 20V4M19 20v-11"/></svg>`,
    sound: `<svg viewBox="0 0 24 24" class="sh-line" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4zM17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11"/></svg>`,
    haptic: `<svg viewBox="0 0 24 24" class="sh-line" aria-hidden="true"><rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4 9v6M1.5 11v2M20 9v6M22.5 11v2"/></svg>`,
    pause: `<svg viewBox="0 0 24 24" class="sh-line" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>`,
    play: `<svg viewBox="0 0 24 24" class="sh-solid sh-flip" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>`,
    duel: `<svg viewBox="0 0 24 24" class="sh-solid" aria-hidden="true"><circle cx="8" cy="8" r="4"/><circle cx="17" cy="9" r="3.2"/><path d="M1 20c0-9 14-9 14 0zM16 20c0-3-1-5-2-6 4-3 9 0 9 6z"/></svg>`
  };

  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "className") node.className = v;
      else if (k === "html") node.innerHTML = v;
      else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === "hidden") node.hidden = !!v;
      else node.setAttribute(k, v === true ? "" : String(v));
    }
    for (const ch of children.flat()) {
      if (ch === null || ch === undefined || ch === false) continue;
      node.appendChild(typeof ch === "string" ? document.createTextNode(ch) : ch);
    }
    return node;
  }

  class SkyHopApp {
    constructor(mountNode) {
      this.mountNode = mountNode;
      this.t = I18n.createTranslator();
      this.stats = Storage.loadStats();
      this.settings = Storage.loadSettings();
      this.showHaptic = Storage.hasHapticSupport();

      Audio.setSoundEnabled(this.settings.sound);
      Storage.setHapticEnabled(this.settings.haptic);

      this.root = el("div", {
        className: `sh-root${this.t.rtl ? " is-rtl" : ""}${this.t.cyr ? " is-cyr" : ""}`,
        dir: this.t.rtl ? "rtl" : "ltr",
        lang: this.t.locale
      });
      this.root.addEventListener("pointerdown", () => Audio.unlock(), { capture: true });
      this.root.addEventListener("keydown", () => Audio.unlock(), { capture: true });
      this.mountNode.replaceChildren(this.root);

      this.activeModal = null;
      this.homeSky = null;
      this.session = null;
      this.showHome();
    }

    toggleSound() {
      this.settings = { ...this.settings, sound: !this.settings.sound };
      Audio.setSoundEnabled(this.settings.sound);
      if (this.settings.sound) Audio.play("toggle");
      Storage.saveSettings(this.settings);
      this.syncToggleButtons();
    }

    toggleHaptic() {
      this.settings = { ...this.settings, haptic: !this.settings.haptic };
      Storage.setHapticEnabled(this.settings.haptic);
      if (this.settings.haptic) Storage.pulseHaptic("tap");
      Storage.saveSettings(this.settings);
      this.syncToggleButtons();
    }

    syncToggleButtons() {
      this.root.querySelectorAll("[data-toggle='sound']").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(this.settings.sound));
      });
      this.root.querySelectorAll("[data-toggle='haptic']").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(this.settings.haptic));
      });
    }

    makeToggleButtons() {
      const btns = [
        el("button", {
          type: "button",
          className: "sh-icon",
          "data-toggle": "sound",
          "aria-label": this.t("sound"),
          "aria-pressed": String(this.settings.sound),
          html: ICONS.sound,
          onClick: () => this.toggleSound()
        })
      ];
      if (this.showHaptic) {
        btns.push(
          el("button", {
            type: "button",
            className: "sh-icon",
            "data-toggle": "haptic",
            "aria-label": this.t("vibration"),
            "aria-pressed": String(this.settings.haptic),
            html: ICONS.haptic,
            onClick: () => this.toggleHaptic()
          })
        );
      }
      return btns;
    }

    closeModal(playClose = true) {
      if (!this.activeModal) return;
      if (playClose) Audio.play("close");
      this.activeModal.cleanup();
      this.activeModal = null;
    }

    openSheet(title, buildBody, onDismiss) {
      this.closeModal(false);
      const prevFocus = document.activeElement;
      const card = el("div", {
        className: "sh-card",
        role: "dialog",
        "aria-modal": "true",
        "aria-label": title
      }, el("h2", { className: "sh-card-title" }, title));

      buildBody(card);

      const backdrop = el("div", {
        className: "sh-backdrop",
        onPointerdown: (e) => {
          if (e.target === backdrop) close();
        }
      }, card);

      const onKey = (e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          close();
        }
      };
      window.addEventListener("keydown", onKey);

      const close = () => {
        cleanup();
        this.activeModal = null;
        if (onDismiss) onDismiss();
      };

      const cleanup = () => {
        window.removeEventListener("keydown", onKey);
        backdrop.remove();
        prevFocus?.focus?.({ preventScroll: true });
      };

      this.activeModal = { cleanup, backdrop };
      this.root.appendChild(backdrop);
      card.querySelector("button")?.focus({ preventScroll: true });
      return close;
    }

    showStatsModal() {
      Audio.play("open");
      Storage.pulseHaptic("tap");
      let closeFn = null;
      const rows = [
        [this.t("stat_best"), this.t("meters", { n: this.t.num(this.stats.best) })],
        [this.t("stat_runs"), this.t.num(this.stats.runs)],
        [this.t("stat_lights"), this.t.num(this.stats.lights)],
        [this.t("stat_wins"), this.t.num(this.stats.wins)]
      ];
      closeFn = this.openSheet(
        this.t("stats_title"),
        (card) => {
          card.appendChild(
            el(
              "dl",
              { className: "sh-stats" },
              rows.map(([label, val]) =>
                el("div", {}, el("dt", {}, label), el("dd", {}, val))
              )
            )
          );
          card.appendChild(
            el(
              "button",
              {
                type: "button",
                className: "sh-btn sh-btn-primary sh-btn-block",
                onClick: () => {
                  Audio.play("close");
                  closeFn();
                }
              },
              el("b", {}, this.t("close"))
            )
          );
        },
        () => Audio.play("close")
      );
    }

    showHelpModal() {
      Audio.play("open");
      Storage.pulseHaptic("tap");
      let closeFn = null;
      closeFn = this.openSheet(
        this.t("how_to_play"),
        (card) => {
          card.appendChild(el("p", { className: "sh-card-text" }, this.t("help_goal")));
          const controls = el("p", { className: "sh-card-text" }, this.t("help_keys"), el("br"), this.t("help_touch"));
          card.appendChild(controls);
          card.appendChild(
            el(
              "div",
              { className: "sh-card-actions" },
              el(
                "button",
                {
                  type: "button",
                  className: "sh-btn sh-btn-primary sh-btn-block",
                  onClick: () => {
                    Audio.play("close");
                    closeFn();
                  }
                },
                el("b", {}, this.t("got_it"))
              )
            )
          );
        },
        () => Audio.play("close")
      );
    }

    showDuelSetupModal() {
      Audio.play("open");
      Storage.pulseHaptic("tap");
      let closeFn = null;
      closeFn = this.openSheet(
        this.t("duel"),
        (card) => {
          card.appendChild(el("p", { className: "sh-card-text" }, this.t("duel_setup_body")));
          card.appendChild(
            el(
              "div",
              { className: "sh-card-actions" },
              el(
                "button",
                {
                  type: "button",
                  className: "sh-btn sh-btn-block",
                  onClick: () => {
                    closeFn();
                    this.startDuel("casual");
                  }
                },
                el("b", {}, this.t("duel_casual"))
              ),
              el(
                "button",
                {
                  type: "button",
                  className: "sh-btn sh-btn-primary sh-btn-block",
                  onClick: () => {
                    closeFn();
                    this.startDuel("skilled");
                  }
                },
                el("b", {}, this.t("duel_skilled"))
              ),
              el(
                "button",
                {
                  type: "button",
                  className: "sh-btn sh-btn-block",
                  onClick: () => {
                    closeFn();
                    this.startDuel("master");
                  }
                },
                el("b", {}, this.t("duel_master"))
              ),
              el(
                "button",
                {
                  type: "button",
                  className: "sh-link",
                  onClick: () => {
                    Audio.play("close");
                    closeFn();
                  }
                },
                this.t("close")
              )
            )
          );
        },
        () => Audio.play("close")
      );
    }

    cleanupScreen() {
      this.closeModal(false);
      if (this.homeSky) {
        this.homeSky.destroy();
        this.homeSky = null;
      }
      if (this.session) {
        this.session.destroy();
        this.session = null;
      }
      this.root.replaceChildren();
    }

    showHome() {
      this.cleanupScreen();
      Audio.setHomeMusicWanted(true);

      const canvas = el("canvas", { className: "sh-sky", "aria-hidden": "true" });
      const stage = el("div", { className: "sh-stage" });

      const home = el(
        "div",
        { className: "sh-home" },
        canvas,
        el(
          "main",
          { className: "sh-home-grid" },
          el(
            "div",
            { className: "sh-hud" },
            el("button", {
              type: "button",
              className: "sh-icon",
              "aria-label": this.t("stats"),
              html: ICONS.stats,
              onClick: () => this.showStatsModal()
            }),
            el("div", { className: "sh-hud-end" }, this.makeToggleButtons())
          ),
          el("h1", { className: "sh-title", dir: "ltr" }, I18n.GAME_TITLE),
          stage,
          el(
            "nav",
            { className: "sh-menu", "aria-label": this.t("menu") },
            el(
              "button",
              {
                type: "button",
                className: "sh-btn sh-btn-primary sh-btn-play",
                onClick: () => this.startSolo()
              },
              el("span", { html: ICONS.play }),
              el("b", {}, this.t("play"))
            ),
            el(
              "button",
              {
                type: "button",
                className: "sh-btn",
                onClick: () => this.showDuelSetupModal()
              },
              el("span", { html: ICONS.duel }),
              el("b", {}, this.t("duel"))
            ),
            el(
              "button",
              {
                type: "button",
                className: "sh-link",
                onClick: () => this.showHelpModal()
              },
              this.t("how_to_play")
            )
          )
        )
      );

      this.root.appendChild(home);
      this.homeSky = new Renderer.HomeSkyRenderer(canvas, stage);
    }

    startSolo() {
      Audio.play("tap");
      Storage.pulseHaptic("tap");
      this.startRun({ duel: null });
    }

    startDuel(difficulty = "skilled") {
      Audio.play("tap");
      Storage.pulseHaptic("tap");
      this.startRun({ duel: { difficulty } });
    }

    startRun({ duel }) {
      this.cleanupScreen();
      Audio.setHomeMusicWanted(false);

      const canvas = el("canvas", { className: "sh-game", "aria-hidden": "true" });
      const stagePlay = el("div", { className: "sh-stage-play" }, canvas);
      const heightSpan = el("span", {}, this.t("meters", { n: this.t.num(0) }));
      const lightsSpan = el("span", {}, this.t.num(0));

      const renderer = new Renderer.GameRenderer(canvas);
      const seed = (Math.random() * 0xffffffff) >>> 0;
      const isDuel = Boolean(duel);
      const rival = isDuel ? new World.RivalClimber(seed, renderer.viewH, duel.difficulty, 26) : null;
      const rivalName = rival ? rival.name : this.t("rival");

      const hud = el(
        "div",
        { className: "sh-hud-play" },
        el("button", {
          type: "button",
          className: "sh-icon sh-icon-sm",
          "aria-label": this.t(isDuel ? "menu" : "pause"),
          html: ICONS.pause,
          onClick: () => openPauseOrDuelMenu()
        }),
        el("div", { className: "sh-height", "aria-live": "off" }, heightSpan),
        el(
          "div",
          { className: "sh-lights", "aria-label": this.t("lights") },
          el("span", { "aria-hidden": "true" }, "\u2726"),
          lightsSpan
        )
      );

      let rivalHeightSpan = null;
      let tagYou = null;
      let tagRival = null;
      let rivalArrow = null;
      let countdownEl = null;
      let watchingEl = null;

      if (isDuel) {
        rivalHeightSpan = el("span", {}, this.t("meters", { n: this.t.num(0) }));
        hud.appendChild(
          el(
            "div",
            { className: "sh-rival-pill" },
            el("span", { className: "sh-rival-name" }, rivalName),
            rivalHeightSpan
          )
        );
      }

      const playEl = el("div", { className: "sh-play" }, stagePlay, hud);

      if (isDuel) {
        tagYou = el("span", { className: "sh-tag sh-tag-you" }, this.t("you"));
        tagRival = el("span", { className: "sh-tag sh-tag-rival", hidden: true }, rivalName);
        rivalArrow = el("div", { className: "sh-rival-arrow", hidden: true });
        countdownEl = el("div", { className: "sh-count", "aria-live": "assertive", hidden: true });
        watchingEl = el("p", { className: "sh-watching", hidden: true }, this.t("watching"));
        playEl.appendChild(el("div", { className: "sh-tags", "aria-hidden": "true" }, tagYou, tagRival, rivalArrow));
        playEl.appendChild(countdownEl);
        playEl.appendChild(watchingEl);
      }

      this.root.appendChild(playEl);

      renderer.resize();
      const world = World.createWorld(seed, renderer.viewH);
      if (isDuel) {
        world.player.x = 180 - 26;
        world.player.facing = 1;
      }

      const input = new Input.InputController(stagePlay, (cx) => renderer.toWorldX(cx));
      const startAt = isDuel ? performance.now() + 3500 : 0;

      let paused = false;
      let duelMenuOpen = false;
      let raf = 0;
      let lastTs = performance.now();
      let acc = 0;
      let lastHeight = -1;
      let lastLights = -1;
      let lastZoneIdx = World.zoneIndexForMeters(World.worldHeightMeters(world));
      let bounceSeq = 0;
      let fellAt = null;
      let usedContinue = false;
      let runEnded = false;
      let duelLoseTimer = null;
      let activeZoneBanner = null;
      const runStartTs = performance.now();

      const buildRunResult = (ts) => ({
        height: World.worldHeightMeters(world),
        lights: world.lightsTaken,
        seconds: Math.round((ts - runStartTs) / 1000)
      });

      const showZoneBanner = (zoneId) => {
        if (activeZoneBanner) activeZoneBanner.remove();
        const banner = el(
          "div",
          {
            className: "sh-zone",
            role: "status",
            "aria-live": "polite",
            onAnimationend: () => {
              banner.remove();
              if (activeZoneBanner === banner) activeZoneBanner = null;
            }
          },
          el("span", {}, this.t(`zone_${zoneId}`))
        );
        activeZoneBanner = banner;
        playEl.appendChild(banner);
      };

      const updateDuelTags = (pose) => {
        if (!isDuel) return;
        const headOffset = 58 * renderer.scale;
        if (tagYou) {
          tagYou.hidden = !world.player.alive;
          tagYou.style.transform = `translate(${renderer.screenX(world.player.x)}px, ${renderer.screenY(world, world.player.y) - headOffset}px) translate(-50%, -100%)`;
        }
        if (!tagRival || !rivalArrow) return;
        if (!pose) {
          tagRival.hidden = true;
          rivalArrow.hidden = true;
          return;
        }
        const rx = renderer.screenX(pose.x);
        const ry = renderer.screenY(world, pose.y);
        const dir = ry < headOffset + 20 ? "up" : ry > renderer.H + 10 ? "down" : null;
        tagRival.hidden = dir !== null;
        rivalArrow.hidden = dir === null;
        if (dir === null) {
          const px = renderer.screenX(world.player.x);
          const py = renderer.screenY(world, world.player.y);
          const overlap = world.player.alive && Math.abs(rx - px) < 110 && Math.abs(ry - py) < 34;
          tagRival.style.transform = `translate(${rx}px, ${ry - headOffset - (overlap ? 28 : 0)}px) translate(-50%, -100%)`;
        } else {
          rivalArrow.dataset.dir = dir;
          rivalArrow.style.transform = `translateX(${Math.max(30, Math.min(renderer.W - 30, rx))}px) translateX(-50%)`;
        }
      };

      const showContinueOffer = () => {
        let settled = false;
        let timer = null;
        Audio.play("best");

        const finish = (accepted) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          backdrop.remove();
          if (accepted) {
            usedContinue = true;
            World.rescuePlayer(world);
            fellAt = null;
            input.enabled = true;
            input.reset();
            lastTs = performance.now();
            acc = 0;
            raf = requestAnimationFrame(tick);
          } else {
            finishSoloRun(performance.now());
          }
        };

        timer = setTimeout(() => finish(false), 7000);

        const card = el(
          "div",
          { className: "sh-card sh-offer" },
          el("div", {
            html: `<svg class="sh-offer-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="44" class="sh-offer-run" style="animation-duration:7s"/></svg>`
          }),
          el("h2", { className: "sh-card-title", id: "sh-offer-title" }, this.t("record_title")),
          el("p", { className: "sh-card-text" }, this.t("record_body")),
          el(
            "div",
            { className: "sh-card-actions" },
            el(
              "button",
              {
                type: "button",
                className: "sh-btn sh-btn-primary sh-btn-block",
                onClick: () => finish(true)
              },
              el("b", {}, this.t("continue"))
            ),
            el(
              "button",
              {
                type: "button",
                className: "sh-btn sh-btn-block",
                onClick: () => finish(false)
              },
              el("b", {}, this.t("end_run"))
            )
          )
        );

        const backdrop = el(
          "div",
          {
            className: "sh-backdrop",
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": "sh-offer-title"
          },
          card
        );
        playEl.appendChild(backdrop);
        card.querySelector("button")?.focus({ preventScroll: true });
      };

      const finishSoloRun = (ts) => {
        if (runEnded) return;
        runEnded = true;
        cancelAnimationFrame(raf);
        input.enabled = false;
        input.reset();

        const result = buildRunResult(ts);
        const prev = this.stats;
        const updated = Storage.recordRun(prev, result);
        const isNewBest = result.height > prev.best && prev.runs > 0;
        this.stats = updated;
        Storage.saveStats(updated);
        if (isNewBest) Audio.play("best");

        const over = el(
          "div",
          {
            className: "sh-over",
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": "sh-over-title"
          },
          el(
            "div",
            { className: "sh-over-card" },
            el("h2", { className: "sh-card-title", id: "sh-over-title" }, this.t("you_fell")),
            el("p", { className: "sh-over-big" }, this.t("meters", { n: this.t.num(result.height) })),
            isNewBest ? el("p", { className: "sh-over-badge" }, this.t("new_best")) : null,
            el(
              "p",
              { className: "sh-over-sub" },
              this.t("over_line", {
                best: this.t("meters", { n: this.t.num(updated.best) }),
                n: this.t.num(result.lights)
              })
            )
          ),
          el(
            "div",
            { className: "sh-over-actions" },
            el(
              "button",
              {
                type: "button",
                className: "sh-btn sh-btn-primary sh-btn-block",
                onClick: () => {
                  Audio.play("tap");
                  Storage.pulseHaptic("tap");
                  this.startSolo();
                }
              },
              el("b", {}, this.t("play_again"))
            ),
            el(
              "button",
              {
                type: "button",
                className: "sh-btn sh-btn-block",
                onClick: () => {
                  Audio.play("tap");
                  this.showHome();
                }
              },
              el("b", {}, this.t("home"))
            )
          )
        );
        playEl.appendChild(over);
        over.querySelector("button")?.focus({ preventScroll: true });
      };

      const finishDuel = (outcome, mine, theirs) => {
        if (runEnded) return;
        runEnded = true;
        clearTimeout(duelLoseTimer);
        if (duelMenuOpen) {
          this.closeModal(false);
          duelMenuOpen = false;
        }
        cancelAnimationFrame(raf);
        input.enabled = false;
        input.reset();

        if (outcome === "win") {
          this.stats = { ...this.stats, wins: this.stats.wins + 1 };
          Storage.saveStats(this.stats);
          Audio.play("best");
        }

        const headline =
          outcome === "win"
            ? this.t("you_win")
            : outcome === "lose"
            ? this.t("name_wins", { name: rivalName })
            : this.t("draw");

        const over = el(
          "div",
          {
            className: "sh-over",
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": "sh-duel-title"
          },
          el(
            "div",
            { className: "sh-over-card" },
            el("h2", { className: "sh-card-title", id: "sh-duel-title" }, headline),
            el("p", { className: "sh-over-big" }, this.t("meters", { n: this.t.num(mine) })),
            el(
              "p",
              { className: "sh-over-sub" },
              el("span", { className: "sh-rival-name" }, rivalName),
              " ",
              el("span", { className: "sh-num" }, this.t("meters", { n: this.t.num(theirs) }))
            )
          ),
          el(
            "div",
            { className: "sh-over-actions" },
            el(
              "button",
              {
                type: "button",
                className: "sh-btn sh-btn-primary sh-btn-block",
                onClick: () => {
                  Audio.play("tap");
                  Storage.pulseHaptic("tap");
                  this.startDuel(duel.difficulty);
                }
              },
              el("b", {}, this.t("rematch"))
            ),
            el(
              "button",
              {
                type: "button",
                className: "sh-btn sh-btn-block",
                onClick: () => {
                  Audio.play("tap");
                  this.showHome();
                }
              },
              el("b", {}, this.t("home"))
            )
          )
        );
        playEl.appendChild(over);
        over.querySelector("button")?.focus({ preventScroll: true });
      };

      const setPaused = (next) => {
        if (paused === next || runEnded) return;
        paused = next;
        if (paused) {
          input.reset();
          Audio.play("open");
          let closeFn = null;
          closeFn = this.openSheet(
            this.t("paused"),
            (card) => {
              card.appendChild(
                el(
                  "div",
                  { className: "sh-card-actions" },
                  el(
                    "button",
                    {
                      type: "button",
                      className: "sh-btn sh-btn-primary sh-btn-block",
                      onClick: () => {
                        paused = false;
                        Audio.play("close");
                        closeFn();
                        lastTs = performance.now();
                        acc = 0;
                      }
                    },
                    el("b", {}, this.t("resume"))
                  ),
                  el(
                    "button",
                    {
                      type: "button",
                      className: "sh-btn sh-btn-block",
                      onClick: () => {
                        paused = false;
                        closeFn();
                        this.startSolo();
                      }
                    },
                    el("b", {}, this.t("restart"))
                  ),
                  el(
                    "button",
                    {
                      type: "button",
                      className: "sh-btn sh-btn-block",
                      onClick: () => {
                        paused = false;
                        closeFn();
                        Audio.play("tap");
                        this.showHome();
                      }
                    },
                    el("b", {}, this.t("home"))
                  )
                )
              );
              card.appendChild(el("div", { className: "sh-card-toggles" }, this.makeToggleButtons()));
            },
            () => {
              if (paused) {
                Audio.play("close");
                paused = false;
                lastTs = performance.now();
                acc = 0;
              }
            }
          );
        } else {
          this.closeModal(true);
          lastTs = performance.now();
          acc = 0;
        }
      };

      const openPauseOrDuelMenu = () => {
        if (runEnded) return;
        if (!isDuel) {
          setPaused(!paused);
          return;
        }
        if (duelMenuOpen) {
          this.closeModal(true);
          duelMenuOpen = false;
          return;
        }
        duelMenuOpen = true;
        Audio.play("open");
        let closeFn = null;
        closeFn = this.openSheet(
          this.t("duel"),
          (card) => {
            card.appendChild(el("p", { className: "sh-card-text" }, this.t("duel_runs_on")));
            card.appendChild(
              el(
                "div",
                { className: "sh-card-actions" },
                el(
                  "button",
                  {
                    type: "button",
                    className: "sh-btn sh-btn-primary sh-btn-block",
                    onClick: () => {
                      Audio.play("close");
                      duelMenuOpen = false;
                      closeFn();
                    }
                  },
                  el("b", {}, this.t("back"))
                ),
                el(
                  "button",
                  {
                    type: "button",
                    className: "sh-btn sh-btn-block",
                    onClick: () => {
                      duelMenuOpen = false;
                      closeFn();
                      Audio.play("tap");
                      this.showHome();
                    }
                  },
                  el("b", {}, this.t("leave_match"))
                )
              )
            );
            card.appendChild(el("div", { className: "sh-card-toggles" }, this.makeToggleButtons()));
          },
          () => {
            duelMenuOpen = false;
          }
        );
      };

      const ro = new ResizeObserver(() => {
        renderer.resize();
        world.viewH = Math.max(200, renderer.viewH);
        World.ensureGenerated(world);
        if (paused) renderer.draw(world, performance.now(), 0);
      });
      ro.observe(canvas);

      const onVisibility = () => {
        if (document.hidden && world.player.alive && !isDuel && !paused && !runEnded) {
          input.reset();
          setPaused(true);
        }
      };
      document.addEventListener("visibilitychange", onVisibility);

      const onKeyDown = (e) => {
        if ((e.code === "Escape" || e.code === "KeyP") && !isDuel && world.player.alive && !runEnded) {
          e.preventDefault();
          input.reset();
          setPaused(!paused);
        }
      };
      window.addEventListener("keydown", onKeyDown);

      const tick = (ts) => {
        if (runEnded) return;
        raf = requestAnimationFrame(tick);
        const dt = Math.min(0.1, (ts - lastTs) / 1000);
        lastTs = ts;
        if (paused) return;

        if (isDuel && ts < startAt) {
          const left = Math.ceil((startAt - ts) / 1000);
          if (countdownEl && countdownEl.textContent !== this.t.num(left)) {
            countdownEl.textContent = this.t.num(left);
            countdownEl.hidden = false;
            Audio.play("tap");
          }
          rival.hold();
          renderer.draw(world, ts, dt, rival.pose);
          updateDuelTags(rival.pose);
          return;
        }

        if (isDuel && countdownEl && !countdownEl.hidden) {
          countdownEl.hidden = true;
          Audio.play("step");
        }

        acc += dt;
        let steps = 0;
        const ctrl = input.read();
        while (acc >= World.FIXED_DT && steps < 24) {
          if (world.player.alive) {
            World.stepWorld(world, ctrl, World.FIXED_DT);
          }
          if (isDuel) {
            rival.step(World.FIXED_DT);
          }
          acc -= World.FIXED_DT;
          steps++;
        }
        if (steps === 24) acc = 0;

        if (isDuel && !world.player.alive) {
          world.time += dt;
          World.updateMovingPlatforms(world);
          World.ensureGenerated(world);
          World.pruneBelow(world);
          world.cameraY = Math.max(world.cameraY, rival.pose.y - 0.45 * world.viewH);
          if (watchingEl) watchingEl.hidden = false;
        }

        const events = World.drainEvents(world);
        for (const ev of events) {
          if (ev.type === "bounce") {
            if (ev.kind === "spring") Audio.play("spring");
            else if (ev.kind === "crumble") Audio.play("crumble");
            else if (ev.kind === "vanish") Audio.play("vanish");
            else Audio.play("bounce", bounceSeq++);
          } else if (ev.type === "light") {
            Audio.play("light", world.lightsTaken - 1);
          } else if (ev.type === "fall") {
            Audio.play("fall");
            Storage.pulseHaptic("fall");
          }
        }
        renderer.addEffects(events);

        const rivalPose = rival ? rival.pose : null;
        renderer.draw(world, ts, dt, rivalPose);

        const curHeight = World.worldHeightMeters(world);
        if (curHeight !== lastHeight) {
          lastHeight = curHeight;
          heightSpan.textContent = this.t("meters", { n: this.t.num(curHeight) });
        }
        if (world.lightsTaken !== lastLights) {
          lastLights = world.lightsTaken;
          lightsSpan.textContent = this.t.num(world.lightsTaken);
        }
        const curZone = World.zoneIndexForMeters(curHeight);
        if (curZone > lastZoneIdx) {
          lastZoneIdx = curZone;
          showZoneBanner(World.ZONES[curZone].id);
        }

        if (isDuel) {
          if (rivalHeightSpan) {
            rivalHeightSpan.textContent = this.t("meters", { n: this.t.num(rival.best) });
          }
          updateDuelTags(rivalPose);

          const youFell = !world.player.alive;
          const rivalFell = rival.fell;
          if (youFell && rivalFell) {
            const mine = curHeight;
            const theirs = rival.best;
            const outcome = mine > theirs ? "win" : mine < theirs ? "lose" : "draw";
            finishDuel(outcome, mine, theirs);
            return;
          }
          if (youFell && !rivalFell && rival.best > curHeight && !duelLoseTimer) {
            duelLoseTimer = setTimeout(() => {
              finishDuel("lose", curHeight, rival.best);
            }, 2500);
          }
        } else if (!world.player.alive) {
          if (fellAt === null) fellAt = ts;
          if (ts - fellAt > 900) {
            cancelAnimationFrame(raf);
            input.enabled = false;
            input.reset();
            if (!usedContinue && this.stats.best > 0 && curHeight > this.stats.best) {
              showContinueOffer();
            } else {
              finishSoloRun(ts);
            }
          }
        }
      };

      lastTs = performance.now();
      raf = requestAnimationFrame(tick);

      this.session = {
        destroy: () => {
          cancelAnimationFrame(raf);
          clearTimeout(duelLoseTimer);
          ro.disconnect();
          input.destroy();
          document.removeEventListener("visibilitychange", onVisibility);
          window.removeEventListener("keydown", onKeyDown);
        }
      };
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    const mount = document.getElementById("sky-hop-root");
    if (mount) new SkyHopApp(mount);
  });
})();
