/* Connects the film to the timeline that OpenMotion plays and exports. */
(function () {
  "use strict";
  const film = window.Stage.prepare(window.FILM, window.VOICE), canvas = document.getElementById("picture"), playhead = { get t() { return this.now || 0; }, set t(v) { this.now = v; window.Stage.draw(canvas, film, v); } };
  const tl = window.gsap.timeline({ paused: true }); tl.fromTo(playhead, { t: 0 }, { t: film.length, duration: film.length, ease: "none" }, 0);
  window.__timelines = window.__timelines || {}; window.__timelines.main = tl; window.Stage.draw(canvas, film, 0);
  // The caption font can arrive after the first drawing
  Promise.all([700, 800, 900].map((w) => document.fonts.load(`${w} 40px "Studio Sans"`))).then(() => { playhead.t = playhead.t; window.filmReady = true; });
})();
