(function () {
  const DATA = window.ENGLISH_DATA;
  const FAV_KEY = "suikoushuo-favs-v1";
  const RATE_KEY = "suikoushuo-slow-v1";
  const TIP_KEY = "suikoushuo-tip-v1";
  const AGE_KEY = "suikoushuo-age-v1";

  const STAR_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3.6l2.5 5.1 5.6.8-4 3.9.9 5.6L12 16.8 6.9 19l.9-5.6-4-3.9 5.6-.8L12 3.6z"/></svg>';
  const STAR_ON_SVG =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.6l2.5 5.1 5.6.8-4 3.9.9 5.6L12 16.8 6.9 19l.9-5.6-4-3.9 5.6-.8L12 3.6z"/></svg>';
  const SPEAK_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 10v4h3l4 3V7L7 10H4z"/><path d="M16 9.5a4 4 0 010 5"/><path d="M18.2 7.2a7 7 0 010 9.6"/></svg>';

  const speechOk = typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance !== "undefined";

  const els = {
    backBtn: document.getElementById("backBtn"),
    pageTitle: document.getElementById("pageTitle"),
    pageSub: document.getElementById("pageSub"),
    rateBtn: document.getElementById("rateBtn"),
    searchWrap: document.getElementById("searchWrap"),
    searchInput: document.getElementById("searchInput"),
    ageSeg: document.getElementById("ageSeg"),
    tipBar: document.getElementById("tipBar"),
    tipClose: document.getElementById("tipClose"),
    main: document.getElementById("main"),
    tabScenes: document.getElementById("tabScenes"),
    tabFavs: document.getElementById("tabFavs")
  };

  const state = {
    tab: "scenes",
    sceneId: null,
    query: "",
    age: localStorage.getItem(AGE_KEY) || "all",
    slow: localStorage.getItem(RATE_KEY) === "1",
    favs: loadFavs()
  };

  function loadFavs() {
    try {
      const raw = JSON.parse(localStorage.getItem(FAV_KEY) || "[]");
      return Array.isArray(raw) ? raw.filter((id) => typeof id === "string") : [];
    } catch (err) {
      return [];
    }
  }

  function saveFavs() {
    localStorage.setItem(FAV_KEY, JSON.stringify(state.favs));
  }

  function sceneById(id) {
    return DATA.scenes.find((s) => s.id === id);
  }

  function phraseById(id) {
    return DATA.phrases.find((p) => p.id === id);
  }

  function ageOk(phrase) {
    return state.age === "all" || phrase.age === state.age;
  }

  function haystack(phrase) {
    const scene = sceneById(phrase.scene);
    return [
      phrase.mini,
      phrase.full,
      phrase.zh,
      phrase.hint,
      phrase.age,
      (phrase.keys || []).join(" "),
      scene ? scene.name : "",
      scene ? scene.en : ""
    ]
      .join(" ")
      .toLowerCase();
  }

  function sceneHaystack(scene) {
    return [scene.name, scene.en, (scene.keys || []).join(" ")].join(" ").toLowerCase();
  }

  function matchesQuery(phrase, q) {
    if (!q) return true;
    if (haystack(phrase).indexOf(q) !== -1) return true;
    const scene = sceneById(phrase.scene);
    return !!(scene && sceneHaystack(scene).indexOf(q) !== -1);
  }

  function filteredPhrases(opts) {
    const q = (opts.query || "").trim().toLowerCase();
    return DATA.phrases.filter((p) => {
      if (opts.sceneId && p.scene !== opts.sceneId) return false;
      if (opts.favOnly && state.favs.indexOf(p.id) === -1) return false;
      if (!ageOk(p)) return false;
      return matchesQuery(p, q);
    });
  }

  function pickVoice() {
    const voices = window.speechSynthesis.getVoices() || [];
    return (
      voices.find((v) => /^en-US/i.test(v.lang) && /samantha|google us|aaron|nicky|siri/i.test(v.name)) ||
      voices.find((v) => /^en-US/i.test(v.lang)) ||
      voices.find((v) => /^en(-|_)/i.test(v.lang)) ||
      null
    );
  }

  function speak(text) {
    if (!speechOk || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = state.slow ? 0.7 : 0.95;
    const voice = pickVoice();
    if (voice) u.voice = voice;
    window.speechSynthesis.speak(u);
  }

  function toggleFav(id) {
    const i = state.favs.indexOf(id);
    if (i === -1) state.favs.push(id);
    else state.favs.splice(i, 1);
    saveFavs();
    render();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function phraseCard(phrase, showScene) {
    const fav = state.favs.indexOf(phrase.id) !== -1;
    const scene = sceneById(phrase.scene);
    const speakBtn = speechOk
      ? '<button type="button" class="icon-btn speak-btn" data-speak="' +
        escapeHtml(phrase.full) +
        '" aria-label="朗读">' +
        SPEAK_SVG +
        "</button>"
      : "";
    return (
      '<article class="phrase-card" data-id="' +
      escapeHtml(phrase.id) +
      '">' +
      '<div class="phrase-top">' +
      '<p class="mini">' +
      escapeHtml(phrase.mini) +
      "</p>" +
      '<button type="button" class="icon-btn star-btn' +
      (fav ? " star-on" : "") +
      '" data-fav="' +
      escapeHtml(phrase.id) +
      '" aria-label="' +
      (fav ? "取消常用" : "加入常用") +
      '">' +
      (fav ? STAR_ON_SVG : STAR_SVG) +
      "</button>" +
      speakBtn +
      "</div>" +
      '<p class="full">' +
      escapeHtml(phrase.full) +
      "</p>" +
      '<p class="zh">' +
      escapeHtml(phrase.zh) +
      "</p>" +
      '<p class="hint">' +
      escapeHtml(phrase.hint) +
      "</p>" +
      (showScene && scene
        ? '<div class="meta"><span>' + escapeHtml(scene.name) + "</span><span>" + escapeHtml(ageLabel(phrase.age)) + "</span></div>"
        : '<div class="meta"><span>' + escapeHtml(ageLabel(phrase.age)) + "</span></div>") +
      "</article>"
    );
  }

  function ageLabel(age) {
    if (age === "0-1") return "0–1岁";
    if (age === "1-2") return "1–2岁";
    if (age === "2-3") return "2–3岁";
    return age;
  }

  function renderScenesHome() {
    const q = state.query.trim();
    if (q) {
      const list = filteredPhrases({ query: q });
      if (!list.length) {
        els.main.innerHTML = '<p class="empty">没有找到相关短句，换个词试试。</p>';
        return;
      }
      els.main.innerHTML =
        '<div class="phrase-list">' + list.map((p) => phraseCard(p, true)).join("") + "</div>";
      return;
    }
    const cards = DATA.scenes
      .map((scene) => {
        const count = DATA.phrases.filter((p) => p.scene === scene.id && ageOk(p)).length;
        return (
          '<button type="button" class="scene-card" data-scene="' +
          escapeHtml(scene.id) +
          '">' +
          '<span class="emoji" aria-hidden="true">' +
          scene.emoji +
          "</span>" +
          '<span class="name">' +
          escapeHtml(scene.name) +
          "</span>" +
          '<span class="count">' +
          count +
          " 句</span>" +
          "</button>"
        );
      })
      .join("");
    els.main.innerHTML = '<div class="scene-grid">' + cards + "</div>";
  }

  function renderSceneDetail() {
    const scene = sceneById(state.sceneId);
    const list = filteredPhrases({ sceneId: state.sceneId, query: state.query });
    if (!list.length) {
      els.main.innerHTML = '<p class="empty">这个年龄段暂时没有匹配的短句。</p>';
      return;
    }
    els.main.innerHTML =
      '<div class="phrase-list">' + list.map((p) => phraseCard(p, false)).join("") + "</div>";
    if (scene) {
      els.pageTitle.textContent = scene.name;
      els.pageSub.textContent = scene.en;
    }
  }

  function renderFavs() {
    const list = filteredPhrases({ favOnly: true, query: state.query });
    if (!state.favs.length) {
      els.main.innerHTML = '<p class="empty">还没有常用短句。点星星就能收藏，方便随时翻出来。</p>';
      return;
    }
    if (!list.length) {
      els.main.innerHTML = '<p class="empty">当前筛选下没有常用短句。</p>';
      return;
    }
    els.main.innerHTML =
      '<div class="phrase-list">' + list.map((p) => phraseCard(p, true)).join("") + "</div>";
  }

  function renderChrome() {
    const inScene = state.tab === "scenes" && !!state.sceneId;
    els.backBtn.hidden = !inScene;
    els.searchWrap.hidden = false;
    if (!inScene) {
      els.pageTitle.textContent = state.tab === "favs" ? "常用短句" : "宝宝英语随口说";
      els.pageSub.textContent = state.tab === "favs" ? "你收藏的句子" : "日常片刻，随口说一句";
    }
    els.rateBtn.setAttribute("aria-pressed", state.slow ? "true" : "false");
    els.rateBtn.textContent = state.slow ? "慢速中" : "慢速";
    Array.prototype.forEach.call(els.ageSeg.querySelectorAll("button"), (btn) => {
      btn.setAttribute("aria-selected", btn.getAttribute("data-age") === state.age ? "true" : "false");
    });
    els.tabScenes.classList.toggle("is-on", state.tab === "scenes");
    els.tabFavs.classList.toggle("is-on", state.tab === "favs");
    if (localStorage.getItem(TIP_KEY) === "1") els.tipBar.hidden = true;
  }

  function render() {
    renderChrome();
    if (state.tab === "favs") renderFavs();
    else if (state.sceneId) renderSceneDetail();
    else renderScenesHome();
  }

  els.ageSeg.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-age]");
    if (!btn) return;
    state.age = btn.getAttribute("data-age");
    localStorage.setItem(AGE_KEY, state.age);
    render();
  });

  els.searchInput.addEventListener("input", () => {
    state.query = els.searchInput.value;
    render();
  });

  els.rateBtn.addEventListener("click", () => {
    state.slow = !state.slow;
    localStorage.setItem(RATE_KEY, state.slow ? "1" : "0");
    renderChrome();
  });

  els.tipClose.addEventListener("click", () => {
    localStorage.setItem(TIP_KEY, "1");
    els.tipBar.hidden = true;
  });

  els.backBtn.addEventListener("click", () => {
    state.sceneId = null;
    render();
  });

  els.tabScenes.addEventListener("click", () => {
    state.tab = "scenes";
    state.sceneId = null;
    render();
  });

  els.tabFavs.addEventListener("click", () => {
    state.tab = "favs";
    state.sceneId = null;
    render();
  });

  els.main.addEventListener("click", (e) => {
    const sceneBtn = e.target.closest("[data-scene]");
    if (sceneBtn) {
      state.sceneId = sceneBtn.getAttribute("data-scene");
      state.tab = "scenes";
      render();
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      return;
    }
    const favBtn = e.target.closest("[data-fav]");
    if (favBtn) {
      toggleFav(favBtn.getAttribute("data-fav"));
      return;
    }
    const speakBtn = e.target.closest("[data-speak]");
    if (speakBtn) speak(speakBtn.getAttribute("data-speak"));
  });

  if (speechOk) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener("voiceschanged", function () {
      window.speechSynthesis.getVoices();
    });
  }

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(function () {});
    });
  }

  render();

  window.SuiKouShuo = {
    state: state,
    filteredPhrases: filteredPhrases,
    haystack: haystack,
    DATA: DATA
  };
})();
