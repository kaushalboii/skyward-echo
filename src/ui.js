(() => {
  const I18n = window.SkyHopI18n;
  const ICONS = window.SkywardIcons;
  const Storage = window.SkyHopStorage;
  const Audio = window.SkyHopAudio;
  const World = window.SkyHopWorld;
  const Renderer = window.SkyHopRenderer;
  const Input = window.SkyHopInput;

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

  function formatDuration(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
  }

  class SkywardEchoApp {
    constructor(mountNode) {
      this.mountNode = mountNode;
      this.stats = Storage.loadStats();
      this.settings = Storage.loadSettings();
      this.showHaptic = Storage.hasHapticSupport();
      this.t = I18n.createTranslator(I18n.detectLocale(this.settings.locale));

      Audio.setSoundEnabled(this.settings.sound);
      Storage.setHapticEnabled(this.settings.haptic);

      this.root = el("div", { className: "se-root" });
      this.applyLocaleAttributes();
      this.root.addEventListener("pointerdown", () => Audio.unlock(), { capture: true });
      this.root.addEventListener("keydown", () => Audio.unlock(), { capture: true });
      this.mountNode.replaceChildren(this.root);

      this.activeModal = null;
      this.homeSky = null;
      this.session = null;
      this.showHome();
    }

    applyLocaleAttributes() {
      this.root.className = `se-root${this.t.rtl ? " is-rtl" : ""}${this.t.cyr ? " is-cyr" : ""}`;
      this.root.dir = this.t.rtl ? "rtl" : "ltr";
      this.root.lang = this.t.locale;
    }

    cycleLanguage() {
      const next = I18n.nextLocale(this.t.locale);
      this.settings = { ...this.settings, locale: next };
      Storage.saveSettings(this.settings);
      this.t = I18n.createTranslator(next);
      this.applyLocaleAttributes();
      Audio.play("toggle");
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

    makeToggleButtons(includeLang = false) {
      const btns = [];
      if (includeLang) {
        btns.push(
          el("button", {
            type: "button",
            className: "se-icon se-lang-btn",
            "aria-label": this.t("language"),
            onClick: () => this.cycleLanguage()
          }, el("span", { html: ICONS.globe }), el("span", {}, this.t.shortCode))
        );
      }
      btns.push(
        el("button", {
          type: "button",
          className: "se-icon",
          "data-toggle": "sound",
          "aria-label": this.t("sound"),
          "aria-pressed": String(this.settings.sound),
          html: ICONS.sound,
          onClick: () => this.toggleSound()
        })
      );
      if (this.showHaptic) {
        btns.push(
          el("button", {
            type: "button",
            className: "se-icon",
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
      const card = el(
        "div",
        {
          className: "se-card",
          role: "dialog",
          "aria-modal": "true",
          "aria-label": title
        },
        el("div", { className: "se-card-header" }, el("h2", { className: "se-card-title" }, title))
      );

      buildBody(card);

      const backdrop = el(
        "div",
        {
          className: "se-backdrop",
          onPointerdown: (e) => {
            if (e.target === backdrop) close();
          }
        },
        card
      );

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
        [ICONS.crown, this.t("stat_best"), this.t("meters", { n: this.t.num(this.stats.best) })],
        [ICONS.altitude, this.t("stat_runs"), this.t.num(this.stats.runs)],
        [ICONS.starlight, this.t("stat_lights"), this.t.num(this.stats.lights)],
        [ICONS.echo, this.t("stat_echo"), `\u00d7${this.t.num(this.stats.peakEcho || 0)}`]
      ];
      closeFn = this.openSheet(
        this.t("stats_title"),
        (card) => {
          card.appendChild(
            el(
              "dl",
              { className: "se-stats-grid" },
              rows.map(([icon, label, val]) =>
                el(
                  "div",
                  { className: "se-stat-box" },
                  el("span", { html: icon }),
                  el("dd", {}, val),
                  el("dt", {}, label)
                )
              )
            )
          );
          card.appendChild(
            el(
              "button",
              {
                type: "button",
                className: "se-btn se-btn-primary se-btn-block",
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
      const legend = [
        ["solid", this.t("legend_solid")],
        ["spring", this.t("legend_spring")],
        ["moving", this.t("legend_moving")],
        ["crumble", this.t("legend_crumble")],
        ["vanish", this.t("legend_cloud")],
        ["light", this.t("legend_light")]
      ];
      closeFn = this.openSheet(
        this.t("how_to_play"),
        (card) => {
          card.appendChild(el("p", { className: "se-card-text" }, this.t("help_goal")));
          card.appendChild(el("p", { className: "se-card-text" }, this.t("help_keys"), el("br"), this.t("help_touch")));
          card.appendChild(el("div", { className: "se-legend-title" }, this.t("legend_title")));
          card.appendChild(
            el(
              "div",
              { className: "se-legend-grid" },
              legend.map(([kind, label]) =>
                el(
                  "div",
                  { className: "se-legend-item" },
                  el("img", {
                    className: "se-legend-img",
                    src: Renderer.renderLegendImage(kind),
                    alt: label,
                    width: 66,
                    height: 36
                  }),
                  el("span", {}, label)
                )
              )
            )
          );
          card.appendChild(
            el(
              "div",
              { className: "se-card-actions" },
              el(
                "button",
                {
                  type: "button",
                  className: "se-btn se-btn-primary se-btn-block",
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
          card.appendChild(el("p", { className: "se-card-text" }, this.t("duel_setup_body")));
          card.appendChild(
            el(
              "div",
              { className: "se-card-actions" },
              el(
                "button",
                {
                  type: "button",
                  className: "se-btn se-btn-block",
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
                  className: "se-btn se-btn-primary se-btn-block",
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
                  className: "se-btn se-btn-block",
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
                  className: "se-link",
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

      const canvas = el("canvas", { className: "se-sky", "aria-hidden": "true" });
      const stage = el("div", { className: "se-stage" });

      const quickTelemetry = [
        [ICONS.crown, this.t("meters", { n: this.t.num(this.stats.best) }), this.t("stat_best")],
        [ICONS.altitude, this.t.num(this.stats.runs), this.t("stat_runs")],
        [ICONS.starlight, this.t.num(this.stats.lights), this.t("stat_lights")],
        [ICONS.duel, this.t.num(this.stats.wins), this.t("stat_wins")]
      ];

      const home = el(
        "div",
        { className: "se-home" },
        canvas,
        el(
          "main",
          { className: "se-home-grid" },
          el(
            "header",
            { className: "se-topbar" },
            el(
              "div",
              { className: "se-topbar-group" },
              el(
                "button",
                {
                  type: "button",
                  className: "se-pill-btn",
                  onClick: () => this.showStatsModal()
                },
                el("span", { html: ICONS.stats }),
                el("span", {}, this.t("stats"))
              ),
              el(
                "button",
                {
                  type: "button",
                  className: "se-pill-btn",
                  onClick: () => this.showHelpModal()
                },
                el("span", { html: ICONS.guide }),
                el("span", {}, this.t("how_to_play"))
              )
            ),
            el("div", { className: "se-topbar-group" }, this.makeToggleButtons(true))
          ),
          el(
            "div",
            { className: "se-brand" },
            el(
              "div",
              { className: "se-crest" },
              el("img", {
                src: "assets/skyward-echo-crest.png",
                alt: "Skyward Echo Crest",
                className: "se-crest-img",
                width: 60,
                height: 60
              })
            ),
            el("h1", { className: "se-title", dir: "ltr" }, I18n.GAME_TITLE),
            el("p", { className: "se-subtitle-row" }, this.t("subtitle"))
          ),
          stage,
          el(
            "nav",
            { className: "se-dock", "aria-label": this.t("menu") },
            el(
              "div",
              { className: "se-telemetry-strip" },
              quickTelemetry.map(([icon, val, lbl]) =>
                el(
                  "div",
                  { className: "se-tel-chip" },
                  el("span", { html: icon }),
                  el("span", { className: "se-tel-val" }, val),
                  el("span", { className: "se-tel-lbl" }, lbl)
                )
              )
            ),
            el(
              "div",
              { className: "se-actions-stack" },
              el(
                "button",
                {
                  type: "button",
                  className: "se-btn se-btn-primary se-btn-play",
                  onClick: () => this.startSolo()
                },
                el("span", { html: ICONS.play }),
                el("b", {}, this.t("play"))
              ),
              el(
                "button",
                {
                  type: "button",
                  className: "se-btn",
                  onClick: () => this.showDuelSetupModal()
                },
                el("span", { html: ICONS.duel }),
                el("b", {}, this.t("duel"))
              )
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

      const canvas = el("canvas", { className: "se-game", "aria-hidden": "true" });
      const stagePlay = el("div", { className: "se-stage-play" }, canvas);
      const heightSpan = el("span", {}, this.t("meters", { n: this.t.num(0) }));
      const lightsSpan = el("span", {}, this.t.num(0));
      const echoSpan = el("span", {}, "");
      const echoPill = el("div", { className: "se-echo-pill", hidden: true }, el("span", { html: ICONS.echo }), echoSpan);
      const recordCrown = el("span", { className: "se-record-crown", hidden: true, html: ICONS.crown });

      const zoneLabelSpan = el("span", { className: "se-zone-label" }, this.t(`zone_${World.ZONES[0].id}`));
      const zoneBarFill = el("div", { className: "se-zone-bar-fill" });

      const renderer = new Renderer.GameRenderer(canvas);
      const seed = (Math.random() * 0xffffffff) >>> 0;
      const isDuel = Boolean(duel);
      const rival = isDuel ? new World.RivalClimber(seed, renderer.viewH, duel.difficulty, 26) : null;
      const rivalName = rival ? rival.name : this.t("rival");

      const hudLeft = el(
        "div",
        { className: "se-hud-left" },
        el("button", {
          type: "button",
          className: "se-icon se-icon-sm",
          "aria-label": this.t(isDuel ? "menu" : "pause"),
          html: ICONS.pause,
          onClick: () => openPauseOrDuelMenu()
        }),
        el(
          "div",
          { className: "se-zone-pill" },
          el("span", { html: ICONS.zone }),
          zoneLabelSpan,
          el("div", { className: "se-zone-bar" }, zoneBarFill)
        )
      );

      const hudCenter = el(
        "div",
        { className: "se-hud-center" },
        el(
          "div",
          { className: "se-height-wrap", "aria-live": "off" },
          recordCrown,
          el("div", { className: "se-height" }, heightSpan)
        )
      );

      const hudRight = el(
        "div",
        { className: "se-hud-right" },
        el(
          "div",
          { className: "se-lights-row" },
          echoPill,
          el(
            "div",
            { className: "se-lights", "aria-label": this.t("lights") },
            el("span", { html: ICONS.starlight }),
            lightsSpan
          )
        )
      );

      let rivalHeightSpan = null;
      let rivalDeltaSpan = null;
      let tagYou = null;
      let tagRival = null;
      let rivalArrow = null;
      let countdownEl = null;
      let watchingEl = null;

      if (isDuel) {
        rivalHeightSpan = el("span", {}, this.t("meters", { n: this.t.num(0) }));
        rivalDeltaSpan = el("span", { className: "se-delta" }, "");
        hudRight.appendChild(
          el(
            "div",
            { className: "se-rival-pill" },
            el("span", { className: "se-rival-name" }, rivalName),
            rivalHeightSpan,
            rivalDeltaSpan
          )
        );
      }

      const hud = el("div", { className: "se-hud-play" }, hudLeft, hudCenter, hudRight);

      const isCoarse = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
      const touchHints = el(
        "div",
        { className: "se-touch-hints", hidden: !isCoarse || isDuel },
        el("div", { className: "se-touch-badge", html: ICONS.chevronLeft }),
        el("div", { className: "se-touch-badge", html: ICONS.chevronRight })
      );

      const playEl = el("div", { className: "se-play" }, stagePlay, hud, touchHints);

      if (isDuel) {
        tagYou = el("span", { className: "se-tag se-tag-you" }, this.t("you"));
        tagRival = el("span", { className: "se-tag se-tag-rival", hidden: true }, rivalName);
        rivalArrow = el("div", { className: "se-rival-arrow", hidden: true });
        countdownEl = el("div", { className: "se-count", "aria-live": "assertive", hidden: true });
        watchingEl = el("p", { className: "se-watching", hidden: true }, this.t("watching"));
        playEl.appendChild(el("div", { className: "se-tags", "aria-hidden": "true" }, tagYou, tagRival, rivalArrow));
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
      let lastEcho = -1;
      let lastZoneIdx = World.zoneIndexForMeters(World.worldHeightMeters(world));
      let bounceSeq = 0;
      let fellAt = null;
      let usedContinue = false;
      let runEnded = false;
      let duelLoseTimer = null;
      let activeZoneBanner = null;
      let beatRecordNotified = false;
      const runStartTs = performance.now();

      const buildRunResult = (ts) => ({
        height: World.worldHeightMeters(world),
        lights: world.lightsTaken,
        peakEcho: world.peakEcho,
        zoneId: World.ZONES[World.zoneIndexForMeters(World.worldHeightMeters(world))].id,
        seconds: Math.round((ts - runStartTs) / 1000)
      });

      const showZoneBanner = (zoneId) => {
        if (activeZoneBanner) activeZoneBanner.remove();
        const banner = el(
          "div",
          {
            className: "se-zone",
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
          { className: "se-card se-offer" },
          el("div", {
            html: `<svg class="se-offer-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="44" class="se-offer-run" style="animation-duration:7s"/></svg>`
          }),
          el("h2", { className: "se-card-title", id: "se-offer-title" }, this.t("record_title")),
          el("p", { className: "se-card-text" }, this.t("record_body")),
          el(
            "div",
            { className: "se-card-actions" },
            el(
              "button",
              {
                type: "button",
                className: "se-btn se-btn-primary se-btn-block",
                onClick: () => finish(true)
              },
              el("b", {}, this.t("continue"))
            ),
            el(
              "button",
              {
                type: "button",
                className: "se-btn se-btn-block",
                onClick: () => finish(false)
              },
              el("b", {}, this.t("end_run"))
            )
          )
        );

        const backdrop = el(
          "div",
          {
            className: "se-backdrop",
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": "se-offer-title"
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

        const summaryCells = [
          [this.t("stat_best"), this.t("meters", { n: this.t.num(updated.best) })],
          [this.t("stat_lights"), this.t.num(result.lights)],
          [this.t("peak_echo"), `\u00d7${this.t.num(result.peakEcho)}`],
          [this.t("duration"), formatDuration(result.seconds)]
        ];

        const over = el(
          "div",
          {
            className: "se-over",
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": "se-over-title"
          },
          el(
            "div",
            { className: "se-over-card" },
            el("h2", { className: "se-card-title", id: "se-over-title" }, this.t("you_fell")),
            el("p", { className: "se-over-big" }, this.t("meters", { n: this.t.num(result.height) })),
            isNewBest
              ? el("p", { className: "se-over-badge" }, el("span", { html: ICONS.crown }), el("span", {}, this.t("new_best")))
              : null,
            el("p", { className: "se-over-sub" }, this.t(`zone_${result.zoneId}`)),
            el(
              "div",
              { className: "se-summary-grid" },
              summaryCells.map(([lbl, val]) =>
                el(
                  "div",
                  { className: "se-summary-cell" },
                  el("span", { className: "se-summary-val" }, val),
                  el("span", { className: "se-summary-lbl" }, lbl)
                )
              )
            )
          ),
          el(
            "div",
            { className: "se-over-actions" },
            el(
              "button",
              {
                type: "button",
                className: "se-btn se-btn-primary se-btn-block",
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
                className: "se-btn se-btn-block",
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
            className: "se-over",
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": "se-duel-title"
          },
          el(
            "div",
            { className: "se-over-card" },
            el("h2", { className: "se-card-title", id: "se-duel-title" }, headline),
            el("p", { className: "se-over-big" }, this.t("meters", { n: this.t.num(mine) })),
            outcome === "win"
              ? el("p", { className: "se-over-badge" }, el("span", { html: ICONS.crown }), el("span", {}, this.t("you_win")))
              : null,
            el(
              "p",
              { className: "se-over-sub" },
              el("span", { className: "se-rival-name" }, rivalName),
              " \u00b7 ",
              el("span", {}, this.t("meters", { n: this.t.num(theirs) }))
            )
          ),
          el(
            "div",
            { className: "se-over-actions" },
            el(
              "button",
              {
                type: "button",
                className: "se-btn se-btn-primary se-btn-block",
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
                className: "se-btn se-btn-block",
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
                  { className: "se-card-actions" },
                  el(
                    "button",
                    {
                      type: "button",
                      className: "se-btn se-btn-primary se-btn-block",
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
                      className: "se-btn se-btn-block",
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
                      className: "se-btn se-btn-block",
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
              card.appendChild(el("div", { className: "se-card-toggles" }, this.makeToggleButtons(false)));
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
            card.appendChild(el("p", { className: "se-card-text" }, this.t("duel_runs_on")));
            card.appendChild(
              el(
                "div",
                { className: "se-card-actions" },
                el(
                  "button",
                  {
                    type: "button",
                    className: "se-btn se-btn-primary se-btn-block",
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
                    className: "se-btn se-btn-block",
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
            card.appendChild(el("div", { className: "se-card-toggles" }, this.makeToggleButtons(false)));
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
          zoneBarFill.style.width = `${Math.round(World.zoneProgressForMeters(curHeight) * 100)}%`;
          if (!isDuel && this.stats.best > 0 && curHeight > this.stats.best && !beatRecordNotified) {
            beatRecordNotified = true;
            recordCrown.hidden = false;
            Audio.play("best");
          }
        }
        if (world.lightsTaken !== lastLights) {
          lastLights = world.lightsTaken;
          lightsSpan.textContent = this.t.num(world.lightsTaken);
        }
        if (world.echoStreak !== lastEcho) {
          lastEcho = world.echoStreak;
          if (world.echoStreak >= 2) {
            echoPill.hidden = false;
            echoSpan.textContent = this.t("echo_streak", { n: this.t.num(world.echoStreak) });
          } else {
            echoPill.hidden = true;
          }
        }

        const curZone = World.zoneIndexForMeters(curHeight);
        if (curZone > lastZoneIdx) {
          lastZoneIdx = curZone;
          zoneLabelSpan.textContent = this.t(`zone_${World.ZONES[curZone].id}`);
          showZoneBanner(World.ZONES[curZone].id);
        }

        if (isDuel) {
          const rivalMeters = rival.best;
          if (rivalHeightSpan) {
            rivalHeightSpan.textContent = this.t("meters", { n: this.t.num(rivalMeters) });
          }
          if (rivalDeltaSpan) {
            const diff = curHeight - rivalMeters;
            rivalDeltaSpan.className = `se-delta ${diff >= 0 ? "is-ahead" : "is-behind"}`;
            rivalDeltaSpan.textContent =
              diff >= 0
                ? this.t("ahead", { n: this.t.num(diff) })
                : this.t("behind", { n: this.t.num(Math.abs(diff)) });
          }
          updateDuelTags(rivalPose);

          const youFell = !world.player.alive;
          const rivalFell = rival.fell;
          if (youFell && rivalFell) {
            const mine = curHeight;
            const theirs = rivalMeters;
            const outcome = mine > theirs ? "win" : mine < theirs ? "lose" : "draw";
            finishDuel(outcome, mine, theirs);
            return;
          }
          if (youFell && !rivalFell && rivalMeters > curHeight && !duelLoseTimer) {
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
    const mount = document.getElementById("skyward-echo-root");
    if (mount) new SkywardEchoApp(mount);
  });
})();
