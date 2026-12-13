/* 터진각 — 작은 계정, 터진 콘텐츠.
   빌드 없는 순수 정적 앱. API 키는 브라우저 localStorage에만 저장됩니다. */
(function () {
  "use strict";

  /* ============================================================
     상수
     ============================================================ */
  const STORE = {
    key: "teojingak.apifyKey",
    threadsActor: "teojingak.threadsActor",
    prefs: "teojingak.prefs",
    theme: "teojingak.theme",
    history: "teojingak.history",
    archive: "teojingak.archive",
    lastResult: "teojingak.lastResult"
  };

  const PLATFORMS = {
    reels: { label: "인스타 릴스", short: "릴스", icon: "i-instagram", price: 0.0019, actor: "apify~instagram-hashtag-scraper" },
    youtube: { label: "유튜브", short: "유튜브", icon: "i-youtube", price: 0.0024, actor: "streamers~youtube-scraper" },
    threads: { label: "스레드", short: "스레드", icon: "i-threads", price: 0.0023, actor: "apidojo~threads-scraper" }
  };

  const MODES = {
    reels: [
      { id: "keyword", label: "키워드", help: "릴스에서 키워드로 터진 각을 찾아요. 결과에서 배수와 훅을 바로 복사하세요." },
      { id: "hashtag", label: "해시태그", help: "해시태그 피드는 표본이에요. 태그를 여러 개 넣어 폭을 넓혀 보세요." },
      { id: "account", label: "계정", help: "계정의 최근 릴스를 모아 팔로워 대비 배수로 정렬해요." }
    ],
    youtube: [
      { id: "shorts", label: "쇼츠", help: "쇼츠만 모아 구독자 대비 배수로 정렬해요." },
      { id: "longform", label: "롱폼", help: "일반 영상만 모아요. 쇼츠는 쇼츠 탭에서 찾아요." },
      { id: "channel", label: "채널", help: "채널 URL의 인기 영상을 모아요. @handle 또는 채널 주소를 넣어 주세요." }
    ],
    threads: [
      { id: "keyword", label: "키워드", help: "스레드 키워드 검색. 지역은 검색 언어(한국어/영어) 힌트로 쓰여요." },
      { id: "account", label: "계정", help: "계정의 최근 게시물을 모아 조회수 대비 배수로 정렬해요." }
    ]
  };

  const DEFAULT_MODE = { reels: "keyword", youtube: "shorts", threads: "keyword" };
  const THREADS_FALLBACK = "deepmine~threads-scraper";

  const PRESETS = [
    {
      id: "ai", label: "AI·자동화", icon: "🤖",
      reels: "AI 자동화, 챗GPT 활용법, 무료 AI 사이트",
      youtube: "AI 자동화, 챗GPT 사용법, 노코드 자동화",
      threads: "AI 자동화, 챗GPT, 1인 자동화"
    },
    {
      id: "home", label: "살림·자취", icon: "🧺",
      reels: "자취방 인테리어, 원룸 살림, 냉장고 정리",
      youtube: "자취 살림, 원룸 인테리어, 자취 요리",
      threads: "자취생, 원룸 살림, 자취방"
    },
    {
      id: "coach", label: "운동·코칭", icon: "🏀",
      reels: "홈트 루틴, 자세 교정, 농구 드릴",
      youtube: "홈트 10분, 농구 훈련, 자세 교정",
      threads: "운동 기록, 홈트, 러닝"
    },
    {
      id: "work", label: "직장·부업", icon: "💼",
      reels: "부업 추천, 퇴근 후 부업, 글쓰기 부업",
      youtube: "부업 추천, 직장인 재테크, 블로그 수익",
      threads: "부업, 직장인 부업, 사이드잡"
    },
    {
      id: "beauty", label: "뷰티·패션", icon: "💄",
      reels: "데일리 메이크업, 가성비 화장품, 데일리룩",
      youtube: "데일리 메이크업, 스킨케어 루틴, 코디 추천",
      threads: "데일리룩, 메이크업, 코디"
    }
  ];

  const PLACEHOLDERS = {
    "reels:keyword": "예: 자취방 인테리어, 원룸 살림, 9평 자취",
    "reels:hashtag": "예: 자취방인테리어, 원룸살림, 자취스타그램",
    "reels:account": "예: @nong.almot, @oneroom.salim",
    "youtube:shorts": "예: 30초 요리, 홈트 쇼츠, 농구 드릴",
    "youtube:longform": "예: 자취 살림 브이로그, 부업 현실",
    "youtube:channel": "예: @nong.almot 또는 채널 URL",
    "threads:keyword": "예: 자취생, 원룸 살림, 부업 후기",
    "threads:account": "예: @pro.bulpyeon, @jachibang.log"
  };

  const DAY = 86400000;
  const RUN_TIMEOUT_SEC = 180;
  /* 조회수가 이보다 적으면 만뷰당 댓글은 소표본으로 보고 강조하지 않는다. */
  const SMALL_SAMPLE_VIEWS = 3000;
  /* 팔로워 보강은 조회수 높은 순 상위 N명까지만 (뒤쪽 고조회수 영상이 조용히 빠지지 않게)
     12 = 절약, 20 = 기본, 0 = 결과에 나온 계정 전체 */
  const ENRICH_MAX_DEFAULT = 20;
  const ENRICH_CHOICES = [12, 20, 0];
  /* 마지막 실제 검색 결과 localStorage 보관 한도 */
  const CACHE_MAX_ITEMS = 200;
  /* 검색 기록에 함께 남기는 경량 스냅숏 — 항목당 캡션 길이와 전체 용량 상한 */
  const SNAPSHOT_CAPTION_MAX = 220;
  const HISTORY_MAX = 12;
  const HISTORY_BUDGET_BYTES = 2.5 * 1024 * 1024;
  /* 조건 공유 URL 파라미터 (API 키는 절대 넣지 않는다) */
  const URL_KEYS = ["tab", "mode", "q", "days", "limit", "region"];
  const SHARE_URL_DEFAULT = "https://teojingak.vercel.app/";

  /* ============================================================
     유틸
     ============================================================ */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));

  const num = (v) => {
    if (v === null || v === undefined || v === "") return null;
    const n = typeof v === "number" ? v : Number(String(v).replace(/[^0-9.-]/g, ""));
    return Number.isFinite(n) ? n : null;
  };

  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  function fmtCount(n) {
    if (n === null || n === undefined || !Number.isFinite(n)) return "—";
    n = Math.round(n);
    if (n >= 100000000) return trim1(n / 100000000) + "억";
    if (n >= 10000) return trim1(n / 10000) + "만";
    return n.toLocaleString("ko-KR");
  }
  function trim1(x) {
    const s = x >= 100 ? String(Math.round(x)) : x.toFixed(1);
    return s.replace(/\.0$/, "");
  }

  function fmtRatio(r) {
    if (r === null || r === undefined || !Number.isFinite(r)) return null;
    if (r >= 1000) return Math.round(r).toLocaleString("ko-KR");
    if (r >= 100) return String(Math.round(r));
    return String(parseFloat(r.toFixed(1)));
  }

  function fmtCommentRate(r) {
    if (r === null || r === undefined || !Number.isFinite(r)) return "—";
    if (r >= 100) return Math.round(r).toLocaleString("ko-KR");
    return String(parseFloat(r.toFixed(2)));
  }

  function fmtDuration(sec) {
    if (sec === null || sec === undefined || !Number.isFinite(sec) || sec <= 0) return "—";
    sec = Math.round(sec);
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return h > 0
      ? h + ":" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0")
      : m + ":" + String(s).padStart(2, "0");
  }

  function parseDuration(v) {
    if (v === null || v === undefined || v === "") return null;
    if (typeof v === "number") return v > 100000 ? v / 1000 : v;
    const str = String(v).trim();
    if (/^P/i.test(str)) {
      const m = str.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?/i);
      if (!m) return null;
      return (num(m[1]) || 0) * 86400 + (num(m[2]) || 0) * 3600 + (num(m[3]) || 0) * 60 + (num(m[4]) || 0);
    }
    if (str.includes(":")) {
      const parts = str.split(":").map((p) => num(p) || 0);
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      if (parts.length === 2) return parts[0] * 60 + parts[1];
    }
    return num(str);
  }

  function toISO(v) {
    if (v === null || v === undefined || v === "") return null;
    if (typeof v === "number") {
      const ms = v > 1e12 ? v : v * 1000;
      const d = new Date(ms);
      return Number.isFinite(d.getTime()) ? d.toISOString() : null;
    }
    const d = new Date(String(v));
    return Number.isFinite(d.getTime()) ? d.toISOString() : null;
  }

  function relDate(iso) {
    if (!iso) return "—";
    const t = new Date(iso).getTime();
    if (!Number.isFinite(t)) return "—";
    const d = Math.floor((Date.now() - t) / DAY);
    if (d <= 0) return "오늘";
    if (d === 1) return "어제";
    if (d < 7) return d + "일 전";
    if (d < 30) return Math.floor(d / 7) + "주 전";
    if (d < 365) return Math.floor(d / 30) + "개월 전";
    return Math.floor(d / 365) + "년 전";
  }

  function absDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return "";
    return d.toLocaleDateString("ko-KR", { year: "numeric", month: "short", day: "numeric" });
  }

  function daysAgoISO(days, hour) {
    const d = new Date(Date.now() - days * DAY);
    d.setHours(hour == null ? 11 : hour, 0, 0, 0);
    return d.toISOString();
  }

  function safeUrl(u) {
    if (!u) return "";
    try {
      const url = new URL(String(u), location.href);
      return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
    } catch (e) {
      return "";
    }
  }

  function firstLine(text) {
    const t = String(text || "").replace(/\r/g, "").trim();
    if (!t) return "";
    const line = t.split("\n").map((s) => s.trim()).find(Boolean) || "";
    return line.length > 160 ? line.slice(0, 159) + "…" : line;
  }

  function initials(name) {
    const s = String(name || "?").replace(/^@/, "").trim();
    return s ? s.slice(0, 2).toUpperCase() : "?";
  }

  function hostLabel(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch (e) {
      return "";
    }
  }

  function bytesSafe(fn, fallback) {
    try {
      return fn();
    } catch (e) {
      return fallback;
    }
  }

  const ls = {
    get(key, fallback) {
      return bytesSafe(() => {
        const raw = localStorage.getItem(key);
        if (raw === null) return fallback;
        return JSON.parse(raw);
      }, fallback);
    },
    set(key, value) {
      return bytesSafe(() => {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      }, false);
    },
    del(key) {
      return bytesSafe(() => {
        localStorage.removeItem(key);
        return true;
      }, false);
    }
  };

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  async function copyText(text) {
    const value = String(text == null ? "" : text);
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
        return true;
      }
    } catch (e) { /* fall through */ }
    try {
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      ta.style.top = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type: type || "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function todayStamp() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  let toastTimer = 0;
  function toast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  /* ============================================================
     상태
     ============================================================ */
  const defaults = {
    platform: "reels",
    mode: "keyword",
    region: "all",
    days: 30,
    limit: 20,
    sort: "ratio",
    minRatio: 0,
    excludeSmall: false,
    enrich: true,
    enrichMax: ENRICH_MAX_DEFAULT
  };

  const savedPrefs = ls.get(STORE.prefs, {}) || {};
  const state = Object.assign({}, defaults, {
    platform: PLATFORMS[savedPrefs.platform] ? savedPrefs.platform : defaults.platform,
    region: ["all", "kr", "global"].includes(savedPrefs.region) ? savedPrefs.region : defaults.region,
    days: [7, 30, 90, 0].includes(savedPrefs.days) ? savedPrefs.days : defaults.days,
    limit: [10, 20, 30, 50].includes(savedPrefs.limit) ? savedPrefs.limit : defaults.limit,
    sort: ["ratio", "views", "commentRate", "likes", "recent"].includes(savedPrefs.sort) ? savedPrefs.sort : defaults.sort,
    minRatio: [0, 3, 5, 10, 20, 50].includes(Number(savedPrefs.minRatio)) ? Number(savedPrefs.minRatio) : 0,
    excludeSmall: savedPrefs.excludeSmall === true,
    enrich: savedPrefs.enrich !== false,
    enrichMax: ENRICH_CHOICES.includes(Number(savedPrefs.enrichMax)) ? Number(savedPrefs.enrichMax) : ENRICH_MAX_DEFAULT,
    mode: "",
    keywords: [],
    results: [],
    view: [],
    source: null,
    cached: false,
    loading: false,
    lastMeta: null,
    abort: null,
    demoFiltered: false
  });
  state.mode = (MODES[state.platform].some((m) => m.id === savedPrefs.mode) ? savedPrefs.mode : DEFAULT_MODE[state.platform]);

  function savePrefs() {
    ls.set(STORE.prefs, {
      platform: state.platform, mode: state.mode, region: state.region,
      days: state.days, limit: state.limit, sort: state.sort,
      minRatio: state.minRatio, excludeSmall: state.excludeSmall, enrich: state.enrich,
      enrichMax: state.enrichMax
    });
  }

  /* ============================================================
     DOM
     ============================================================ */
  const el = {};
  function cacheDom() {
    const ids = [
      "themeToggle", "openKeyBtn", "keyBtnLabel", "keyDot", "themeColor",
      "platformTabs", "platformHint", "presetRow", "regionGroup", "regionNote",
      "keywordWarn", "modeGroup",
      "periodGroup", "limitGroup", "keywords", "keywordMeta", "keywordHelp",
      "keywordClear", "enrichField", "enrichToggle", "enrichMaxField", "enrichMaxGroup",
      "enrichMaxNote", "costBadge", "searchBtn",
      "demoBtn", "searchForm", "costEstimate", "maxItemsValue", "keywordCountValue",
      "scopeValue", "periodValue",
      "unitPriceValue", "actorLabel", "usageModePill", "creditBar", "creditValue",
      "creditMeta", "creditRefresh", "creditGauge", "statusBanner", "statusTitle",
      "statusText", "statusAction", "statusClose", "resultsSection", "resultCount",
      "sourcePill", "sortSelect", "minRatioGroup", "csvBtn", "emptyState",
      "cachePill", "unknownRatioPill", "smallSampleToggle", "shareBtn",
      "shareWrap", "shareMenu", "shareCopyHint",
      "emptyDemoBtn", "loadingPanel", "loadingTitle", "loadingText", "cancelBtn",
      "cancelNote",
      "tableWrap", "resultsTable", "resultsBody", "resultsCards", "resultsFoot",
      "filterEmpty", "filterEmptyCount", "resetFilterBtn",
      "filterEmptyTitle", "filterEmptyRatio", "filterEmptySmall", "filterEmptyCountSmall",
      "historyList", "historyEmpty", "historyCount", "clearHistory",
      "archiveList", "archiveEmpty", "archiveCount", "archiveCsvBtn", "clearArchive",
      "keyModal", "keyForm", "apiKeyInput", "keyToggleReveal", "keyTestBtn",
      "keySaveBtn", "keyDeleteBtn", "keyStatus", "keyClose", "threadsActorInput",
      "keyHelp", "modalDemoBtn", "toast", "year"
    ];
    ids.forEach((id) => { el[id] = document.getElementById(id); });
  }

  function getKey() {
    return String(ls.get(STORE.key, "") || "").trim();
  }

  function setKey(v) {
    if (v) ls.set(STORE.key, v);
    else ls.del(STORE.key);
    updateKeyUI();
    updateEstimate();
  }

  function getThreadsActor() {
    return String(ls.get(STORE.threadsActor, "") || "").trim() || PLATFORMS.threads.actor;
  }

  /* ============================================================
     테마 · 키 상태
     ============================================================ */
  function initTheme() {
    const saved = ls.get(STORE.theme, null);
    const media = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = saved === "dark" || saved === "light" ? saved : (media ? "dark" : "light");
    applyTheme(theme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const dark = theme === "dark";
    const btn = $("#themeToggle");
    if (btn) {
      btn.setAttribute("aria-pressed", String(dark));
      btn.setAttribute("aria-label", dark ? "라이트 모드로 전환" : "다크 모드로 전환");
    }
    const meta = $("#themeColor");
    if (meta) meta.setAttribute("content", dark ? "#171310" : "#f6f1e7");
    ls.set(STORE.theme, theme);
  }

  function toggleTheme() {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
  }

  function updateKeyUI() {
    const has = !!getKey();
    if (el.keyDot) el.keyDot.classList.toggle("is-on", has);
    if (el.keyBtnLabel) el.keyBtnLabel.textContent = has ? "키 연결됨" : "API 키";
    if (el.openKeyBtn) el.openKeyBtn.setAttribute("aria-label", has ? "API 키 관리 (연결됨)" : "API 키 설정");
    // 저장된 키가 없으면 '저장된 키 삭제'는 의미가 없어 숨긴다.
    if (el.keyDeleteBtn) {
      el.keyDeleteBtn.hidden = !has;
      el.keyDeleteBtn.disabled = !has;
    }
    if (!has) {
      setCreditState("empty");
    }
  }

  /* ============================================================
     컨트롤 렌더 · 동기화
     ============================================================ */
  function renderPresets() {
    if (!el.presetRow) return;
    el.presetRow.innerHTML = PRESETS.map((p) => (
      '<button type="button" class="preset-chip" data-preset="' + esc(p.id) + '">' +
      '<span aria-hidden="true">' + p.icon + "</span>" + esc(p.label) + "</button>"
    )).join("");
  }

  function renderModes() {
    if (!el.modeGroup) return;
    const modes = MODES[state.platform];
    el.modeGroup.innerHTML = modes.map((m) => (
      '<button type="button" class="seg-btn" role="radio" aria-checked="' +
      (m.id === state.mode ? "true" : "false") + '" data-mode="' + esc(m.id) + '">' + esc(m.label) + "</button>"
    )).join("");
  }

  function setActive(group, selector, attr, value) {
    if (!group) return;
    $$(selector, group).forEach((btn) => {
      const on = btn.getAttribute(attr) === String(value);
      btn.classList.toggle("is-active", on);
      if (btn.getAttribute("role") === "radio") btn.setAttribute("aria-checked", String(on));
    });
  }

  function syncControls() {
    $$("#platformTabs .platform-tab").forEach((btn) => {
      const on = btn.dataset.platform === state.platform;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", String(on));
      btn.tabIndex = on ? 0 : -1;
    });
    // 지역은 스레드에서만 쓰인다. 릴스·유튜브는 액터에 지역 필터가 없다.
    const regionOn = state.platform === "threads";
    if (el.regionGroup) {
      el.regionGroup.classList.toggle("is-disabled", !regionOn);
      el.regionGroup.setAttribute("aria-disabled", String(!regionOn));
      $$(".seg-btn", el.regionGroup).forEach((btn) => {
        btn.disabled = !regionOn;
        btn.setAttribute("aria-disabled", String(!regionOn));
      });
    }
    setActive(el.regionGroup, ".seg-btn", "data-region", regionOn ? state.region : "all");
    if (el.regionNote) el.regionNote.hidden = regionOn;
    setActive(el.modeGroup, ".seg-btn", "data-mode", state.mode);
    setActive(el.periodGroup, ".seg-btn", "data-days", state.days);
    setActive(el.limitGroup, ".seg-btn", "data-limit", state.limit);
    setActive(el.minRatioGroup, ".min-btn", "data-min", state.minRatio);
    if (el.smallSampleToggle) {
      el.smallSampleToggle.setAttribute("aria-pressed", String(!!state.excludeSmall));
      el.smallSampleToggle.classList.toggle("is-on", !!state.excludeSmall);
    }
    if (el.sortSelect) el.sortSelect.value = state.sort;
    if (el.enrichToggle) el.enrichToggle.checked = !!state.enrich;
    if (el.threadsActorInput) el.threadsActorInput.value = ls.get(STORE.threadsActor, "") || "";

    const mode = currentMode();
    if (el.platformHint) el.platformHint.textContent = mode ? mode.help : "";

    $$("#presetRow .preset-chip").forEach((btn) => {
      const disabled = isAccountMode();
      btn.disabled = disabled;
      btn.setAttribute("aria-disabled", String(disabled));
      btn.title = disabled ? "계정 모드에서는 @handle을 직접 넣어 주세요" : "검색어를 채웁니다";
    });

    if (el.enrichField) {
      const show = state.platform === "reels" && !isAccountMode();
      el.enrichField.hidden = !show;
      // 체크를 풀면 인원 선택도 접어 둔다 (비용 예상이 줄어드는 게 보이게)
      if (el.enrichMaxField) {
        el.enrichMaxField.hidden = !(show && !!state.enrich);
        setActive(el.enrichMaxGroup, ".seg-btn", "data-enrich-max", state.enrichMax);
      }
    }

    if (el.keywordHelp) {
      el.keywordHelp.innerHTML = isAccountMode()
        ? "계정 주소의 <b>@handle</b>을 넣어 주세요. 쉼표(,)로 여러 계정을 한 번에 볼 수 있어요."
        : "한 줄에 하나씩 넣어도, 쉼표로 이어도 좋아요. 최대 <b>5개</b>까지 검색해요.";
    }

    const ph = PLACEHOLDERS[state.platform + ":" + state.mode];
    if (ph && el.keywords) el.keywords.placeholder = ph;

    updateKeywordMeta();
    updateEstimate();
    updateActorLabel();
  }

  function currentMode() {
    return MODES[state.platform].find((m) => m.id === state.mode) || MODES[state.platform][0];
  }

  function isAccountMode() {
    return state.mode === "account" || state.mode === "channel";
  }

  function updateKeywordMeta() {
    updateKeywordWarning();
    const list = parseKeywords(el.keywords ? el.keywords.value : state.keywords.join(","));
    const tooMany = list.length > 5;
    if (el.keywordMeta) {
      if (isAccountMode()) {
        el.keywordMeta.textContent = "쉼표(,)로 구분 · 최대 5개 계정";
      } else if (!list.length) {
        el.keywordMeta.textContent = "쉼표(,)로 구분 · 최대 5개";
      } else {
        el.keywordMeta.textContent = "쉼표(,)로 구분 · " + Math.min(list.length, 5) + "/5개";
      }
      el.keywordMeta.classList.toggle("is-over", tooMany);
    }
    if (el.keywordClear) el.keywordClear.hidden = !(el.keywords && el.keywords.value.length);
  }

  /* 검색어는 모든 모드에서 쉼표(,)·줄바꿈(\n)으로만 나눈다.
     (예전에는 해시태그·계정 모드에서 공백까지 잘라 "AI 자동화"가 2개로 세어져
      검색어 수·예상 비용이 부풀었다.) */
  function splitKeywordInput(raw) {
    return String(raw || "")
      .split(/[,，、\n\r]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function normalizeKeywordToken(piece, modeOverride) {
    const mode = modeOverride || state.mode;
    const s = String(piece || "").trim();
    if (!s) return "";
    if (mode === "hashtag") {
      // 앞 # 과 내부 공백만 정리해 하나의 태그로 다룬다.
      return s.replace(/[#＃]/g, " ").replace(/\s+/g, "");
    }
    if (mode === "account" || mode === "channel") {
      // 계정은 쉼표/줄바꿈 단위로 @ 만 제거한다. (공백이 남으면 인라인 경고로 안내)
      return s.replace(/^[@＠]+/, "").trim();
    }
    return s.replace(/^[#@＠]+/, "").replace(/\s+/g, " ").trim();
  }

  function parseKeywords(raw, modeOverride) {
    const out = [];
    splitKeywordInput(raw).forEach((piece) => {
      const v = normalizeKeywordToken(piece, modeOverride);
      if (!v) return;
      const key = v.toLowerCase();
      if (!out.some((o) => o.toLowerCase() === key)) out.push(v);
    });
    return out.slice(0, 5);
  }

  /* 지금 입력창 내용이 고른 방식·플랫폼과 어긋날 때 부드러운 인라인 안내 (없으면 null) */
  function keywordWarning() {
    const raw = el.keywords ? el.keywords.value : "";
    const pieces = splitKeywordInput(raw);
    if (!pieces.length) return null;

    if (isAccountMode()) {
      const spaced = pieces.map(normalizeKeywordToken).filter((k) => /\s/.test(k));
      if (spaced.length) {
        return {
          kind: "warn",
          text: "계정 아이디(@handle)를 입력해 주세요. \"" + spaced[0] + "\"는 키워드 문구예요. 여러 개는 쉼표(,)로 구분해 주세요."
        };
      }
      return null;
    }

    if (pieces.some((p) => /^[@＠]/.test(p))) {
      if (state.mode === "hashtag") {
        return { kind: "warn", text: "해시태그 검색에는 @ 없이 태그만 넣어 주세요. 예: 자취방인테리어" };
      }
      const m = currentMode();
      return {
        kind: "warn",
        text: PLATFORMS[state.platform].short + " " + (m ? m.label : "키워드") +
          " 검색은 키워드 기준이에요. 계정 아이디(@handle)는 '계정' 방식에서 검색해요."
      };
    }

    if (state.mode === "hashtag" && /\s/.test(raw)) {
      return { kind: "info", text: "해시태그는 공백을 붙여 하나의 태그로 처리해요. (" + parseKeywords(raw).length + "개)" };
    }
    return null;
  }

  function updateKeywordWarning() {
    if (!el.keywordWarn) return;
    const w = keywordWarning();
    // 안내 배지가 뜨면 같은 내용의 기본 도움말은 접어 둔다.
    if (el.keywordHelp) el.keywordHelp.hidden = !!w;
    if (!w) {
      el.keywordWarn.hidden = true;
      el.keywordWarn.textContent = "";
      el.keywordWarn.className = "keyword-warn";
      return;
    }
    el.keywordWarn.className = "keyword-warn " + (w.kind === "info" ? "is-info" : "is-warn");
    el.keywordWarn.textContent = w.text;
    el.keywordWarn.hidden = false;
  }

  function readForm() {
    const keywords = parseKeywords(el.keywords ? el.keywords.value : "");
    return {
      platform: state.platform,
      mode: state.mode,
      region: state.region,
      keywords,
      days: state.days,
      limit: state.limit,
      enrich: !!(el.enrichToggle && el.enrichToggle.checked),
      enrichMax: state.enrichMax
    };
  }

  /* ============================================================
     예상 사용량
     ============================================================ */
  function actorFor(form) {
    if (form.platform === "reels") {
      return form.mode === "account" ? "apify~instagram-scraper" : "apify~instagram-hashtag-scraper";
    }
    if (form.platform === "youtube") return "streamers~youtube-scraper";
    return getThreadsActor();
  }

  function priceFor(form, actor) {
    if (form.platform === "reels") return form.mode === "account" ? 0.0015 : 0.0019;
    if (form.platform === "youtube") return 0.0024;
    if (actor.startsWith("apidojo")) return 0.0023;
    if (actor.startsWith("deepmine")) return 0.00079 + 0.0005; // 보수적으로
    return 0.0023;
  }

  function enrichChoice(form) {
    const raw = form && form.enrichMax;
    return ENRICH_CHOICES.includes(Number(raw)) ? Number(raw) : ENRICH_MAX_DEFAULT;
  }

  function enrichLabel(max) {
    return max === 0 ? "전체" : max + "명";
  }

  function estimate(form) {
    const actor = actorFor(form);
    const price = priceFor(form, actor);
    const kwCount = form.keywords.length;
    const maxItems = form.limit * kwCount;
    const canEnrich = form.platform === "reels" && form.mode !== "account" && !!form.enrich;
    const enrichMax = enrichChoice(form);
    // '전체'는 결과에 나올 수 있는 계정 수(= 최대 수집 수)를 상한으로 보수적으로 계산한다.
    const enrichCount = canEnrich ? (enrichMax === 0 ? maxItems : Math.min(enrichMax, maxItems)) : 0;
    const enrichCost = enrichCount * 0.0015;
    const total = maxItems * price + enrichCost;
    return { actor, price, kwCount, maxItems, canEnrich, enrichMax, enrichCount, enrichCost, total };
  }

  function money(v) {
    if (!Number.isFinite(v)) return "$0.00";
    if (v === 0) return "$0.00";
    if (v < 0.01) return "$" + v.toFixed(4);
    if (v < 1) return "$" + v.toFixed(2);
    return "$" + v.toFixed(2);
  }

  function updateEstimate() {
    const form = readForm();
    const est = estimate(form);
    if (el.maxItemsValue) el.maxItemsValue.textContent = est.maxItems + "개";
    if (el.costBadge) {
      if (!form.keywords.length) {
        el.costBadge.textContent = "검색어를 넣으면 예상 비용을 계산해요";
      } else {
        el.costBadge.innerHTML = "예상 <b>" + money(est.total) + "</b> · 최대 " + est.maxItems + "개" +
          (est.canEnrich && est.enrichCount ? " · 팔로워 " + enrichLabel(est.enrichMax) : "");
      }
    }
    if (el.enrichMaxNote) {
      el.enrichMaxNote.textContent = !form.keywords.length
        ? "검색어를 넣으면 예상 추가 비용을 계산해요."
        : (est.enrichMax === 0
          ? "조회수 높은 순으로 결과의 계정 전부(최대 " + est.enrichCount + "명)를 다시 조회해요. (추가 약 " + money(est.enrichCost) + ")"
          : "조회수 높은 순 상위 " + est.enrichMax + "명 계정을 다시 조회해요. (추가 약 " + money(est.enrichCost) + ")");
    }
    if (el.costEstimate) el.costEstimate.textContent = money(est.total);
    if (el.scopeValue) {
      const m = currentMode();
      el.scopeValue.textContent = PLATFORMS[state.platform].short + " · " + (m ? m.label : "");
    }
    if (el.periodValue) el.periodValue.textContent = state.days ? "최근 " + state.days + "일" : "전체 기간";
    if (el.keywordCountValue) el.keywordCountValue.textContent = form.keywords.length + "개";
    if (el.unitPriceValue) el.unitPriceValue.textContent = money(est.price);
    if (el.usageModePill) {
      el.usageModePill.textContent = state.source === "demo" ? "예시 모드" : "예상치";
    }
    if (el.creditRefresh) el.creditRefresh.disabled = !getKey();
  }

  function updateActorLabel() {
    if (!el.actorLabel) return;
    const form = readForm();
    let actor = actorFor(form);
    let label = actor.replace("~", "/");
    if (form.platform === "threads") {
      const owner = actor.split("~")[0];
      const fallbackOwner = THREADS_FALLBACK.split("~")[0];
      if (owner !== fallbackOwner) label += " → " + fallbackOwner;
    }
    if (form.platform === "reels" && form.mode !== "account" && form.enrich) {
      label += " + 팔로워 확인 (" + enrichLabel(enrichChoice(form)) + ")";
    }
    el.actorLabel.textContent = label;
    el.actorLabel.title = label;
  }

  /* ============================================================
     마지막 검색 결과 캐시 · 조건 공유 URL
     ============================================================ */
  function conditionOf(form) {
    return {
      platform: form.platform,
      mode: form.mode,
      region: form.region || "all",
      days: Number(form.days),
      limit: Number(form.limit),
      keywords: (form.keywords || []).slice(),
      enrich: form.enrich !== false
    };
  }

  function sameConditions(a, b) {
    if (!a || !b) return false;
    if (a.platform !== b.platform || a.mode !== b.mode) return false;
    if (Number(a.days) !== Number(b.days) || Number(a.limit) !== Number(b.limit)) return false;
    if ((a.region || "all") !== (b.region || "all")) return false;
    const key = (c) => (c.keywords || []).map((k) => String(k).toLowerCase()).join("|");
    return key(a) === key(b);
  }

  /* 실제 검색 결과만 저장한다. 예시·번짐 방지로 isDemo 항목은 거부한다. */
  function saveLastResult(form, items) {
    if (!items || !items.length) return;
    const meta = state.lastMeta || {};
    const ok = ls.set(STORE.lastResult, {
      v: 1,
      at: new Date().toISOString(),
      actor: meta.actor || "",
      form: conditionOf(form),
      items: items.slice(0, CACHE_MAX_ITEMS)
    });
    // 저장 공간을 넘기면 오래된 캐시를 버려 새 결과가 묻히지 않게 한다.
    if (!ok) ls.del(STORE.lastResult);
  }

  function readLastResult() {
    const raw = ls.get(STORE.lastResult, null);
    if (!raw || raw.v !== 1 || !raw.form || !Array.isArray(raw.items) || !raw.items.length) return null;
    if (!PLATFORMS[raw.form.platform]) return null;
    const items = raw.items
      .filter((it) => it && !it.isDemo && !it.demo)
      .map((it) => finishItem(Object.assign({}, it)))
      .filter(Boolean);
    if (!items.length) return null;
    return { at: raw.at || null, actor: raw.actor || "", form: raw.form, items: items };
  }

  /* 상태·폼을 한 번에 조건에 맞춘다 (유료 호출은 하지 않는다). */
  function applyConditions(form) {
    const p = PLATFORMS[form.platform] ? form.platform : defaults.platform;
    state.platform = p;
    state.mode = (MODES[p] || []).some((m) => m.id === form.mode) ? form.mode : DEFAULT_MODE[p];
    state.region = ["all", "kr", "global"].includes(form.region) ? form.region : "all";
    state.days = [7, 30, 90, 0].includes(Number(form.days)) ? Number(form.days) : defaults.days;
    state.limit = [10, 20, 30, 50].includes(Number(form.limit)) ? Number(form.limit) : defaults.limit;
    state.enrich = form.enrich !== false;
    state.keywords = (form.keywords || []).slice(0, 5);
    if (el.keywords) el.keywords.value = state.keywords.join(", ");
    $$("#presetRow .preset-chip").forEach((b) => b.classList.remove("is-active"));
    renderModes();
    syncControls();
    updateKeywordMeta();
    updateEstimate();
  }

  /* 검색 시작 지점으로 안내만 한다 (검색 버튼을 누르는 건 사용자 몫). */
  function focusSearchStart() {
    const target = el.keywords || el.searchBtn;
    if (!target) return;
    const r = target.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    if (el.keywords) {
      try { el.keywords.focus({ preventScroll: true }); } catch (e) { el.keywords.focus(); }
      const end = el.keywords.value.length;
      try { el.keywords.setSelectionRange(end, end); } catch (e) { /* noop */ }
    }
  }

  function shareUrl() {
    const keywords = el.keywords ? parseKeywords(el.keywords.value) : state.keywords;
    const params = new URLSearchParams();
    params.set("tab", state.platform);
    params.set("mode", state.mode);
    params.set("q", keywords.join(","));
    params.set("days", String(state.days));
    params.set("limit", String(state.limit));
    params.set("region", state.region);
    let base = SHARE_URL_DEFAULT;
    if (/^https?:$/.test(location.protocol)) base = location.origin + location.pathname;
    return base + "?" + params.toString();
  }

  function syncUrl() {
    try { window.history.replaceState(null, "", shareUrl()); } catch (e) { /* file:// 등 */ }
  }

  let urlSyncTimer = 0;
  function scheduleUrlSync() {
    clearTimeout(urlSyncTimer);
    urlSyncTimer = setTimeout(syncUrl, 500);
  }

  /* ============================================================
     결과 텍스트 · 공유 메뉴
     ============================================================ */
  let shareMenuOpen = false;

  /* 지금 보이는 결과를 만든 검색 조건 (복원된 기록·캐시면 그 때 조건) */
  function shareForm() {
    const meta = state.lastMeta;
    if (meta && meta.form && PLATFORMS[meta.form.platform]) return meta.form;
    return readForm();
  }

  function shareAt() {
    const at = state.lastMeta && state.lastMeta.at ? new Date(state.lastMeta.at) : null;
    return at && Number.isFinite(at.getTime()) ? at : new Date();
  }

  function shareDateText(d) {
    const p = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + ". " + (d.getMonth() + 1) + ". " + d.getDate() + ". " + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  function shareFileStamp(d) {
    const p = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes());
  }

  /* 결과 목록 → 붙여넣기용 텍스트 (지금 정렬·필터가 적용된 state.view 기준) */
  function resultText(items) {
    const list = items || state.view || [];
    const form = shareForm();
    const plat = PLATFORMS[form.platform] || PLATFORMS[state.platform];
    const modeObj = (MODES[form.platform] || []).find((m) => m.id === form.mode);
    const head = ["[터진각] " + plat.label];
    const kws = (form.keywords || []).filter(Boolean);
    let modeKw = modeObj ? modeObj.label : form.mode;
    if (kws.length) modeKw += ' "' + kws.join(", ") + '"';
    head.push(modeKw);
    head.push(periodLabel(Number(form.days)));
    head.push(list.length + "건");
    let title = head.join(" · ") + " (" + shareDateText(shareAt()) + ")";
    if (state.source === "demo" || list.some((it) => it.isDemo)) title += " (예시 데이터)";
    else if (state.cached) title += " · 저장된 결과";

    const lines = [title];
    list.forEach((item, i) => {
      const ratio = item.ratio === null || item.ratio === undefined ? "미확인" : fmtRatio(item.ratio) + "x";
      const views = item.views === null || item.views === undefined ? "미확인" : fmtCount(item.views);
      const followers = item.followers === null || item.followers === undefined ? "미확인" : fmtCount(item.followers);
      const rate = item.commentRate === null || item.commentRate === undefined ? "미확인" : fmtCommentRate(item.commentRate);
      lines.push(
        (i + 1) + ". @" + (item.author || "unknown") +
        " · 배수 " + ratio +
        " · 조회 " + views +
        " · 팔로워 " + followers +
        " (만뷰당 댓글 " + rate + ")"
      );
      lines.push('   훅: "' + (item.hook || "(캡션 없음)") + '"');
      // 예시 데이터의 가짜 주소는 붙여넣은 사람을 위해 뺀다.
      if (!item.isDemo && item.url) lines.push("   링크: " + item.url);
    });
    return lines.join("\n");
  }

  function syncShareMenu() {
    if (!el.shareMenu) return;
    const n = (state.view || []).length;
    if (el.shareCopyHint) {
      el.shareCopyHint.textContent = n
        ? "지금 목록 " + n + "건을 붙여넣기용 텍스트로"
        : "먼저 검색하면 목록을 복사할 수 있어요";
    }
    $$("[data-share]", el.shareMenu).forEach((btn) => {
      btn.classList.toggle("is-empty", n === 0);
      btn.setAttribute("aria-disabled", String(n === 0));
    });
  }

  function openShareMenu() {
    if (!el.shareMenu || !el.shareBtn) return;
    syncShareMenu();
    el.shareMenu.hidden = false;
    el.shareBtn.setAttribute("aria-expanded", "true");
    shareMenuOpen = true;
    const first = $("[data-share]", el.shareMenu);
    if (first) {
      try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); }
    }
  }

  function closeShareMenu(restoreFocus) {
    if (!el.shareMenu || !el.shareBtn || el.shareMenu.hidden) return false;
    el.shareMenu.hidden = true;
    el.shareBtn.setAttribute("aria-expanded", "false");
    shareMenuOpen = false;
    if (restoreFocus) el.shareBtn.focus();
    return true;
  }

  function toggleShareMenu() {
    if (shareMenuOpen) closeShareMenu(true);
    else openShareMenu();
  }

  async function runShareAction(kind) {
    closeShareMenu(true);
    if (!(state.view || []).length) {
      toast("복사할 결과가 없어요. 먼저 검색해 보세요.");
      return;
    }
    if (kind === "copy-text") {
      const ok = await copyText(resultText());
      toast(ok
        ? "결과 " + state.view.length + "건을 텍스트로 복사했어요."
        : "복사하지 못했어요. '.txt 파일 다운로드'를 써 보세요.");
    } else if (kind === "download-txt") {
      const text = resultText();
      const name = "teojingak-" + shareFileStamp(shareAt()) + ".txt";
      // 윈도우 메모장에서 한글이 깨지지 않게 BOM을 붙인다.
      downloadFile(name, "\uFEFF" + text, "text/plain;charset=utf-8");
      toast("텍스트 파일을 내려받았어요. (" + state.view.length + "건)");
    } else if (kind === "copy-link") {
      const url = shareUrl();
      const ok = await copyText(url);
      if (ok) {
        syncUrl();
        toast("조건이 담긴 링크를 복사했어요. 받은 사람은 그 조건으로 바로 열려요.");
      } else {
        toast("링크를 복사하지 못했어요: " + url);
      }
    }
  }

  function readUrlConditions() {
    let params;
    try { params = new URLSearchParams(location.search); } catch (e) { return null; }
    if (!URL_KEYS.some((k) => params.has(k))) return null;
    const platform = PLATFORMS[params.get("tab")] ? params.get("tab") : state.platform;
    const mode = (MODES[platform] || []).some((m) => m.id === params.get("mode"))
      ? params.get("mode") : DEFAULT_MODE[platform];
    return {
      platform: platform,
      mode: mode,
      region: ["all", "kr", "global"].includes(params.get("region")) ? params.get("region") : "all",
      days: params.has("days") && [7, 30, 90, 0].includes(Number(params.get("days"))) ? Number(params.get("days")) : state.days,
      limit: params.has("limit") && [10, 20, 30, 50].includes(Number(params.get("limit"))) ? Number(params.get("limit")) : state.limit,
      enrich: state.enrich,
      keywords: params.has("q") ? parseKeywords(params.get("q"), mode) : []
    };
  }

  function cacheNoteText() {
    const at = state.lastMeta && state.lastMeta.at ? new Date(state.lastMeta.at) : null;
    if (!at || !Number.isFinite(at.getTime())) return "저장된 검색 결과";
    const mins = Math.max(0, Math.round((Date.now() - at.getTime()) / 60000));
    if (mins < 60) return "방금 전 검색 결과 (저장됨)";
    if (mins < 60 * 24) return Math.floor(mins / 60) + "시간 전 검색 결과 (저장됨)";
    return at.toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) + " 검색 결과 (저장됨)";
  }

  /* 첫 실행: URL 조건을 먼저 적용하고, 같은 조건의 캐시가 있으면 복원한다.
     URL 조건이 없으면 마지막 검색 조건·결과를 그대로 되살린다. */
  function initFromUrlAndCache() {
    const form = readUrlConditions();
    if (form) applyConditions(form);
    const cache = readLastResult();
    const restored = !!(cache && (!form || sameConditions(conditionOf(readForm()), cache.form)));
    if (restored) {
      if (!form) applyConditions(cache.form);
      state.results = cache.items;
      state.source = "live";
      state.cached = true;
      state.lastMeta = { actor: cache.actor, at: cache.at, form: cache.form, cached: true };
    }
    if (form && !restored) {
      toast("링크의 조건을 불러왔어요. '레퍼런스 찾기'를 누르면 검색해요");
    }
    return restored;
  }

  /* ============================================================
     Apify
     ============================================================ */
  class ApiError extends Error {
    constructor(message, status, detail) {
      super(message);
      this.name = "ApiError";
      this.status = status;
      this.detail = detail || "";
    }
  }

  async function apifyFetch(path, key, options) {
    const opts = options || {};
    const url = "https://api.apify.com/v2" + path + (path.includes("?") ? "&" : "?") + "token=" + encodeURIComponent(key);
    const res = await fetch(url, Object.assign({}, opts, {
      headers: Object.assign({ Accept: "application/json" }, opts.headers || {})
    }));
    let body = null;
    try { body = await res.json(); } catch (e) { body = null; }
    if (!res.ok) {
      const detail = body && body.error ? (body.error.message || body.error.type || "") : "";
      throw new ApiError(httpMessage(res.status, detail), res.status, detail);
    }
    return body;
  }

  function httpMessage(status, detail) {
    if (status === 400) return "요청 형식이 올바르지 않아요." + (detail ? " (" + detail + ")" : "");
    if (status === 401) return "API 키가 올바르지 않아요. Apify Settings에서 토큰을 다시 확인해 주세요.";
    if (status === 402) return "Apify 크레딧이 부족해요. 잔여 크레딧을 확인하거나 다음 주기를 기다려 주세요.";
    if (status === 403) return "이 수집기를 실행할 권한이 없어요. Apify 약관·요금제를 확인해 주세요.";
    if (status === 404) return "수집기(Actor)를 찾을 수 없어요. 액터 ID를 확인해 주세요.";
    if (status === 408) return "수집 시간이 너무 오래 걸려 중단됐어요. 검색어를 줄여 다시 시도해 주세요.";
    if (status === 429) return "요청이 너무 많아요. 잠시 후 다시 시도해 주세요.";
    if (status >= 500) return "Apify 서버에 일시적인 문제가 있어요. 잠시 후 다시 시도해 주세요.";
    return "Apify 요청이 실패했어요. (HTTP " + status + ")" + (detail ? " " + detail : "");
  }

  async function runActor(actor, input, key, signal) {
    const path = "/acts/" + actor + "/run-sync-get-dataset-items?timeout=" + RUN_TIMEOUT_SEC + "&format=json&clean=true";
    const body = await apifyFetch(path, key, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal
    });
    if (!Array.isArray(body)) {
      if (body && Array.isArray(body.items)) return body.items;
      throw new ApiError("수집 결과 형식이 예상과 달라요. 액터 출력 스키마를 확인해 주세요.", 0);
    }
    return body;
  }

  async function fetchLimits(key) {
    const body = await apifyFetch("/users/me/limits", key);
    const d = (body && body.data) || body || {};
    const limits = d.limits || {};
    const current = d.current || {};
    const max = num(limits.maxMonthlyUsageUsd) ?? num(limits.monthlyUsageLimitUsd) ?? num(d.monthlyUsageLimitUsd);
    const used = num(current.monthlyUsageUsd) ?? num(d.monthlyUsageUsd) ?? num(current.monthlyUsageUsds);
    return { max: max, used: used, cycle: d.monthlyUsageCycle || null };
  }

  async function fetchMe(key) {
    const body = await apifyFetch("/users/me", key);
    return (body && body.data) || body || {};
  }

  function setCreditState(stateName, payload) {
    const p = payload || {};
    if (stateName === "empty") {
      if (el.creditGauge) el.creditGauge.classList.remove("is-low");
      if (el.creditValue) el.creditValue.textContent = "키를 연결하면 보여요";
      if (el.creditBar) el.creditBar.style.width = "0%";
      if (el.creditGauge) el.creditGauge.setAttribute("aria-valuenow", "0");
      if (el.creditMeta) el.creditMeta.textContent = "API 키는 이 브라우저에만 저장되고, Apify로만 전송돼요.";
      return;
    }
    if (stateName === "loading") {
      if (el.creditValue) el.creditValue.textContent = "잔여 크레딧 확인 중…";
      if (el.creditMeta) el.creditMeta.textContent = "Apify 계정에서 한도 정보를 가져오고 있어요.";
      return;
    }
    if (stateName === "error") {
      if (el.creditValue) el.creditValue.textContent = "한도를 불러오지 못했어요";
      if (el.creditBar) el.creditBar.style.width = "0%";
      if (el.creditMeta) el.creditMeta.textContent = p.message || "키를 다시 확인하고 '새로고침'을 눌러 주세요.";
      return;
    }
    if (stateName === "ok") {
      const max = p.max, used = p.used;
      if (!Number.isFinite(max) || max <= 0) {
        if (el.creditValue) el.creditValue.textContent = "무료 크레딧 사용 중";
        if (el.creditBar) el.creditBar.style.width = "0%";
        if (el.creditMeta) el.creditMeta.textContent = "월 한도 정보가 없어 잔액을 계산할 수 없어요.";
        return;
      }
      const remain = Math.max(0, max - (Number.isFinite(used) ? used : 0));
      const pct = clamp((remain / max) * 100, 0, 100);
      if (el.creditValue) el.creditValue.textContent = "$" + remain.toFixed(2) + " 남음 / $" + max.toFixed(2);
      if (el.creditBar) el.creditBar.style.width = pct.toFixed(1) + "%";
      if (el.creditGauge) {
        el.creditGauge.classList.toggle("is-low", pct < 10);
      }
      if (el.creditGauge) {
        el.creditGauge.setAttribute("aria-valuenow", String(Math.round(pct)));
        el.creditGauge.setAttribute("aria-valuetext", "$" + remain.toFixed(2) + " 남음");
      }
      if (el.creditMeta) {
        const cycleEnd = p.cycle && p.cycle.endAt ? new Date(p.cycle.endAt) : null;
        el.creditMeta.textContent = cycleEnd && Number.isFinite(cycleEnd.getTime())
          ? "이번 주기 " + absDate(cycleEnd.toISOString()) + "까지 · 예상치예요."
          : "Apify 월 한도 기준 예상치예요.";
      }
    }
  }

  async function refreshCredit(opts) {
    const quiet = opts && opts.quiet;
    const key = getKey();
    if (!key) { setCreditState("empty"); return; }
    if (!quiet) setCreditState("loading");
    try {
      const limits = await fetchLimits(key);
      setCreditState("ok", limits);
      return limits;
    } catch (err) {
      if (err && err.name === "AbortError") return;
      setCreditState("error", { message: err && err.message ? err.message : "" });
      if (!quiet) toast("잔여 크레딧을 불러오지 못했어요.");
    }
  }

  /* ============================================================
     데모 데이터
     ============================================================ */
  function demoItems(platform) {
    const reels = [
      {
        platform: "reels", author: "oneroom.salim", followers: 31, views: 1191, likes: 56, comments: 83,
        duration: 22, postedAt: daysAgoISO(5, 20), url: "https://www.instagram.com/reel/DEMOOnr9sal/",
        caption: "9평 원룸, 첫 자취방 공개합니다\n다들 처음 자취 시작했을 때 어땠어? 살림살이 하나씩 고르는 게 이렇게 재밌는 줄 몰랐네요.\n#자취방 #원룸인테리어 #자취스타그램"
      },
      {
        platform: "reels", author: "jibbab.note", followers: 71, views: 630, likes: 42, comments: 4,
        duration: 17, postedAt: daysAgoISO(9, 12), url: "https://www.instagram.com/reel/DEMOjib2bab/",
        caption: "자취생 인생 최대 난제 = 매 끼니 메뉴 고르기\n냉장고 앞에서 5분째 고민 중이라면 이 영상 저장해 두세요."
      },
      {
        platform: "reels", author: "homecafe.daily", followers: 18400, views: 182000, likes: 9800, comments: 212,
        duration: 28, postedAt: daysAgoISO(20, 18), url: "https://www.instagram.com/reel/DEMOhomecafe/",
        caption: "1,000원으로 카페 라떼 만들기 ☕\n우유 데우는 온도 하나만 바꿔도 카페 맛이 나요. 자취방 홈카페 시작해 볼까요?"
      },
      {
        platform: "reels", author: "mukbang.min", followers: 3120, views: 24300, likes: 1240, comments: 96,
        duration: 41, postedAt: daysAgoISO(12, 13), url: "https://www.instagram.com/reel/DEMOmukbang/",
        caption: "냉장고 파먹기 3분 레시피\n남은 채소 반찬으로 만드는 초간단 볶음면, 장보기 전날에 딱이에요."
      },
      {
        platform: "reels", author: "ai.tool.zz", followers: 2050, views: 96400, likes: 5300, comments: 341,
        duration: 33, postedAt: daysAgoISO(3, 10), url: "https://www.instagram.com/reel/DEMOaitool/",
        caption: "이 AI로 릴스 30초 만에 뽑기\n대본만 넣으면 자막·컷·목소리까지. 무료로 쓸 수 있는 조합 알려드려요."
      }
    ];
    const youtube = [
      {
        platform: "youtube", author: "농구노트", followers: 312, views: 121000, likes: 4100, comments: 289,
        duration: 48, postedAt: daysAgoISO(6, 21), url: "https://www.youtube.com/shorts/DEMOhoop1",
        caption: "구독자 300명이 12만 뷰를 받은 이유\n첫 3초에 수비수를 세워 두고 '이 장면만 보세요'라고 말한 게 전부였습니다.\n#농구 #드릴 #쇼츠"
      },
      {
        platform: "youtube", author: "심판의 시선", followers: 1840, views: 210000, likes: 8600, comments: 512,
        duration: 59, postedAt: daysAgoISO(14, 19), url: "https://www.youtube.com/shorts/DEMOref2",
        caption: "농구 심판이 알려주는 트래블링 3초 판정\n이 장면, 다들 스텝이라고 생각하시죠? 규칙 원문으로 확인해 봅니다."
      },
      {
        platform: "youtube", author: "자취살림 장부", followers: 4200, views: 68000, likes: 2300, comments: 184,
        duration: 760, postedAt: daysAgoISO(25, 9), url: "https://www.youtube.com/watch?v=DEMOsalim",
        caption: "월 30만원 자취 살림 장부 공개\n고정비·식비·생활용품까지 3개월치를 그대로 보여드립니다. 줄인 항목 3개부터 보세요."
      },
      {
        platform: "youtube", author: "자동화하는 직장인", followers: 9100, views: 54000, likes: 2100, comments: 133,
        duration: 1085, postedAt: daysAgoISO(40, 8), url: "https://www.youtube.com/watch?v=DEMOauto",
        caption: "코딩 몰라도 자동화 만드는 법\n엑셀 정리부터 매일 아침 알림까지, 클릭만으로 만드는 3가지 예시를 따라 해 보세요."
      },
      {
        platform: "youtube", author: "홈트 10분", followers: 780, views: 41000, likes: 1980, comments: 61,
        duration: 570, postedAt: daysAgoISO(11, 7), url: "https://www.youtube.com/watch?v=DEMOhome",
        caption: "매일 10분 어깨·허리 루틴\n의자에 앉아 있는 시간이 긴 분들을 위한 스트레칭. 운동화 없이도 됩니다."
      }
    ];
    const threads = [
      {
        platform: "threads", author: "room.9pyeong", followers: 31, views: 1191, likes: 56, comments: 83,
        duration: null, postedAt: daysAgoISO(4, 22), url: "https://www.threads.com/@room.9pyeong/post/DEMOroom1",
        caption: "9평 원룸 내 첫 자취방, 첫 스레드\n다들 처음 자취 시작했을 때 어땠어? 하나씩 고르는 재미가 있네요."
      },
      {
        platform: "threads", author: "banji.log", followers: 2436, views: 7014, likes: 132, comments: 57,
        duration: null, postedAt: daysAgoISO(8, 15), url: "https://www.threads.com/@banji.log/post/DEMObanji",
        caption: "미국 8년 차 집밥 일상\n이번 주는 간단한 반찬 3개로 일주일 버티기. 장보기 리스트는 댓글에."
      },
      {
        platform: "threads", author: "money.salim", followers: 210, views: 3208, likes: 88, comments: 41,
        duration: null, postedAt: daysAgoISO(2, 9), url: "https://www.threads.com/@money.salim/post/DEMOmoney",
        caption: "월급 230만원 직장인, 6개월에 500만원 모은 방법\n줄인 건 딱 세 가지였습니다. 커피, 배달, 구독료."
      },
      {
        platform: "threads", author: "career.note", followers: 1120, views: 12400, likes: 320, comments: 74,
        duration: null, postedAt: daysAgoISO(18, 11), url: "https://www.threads.com/@career.note/post/DEMOcareer",
        caption: "부업으로 월 40만원, 현실적인 후기\n퇴근 후 2시간으로 할 수 있는 것과 없는 것을 나눠서 적어 봤어요."
      },
      {
        platform: "threads", author: "daily.habit", followers: 64, views: 980, likes: 22, comments: 12,
        duration: null, postedAt: daysAgoISO(1, 8), url: "https://www.threads.com/@daily.habit/post/DEMOhabit",
        caption: "아침 10분 루틴 3주째\n물 한 잔, 스트레칭, 오늘 할 일 3개 적기. 이 셋만 지켜도 하루가 달라지네요."
      }
    ];

    const raw = platform === "reels" ? reels : platform === "youtube" ? youtube : threads;
    return raw.map((r) => {
      const item = Object.assign({}, r, { key: r.url, demo: true, isDemo: true, keyword: "" });
      return finishItem(item);
    });
  }

  /* ============================================================
     정규화
     ============================================================ */
  function finishItem(item) {
    const views = num(item.views);
    const followers = num(item.followers);
    const comments = num(item.comments);
    const ratio = views !== null && followers !== null && followers > 0 ? views / followers : null;
    const commentRate = views !== null && views > 0 && comments !== null ? (comments / views) * 10000 : null;
    const caption = String(item.caption || "");
    return Object.assign(item, {
      views: views,
      followers: followers,
      likes: num(item.likes),
      comments: comments,
      viewsKnown: views !== null,
      ratio: ratio,
      commentRate: commentRate,
      hook: firstLine(caption),
      title: item.title || firstLine(caption),
      caption: caption,
      postedAt: item.postedAt || null,
      duration: item.duration === null || item.duration === undefined ? null : num(item.duration),
      url: safeUrl(item.url)
    });
  }

  function pick(obj, paths) {
    for (let i = 0; i < paths.length; i++) {
      const p = paths[i];
      let cur = obj;
      const parts = p.split(".");
      let ok = true;
      for (let j = 0; j < parts.length; j++) {
        if (cur === null || cur === undefined) { ok = false; break; }
        cur = cur[parts[j]];
      }
      if (ok && cur !== undefined && cur !== null && cur !== "") return cur;
    }
    return null;
  }

  function normalizeInstagram(it, ctx) {
    const author = String(pick(it, ["ownerUsername", "owner.username", "username"]) || "").replace(/^@/, "");
    const shortCode = pick(it, ["shortCode", "code"]);
    let url = pick(it, ["url", "postUrl"]);
    if (!url && shortCode) url = "https://www.instagram.com/reel/" + shortCode + "/";
    const views = num(pick(it, ["videoPlayCount", "videoViewCount", "igPlayCount", "playCount", "viewCount"]));
    if (views === null && String(pick(it, ["type", "productType"]) || "").toLowerCase().indexOf("video") < 0) {
      return null;
    }
    return finishItem({
      id: String(pick(it, ["id", "shortCode"]) || url || uid()),
      platform: "reels",
      author: author,
      followers: num(pick(it, [
        "followersCount", "ownerFollowersCount", "owner.followersCount", "author.followersCount",
        "authorFollowersCount", "ownerFollowers"
      ])),
      views: views,
      likes: num(pick(it, ["likesCount", "owner.likesCount"])),
      comments: num(pick(it, ["commentsCount", "comments"])),
      duration: num(pick(it, ["videoDuration", "duration"])),
      postedAt: toISO(pick(it, ["timestamp", "takenAt", "date"])),
      url: url,
      caption: pick(it, ["caption", "alt", "text"]) || "",
      thumb: safeUrl(pick(it, ["displayUrl", "thumbnailUrl", "ownerProfilePicUrl"])),
      keyword: ctx && ctx.keyword
    });
  }

  function normalizeYoutube(it, ctx) {
    const rawUrl = pick(it, ["url", "videoUrl", "input"]);
    let url = safeUrl(rawUrl) || "";
    const id = pick(it, ["id", "videoId"]);
    if ((!url || url.indexOf("youtube.com") < 0) && id) url = "https://www.youtube.com/watch?v=" + id;
    const title = String(pick(it, ["title", "name"]) || "").trim();
    const text = String(pick(it, ["text", "description"]) || "").trim();
    return finishItem({
      id: String(id || url || uid()),
      platform: "youtube",
      author: String(pick(it, ["channelName", "channelUsername", "channel.name", "author"]) || ""),
      followers: num(pick(it, ["numberOfSubscribers", "channelSubscribers", "subscriberCount", "channel.numberOfSubscribers"])),
      views: num(pick(it, ["viewCount", "views"])),
      likes: num(pick(it, ["likes", "likesCount"])),
      comments: num(pick(it, ["commentsCount", "comments"])),
      duration: parseDuration(pick(it, ["duration", "lengthSeconds"])),
      postedAt: toISO(pick(it, ["date", "publishedAt", "timestamp"])),
      url: url,
      caption: title + (text && text !== title ? "\n" + text : ""),
      thumb: safeUrl(pick(it, ["thumbnailUrl", "thumbnail", "thumbnails.0.url"])),
      keyword: ctx && ctx.keyword
    });
  }

  function normalizeThreads(it, ctx) {
    const author = String(pick(it, ["username", "authorUsername", "author.username", "user.username", "ownerUsername"]) || "").replace(/^@/, "");
    const rawText = pick(it, ["text", "caption", "body"]);
    const rawViews = num(pick(it, ["viewCount", "views", "playCount"]));
    if (!rawText && rawViews === null) return null;
    const shortcode = pick(it, ["code", "shortcode", "pk"]);
    let url = safeUrl(pick(it, ["url", "postUrl", "permalink"])) || (author && shortcode ? "https://www.threads.com/@" + author + "/post/" + shortcode : "");
    return finishItem({
      id: String(pick(it, ["id", "pk", "code"]) || url || uid()),
      platform: "threads",
      author: author,
      followers: num(pick(it, [
        "authorFollowerCount", "followerCount", "userFollowersCount", "author.followerCount",
        "authorFollowersCount", "ownerFollowersCount", "followersCount"
      ])),
      views: num(pick(it, ["viewCount", "views", "playCount"])),
      likes: num(pick(it, ["likeCount", "likes", "likesCount"])),
      comments: num(pick(it, ["replyCount", "repliesCount", "commentsCount", "replies"])),
      duration: null,
      postedAt: toISO(pick(it, ["takenAt", "createdAt", "timestamp", "postedAt"])),
      url: url,
      caption: pick(it, ["text", "caption", "body"]) || "",
      thumb: safeUrl(pick(it, ["thumbnailUrl", "imageUrl", "media.0.url"])),
      keyword: ctx && ctx.keyword
    });
  }

  function dedupe(items) {
    const seen = new Set();
    const out = [];
    items.forEach((it) => {
      if (!it) return;
      const key = it.url || it.platform + ":" + it.author + ":" + it.id;
      if (seen.has(key)) return;
      seen.add(key);
      it.key = key;
      out.push(it);
    });
    return out;
  }

  /* ============================================================
     검색 실행
     ============================================================ */
  function toHandles(list) {
    return list.map((s) => String(s).replace(/^@+/, "").trim()).filter(Boolean);
  }

  function youtubeChannelUrl(v) {
    const s = String(v).trim();
    if (/^https?:\/\//i.test(s)) return s;
    if (/^@/.test(s)) return "https://www.youtube.com/" + s;
    if (/^(UC[\w-]{20,})$/i.test(s)) return "https://www.youtube.com/channel/" + s;
    return "https://www.youtube.com/@" + s.replace(/^@+/, "");
  }

  function instagramProfileUrl(v) {
    const s = String(v).trim();
    if (/^https?:\/\//i.test(s)) return s;
    return "https://www.instagram.com/" + s.replace(/^@+/, "").replace(/\/+$/, "") + "/";
  }

  function dateFilterFor(days) {
    if (days === 7) return "week";
    if (days === 30) return "month";
    return null;
  }

  async function searchLive(form, signal) {
    const key = getKey();
    const actor = actorFor(form);
    const kws = form.keywords;
    let items = [];
    let usedActor = actor;
    let warning = "";

    if (form.platform === "reels") {
      if (form.mode === "account") {
        const input = {
          resultsType: "reels",
          directUrls: toHandles(kws).map(instagramProfileUrl),
          resultsLimit: form.limit
        };
        const raw = await runActor("apify~instagram-scraper", input, key, signal);
        items = raw.map((it) => normalizeInstagram(it, {})).filter(Boolean);
      } else {
        const input = {
          hashtags: kws.map((k) => (form.mode === "hashtag" ? k.replace(/^#/, "") : k)),
          keywordSearch: form.mode === "keyword",
          resultsType: "reels",
          resultsLimit: form.limit
        };
        const raw = await runActor("apify~instagram-hashtag-scraper", input, key, signal);
        items = raw.map((it) => normalizeInstagram(it, {})).filter(Boolean);
        items = dedupe(items);
        if (form.enrich) {
          try {
            items = await enrichInstagramFollowers(items, key, signal, (done, total) => {
              setLoadingText("팔로워 수 확인 중… (" + done + "/" + total + " 계정)");
            }, enrichChoice(form));
          } catch (e) {
            if (e && e.name === "AbortError") throw e;
            warning = "팔로워 수 보강은 실패했어요. 배수는 계정 모드에서 확인할 수 있어요.";
          }
        }
      }
    } else if (form.platform === "youtube") {
      if (form.mode === "channel") {
        const input = {
          startUrls: kws.map((k) => ({ url: youtubeChannelUrl(k) })),
          maxResults: form.limit,
          maxResultsShorts: 0,
          maxResultStreams: 0,
          sortVideosBy: "POPULAR"
        };
        const raw = await runActor("streamers~youtube-scraper", input, key, signal);
        items = raw.map((it) => normalizeYoutube(it, {})).filter(Boolean);
      } else {
        const input = {
          searchQueries: kws,
          maxResults: form.mode === "longform" ? form.limit : 0,
          maxResultsShorts: form.mode === "shorts" ? form.limit : 0,
          maxResultStreams: 0,
          sortingOrder: "relevance"
        };
        const df = dateFilterFor(form.days);
        if (df) input.dateFilter = df;
        const raw = await runActor("streamers~youtube-scraper", input, key, signal);
        items = raw.map((it) => normalizeYoutube(it, {})).filter(Boolean);
        if (form.mode === "shorts") {
          items = items.filter((it) => /shorts/i.test(it.url) || (it.duration !== null && it.duration <= 65));
        } else {
          items = items.filter((it) => !/shorts/i.test(it.url));
        }
      }
    } else if (form.platform === "threads") {
      const primary = getThreadsActor();
      const candidates = primary === THREADS_FALLBACK ? [primary] : [primary, THREADS_FALLBACK];
      let lastErr = null;
      for (let i = 0; i < candidates.length; i++) {
        const a = candidates[i];
        try {
          let raw;
          if (form.mode === "account") {
            raw = await runActor(a, {
              usernames: toHandles(kws),
              profileContent: ["profile", "posts"],
              maxItemsPerInput: form.limit,
              includeViewCounts: true,
              includeAuthorDetails: true
            }, key, signal);
          } else {
            const input = {
              searchQueries: kws,
              searchType: "posts",
              maxItemsPerInput: form.limit,
              sort: "top",
              onlyMatchingPosts: true,
              includeViewCounts: true,
              includeAuthorDetails: true,
              searchLanguage: form.region === "kr" ? "ko" : form.region === "global" ? "en" : "any"
            };
            if (form.days > 0) input.postedAfter = form.days + " days";
            raw = await runActor(a, input, key, signal);
          }
          items = raw.map((it) => normalizeThreads(it, {})).filter(Boolean);
          usedActor = a;
          if (a !== primary) warning = "기본 스레드 수집기(" + primary.replace("~", "/") + ")를 찾을 수 없어 " + a.replace("~", "/") + "로 수집했어요.";
          lastErr = null;
          break;
        } catch (e) {
          if (e && e.name === "AbortError") throw e;
          lastErr = e;
          if (!(e instanceof ApiError) || (e.status !== 404 && e.status !== 400)) break;
        }
      }
      if (lastErr) throw lastErr;
    }

    items = dedupe(items.filter(Boolean));
    return { items, usedActor, warning };
  }

  /* 팔로워가 빈 작성자를 '조회수 높은 영상' 순서로 최대 maxCount명 보강한다.
     maxCount가 0이면 결과에 나온 계정 전부를 조회한다.
     (앞쪽 N계정만 채우면 뒤쪽 고조회수 영상의 배수가 비어 필터에서 조용히 빠졌다.) */
  async function enrichInstagramFollowers(items, key, signal, onProgress, maxCount) {
    const viewOf = (it) => (it.views === null || it.views === undefined ? -1 : Number(it.views));
    const ranked = items.slice().sort((a, b) => viewOf(b) - viewOf(a));
    const owners = [];
    const seen = new Set();
    ranked.forEach((it) => {
      if (it.followers !== null && it.followers !== undefined) return;
      const a = String(it.author || "").replace(/^@/, "");
      if (!a || seen.has(a.toLowerCase())) return;
      seen.add(a.toLowerCase());
      owners.push(a);
    });
    const cap = Number.isFinite(Number(maxCount)) ? Number(maxCount) : ENRICH_MAX_DEFAULT;
    const targets = cap > 0 ? owners.slice(0, cap) : owners;
    if (!targets.length) return items;

    const collected = [];
    const chunkSize = 10;
    for (let i = 0; i < targets.length; i += chunkSize) {
      const chunk = targets.slice(i, i + chunkSize);
      const raw = await runActor("apify~instagram-scraper", {
        resultsType: "details",
        directUrls: chunk.map(instagramProfileUrl),
        resultsLimit: 1
      }, key, signal);
      raw.forEach((r) => collected.push(r));
      if (onProgress) onProgress(Math.min(i + chunk.length, targets.length), targets.length);
    }

    const map = new Map();
    collected.forEach((r) => {
      const name = String(pick(r, ["username", "ownerUsername", "user.username", "handle"]) || "").replace(/^@/, "").toLowerCase();
      const f = num(pick(r, ["followersCount", "followers", "edge_followed_by.count"]));
      if (name && f !== null) map.set(name, f);
    });
    if (!map.size) return items;

    return items.map((it) => {
      if (it.followers !== null && it.followers !== undefined) return it;
      const f = map.get(String(it.author || "").replace(/^@/, "").toLowerCase());
      if (f === undefined) return it;
      return finishItem(Object.assign({}, it, { followers: f }));
    });
  }

  function setLoadingText(text) {
    loadingBase = text;
    if (el.loadingText) el.loadingText.textContent = text;
  }

  function showLoading(title, text, live) {
    state.loading = true;
    if (el.loadingPanel) el.loadingPanel.hidden = false;
    if (el.emptyState) el.emptyState.hidden = true;
    if (el.filterEmpty) el.filterEmpty.hidden = true;
    if (el.tableWrap) el.tableWrap.hidden = true;
    if (el.resultsCards) el.resultsCards.hidden = true;
    if (el.resultsFoot) el.resultsFoot.hidden = true;
    if (el.cachePill) el.cachePill.hidden = true;
    if (el.unknownRatioPill) el.unknownRatioPill.hidden = true;
    if (el.loadingTitle) el.loadingTitle.textContent = title;
    setLoadingText(text);
    // 중지 안내는 실제 Apify 작업이 걸린 검색에서만 (예시는 과금 없음)
    if (el.cancelNote) el.cancelNote.hidden = !live;
    if (el.cancelBtn) el.cancelBtn.hidden = !live;
    if (el.searchBtn) el.searchBtn.disabled = true;
    if (el.demoBtn) el.demoBtn.disabled = true;
    startElapsed();
    const r = el.loadingPanel.getBoundingClientRect();
    if (r.top > window.innerHeight - 60 || r.bottom < 80) {
      el.loadingPanel.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  let elapsedTimer = 0;
  let elapsedStart = 0;
  let loadingBase = "";
  function startElapsed() {
    clearInterval(elapsedTimer);
    elapsedStart = Date.now();
    elapsedTimer = setInterval(() => {
      if (!state.loading) return;
      const sec = Math.floor((Date.now() - elapsedStart) / 1000);
      if (el.loadingTitle) el.loadingTitle.textContent = "레퍼런스를 모으는 중… " + sec + "초";
      if (el.loadingText) el.loadingText.textContent = loadingBase;
    }, 1000);
  }

  function hideLoading() {
    state.loading = false;
    clearInterval(elapsedTimer);
    if (el.loadingPanel) el.loadingPanel.hidden = true;
    if (el.searchBtn) el.searchBtn.disabled = false;
    if (el.demoBtn) el.demoBtn.disabled = false;
    if (el.cancelBtn) el.cancelBtn.disabled = false;
    // 로딩 중 숨겼던 기존 결과/빈 상태를 되돌린다 (실패·중지 시에도 화면이 비지 않게)
    if (el.resultsSection) renderResults();
  }

  async function onSearch(ev) {
    if (ev) ev.preventDefault();
    if (state.loading) return;
    const form = readForm();
    if (!form.keywords.length) {
      setStatus("error", "검색어가 비어 있어요", isAccountMode() ? "@handle을 한 개 이상 넣어 주세요." : "키워드를 한 개 이상 넣어 주세요.");
      if (el.keywords) el.keywords.focus();
      return;
    }
    if (isAccountMode() && form.keywords.some((k) => /\s/.test(k))) {
      setStatus("error", "계정 아이디를 확인해 주세요",
        "\"" + form.keywords.find((k) => /\s/.test(k)) + "\"에 공백이 있어요. 아이디는 @handle 하나로, 여러 개는 쉼표(,)로 구분해 주세요.");
      if (el.keywords) el.keywords.focus();
      return;
    }
    if (!getKey()) {
      openKeyModal("실시간 수집에는 Apify API 키가 필요해요. 키 없이 예시로 먼저 둘러볼 수도 있어요.");
      return;
    }

    const est = estimate(form);
    const creditTxt = el.creditValue ? el.creditValue.textContent : "";
    const remainMatch = creditTxt.match(/\$([\d.]+)\s*남음/);
    if (remainMatch) {
      const remain = Number(remainMatch[1]);
      if (Number.isFinite(remain) && est.total > remain) {
        setStatus("error", "잔여 크레딧보다 예상 비용이 커요",
          "이번 검색 예상 " + money(est.total) + " · 남은 크레딧 $" + remain.toFixed(2) +
          ". 검색어나 가져올 수를 줄여 주세요.");
        return;
      }
    }

    clearStatus();
    syncUrl();
    showLoading("레퍼런스를 모으는 중…", form.platform === "reels" ? "릴스를 수집하고 있어요. 보통 20~60초 걸려요." : "Apify에서 데이터를 가져오고 있어요. 보통 20~60초 걸려요.", true);
    setLoadingText("수집기: " + est.actor.replace("~", "/") + " · 예상 " + money(est.total));

    const controller = new AbortController();
    state.abort = controller;
    try {
      const res = await searchLive(form, controller.signal);
      let items = res.items;
      items = filterByDays(items, form.days);
      state.results = items;
      state.source = "live";
      state.cached = false;
      state.lastMeta = {
        actor: res.usedActor,
        warning: res.warning,
        at: new Date().toISOString(),
        form: form
      };
      saveLastResult(form, items);
      syncUrl();
      hideLoading();
      applyView();
      addHistory(form, items.length, "live", items);
      if (!items.length) {
        setStatus("info", "조건에 맞는 결과가 없어요", "기간을 늘리거나 검색어를 바꿔 보세요. (배수 필터를 '전체'로 두면 더 많이 보여요.)");
      } else if (res.warning) {
        setStatus("info", "참고", res.warning);
      }
      refreshCredit({ quiet: true });
    } catch (err) {
      if (err && (err.name === "AbortError" || controller.signal.aborted)) {
        setStatus("info", "검색을 중지했어요",
          "다시 찾으려면 같은 조건으로 검색 버튼을 눌러 주세요. 화면 대기만 멈췄고, Apify에서 이미 시작된 작업은 소액 과금될 수 있어요.");
      } else {
        handleSearchError(err);
      }
    } finally {
      hideLoading();
      state.abort = null;
    }
  }

  function handleSearchError(err) {
    const status = err && err.status;
    const msg = err && err.message ? err.message : "알 수 없는 오류가 발생했어요.";
    if (status === 401) {
      setStatus("error", "API 키를 확인해 주세요", msg, "API 키 설정", () => openKeyModal());
    } else if (status === 402) {
      setStatus("error", "Apify 크레딧이 부족해요", msg, "Apify 요금 보기", () => window.open("https://apify.com/pricing", "_blank", "noopener"));
    } else if (status === 404 && state.platform === "threads") {
      setStatus("error", "스레드 수집기를 찾지 못했어요", msg + " 고급 설정에서 다른 액터 ID를 넣어 보세요.", "설정 열기", () => openKeyModal());
    } else if (!navigator.onLine) {
      setStatus("error", "인터넷에 연결되어 있지 않아요", "연결을 확인하고 다시 시도해 주세요.");
    } else if (err instanceof TypeError) {
      setStatus("error", "요청이 막혔어요", "네트워크나 브라우저 확장 프로그램이 api.apify.com 요청을 막았을 수 있어요. 잠시 후 다시 시도해 주세요.");
    } else {
      setStatus("error", "검색을 마치지 못했어요", msg);
    }
  }

  function filterByDays(items, days) {
    if (!days) return items;
    const cutoff = Date.now() - days * DAY;
    return items.filter((it) => {
      if (!it.postedAt) return true;
      const t = new Date(it.postedAt).getTime();
      return !Number.isFinite(t) || t >= cutoff;
    });
  }

  async function onDemo(ev) {
    if (ev) ev.preventDefault();
    if (state.loading) return;
    clearStatus();
    showLoading("예시 레퍼런스를 불러오는 중…", "키 없이도 정렬·필터·복사·CSV를 써볼 수 있어요. (저장·원본 열기는 실시간 검색에서만)", false);
    await new Promise((r) => setTimeout(r, 380));
    const form = readForm();
    state.results = demoItems(state.platform);
    state.source = "demo";
    state.cached = false;
    state.lastMeta = { actor: "demo", at: new Date().toISOString(), form: form };
    hideLoading();
    applyView();
    // 예시는 검색 기록에 남기지 않는다 (기록·보관함 오염 방지)
    if (el.resultsSection) el.resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ============================================================
     보기 · 정렬 · 필터
     ============================================================ */
  function applyView() {
    let items = state.results.slice();
    if (state.excludeSmall) {
      items = items.filter((it) => !isSmallSample(it));
    }
    if (state.minRatio > 0) {
      items = items.filter((it) => it.ratio !== null && it.ratio >= state.minRatio);
    }
    const s = state.sort;
    items.sort((a, b) => {
      if (s === "recent") {
        const ta = a.postedAt ? new Date(a.postedAt).getTime() : 0;
        const tb = b.postedAt ? new Date(b.postedAt).getTime() : 0;
        return tb - ta;
      }
      const get = s === "ratio" ? (x) => x.ratio
        : s === "views" ? (x) => x.views
        : s === "likes" ? (x) => x.likes
        : (x) => x.commentRate;
      const va = get(a), vb = get(b);
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;
      return vb - va;
    });
    state.view = items;
    renderResults();
    updateEstimate();
  }

  function unknownRatioCount() {
    return state.results.filter((it) => it.ratio === null || it.ratio === undefined).length;
  }

  function renderResults() {
    const items = state.view;
    const hasAny = state.results.length > 0;
    const filtered = state.minRatio > 0 || state.excludeSmall;
    if (el.resultCount) {
      const total = state.results.length;
      el.resultCount.textContent = filtered
        ? items.length + " / " + total + "개"
        : total + "개";
    }
    if (el.sourcePill) {
      el.sourcePill.hidden = !state.source;
      el.sourcePill.textContent = state.source === "demo" ? "예시 데이터" : "Apify 실시간";
      el.sourcePill.classList.toggle("is-live", state.source === "live");
    }
    // 저장된(캐시) 결과 안내 — 새로고침해도 크레딧이 날아가지 않았다는 표시
    if (el.cachePill) {
      const showCache = !!state.cached && state.source === "live" && hasAny;
      el.cachePill.hidden = !showCache;
      if (showCache) {
        el.cachePill.textContent = cacheNoteText();
        el.cachePill.title = "이 브라우저에 저장된 마지막 실제 검색 결과예요. 새로고침해도 유지되고, 다시 검색하면 새로 받아요.";
      }
    }
    // 팔로워를 확인하지 못해 배수가 ‘—’인 항목 수 (배율 필터에서 빠짐)
    if (el.unknownRatioPill) {
      const unknown = hasAny ? unknownRatioCount() : 0;
      el.unknownRatioPill.hidden = unknown === 0;
      el.unknownRatioPill.textContent = "배수 미확인 " + unknown + "개";
      el.unknownRatioPill.title = "팔로워를 확인하지 못해 배수가 ‘—’인 항목이에요. 배율 필터에서는 빠집니다." +
        (state.platform === "reels" ? " 팔로워 수까지 확인하기를 켜면 채워져요." : "");
    }
    const filteredOut = hasAny && !items.length;
    if (el.emptyState) el.emptyState.hidden = hasAny;
    if (el.filterEmpty) el.filterEmpty.hidden = !filteredOut;
    if (el.filterEmptyCount) el.filterEmptyCount.textContent = String(state.results.length);
    if (el.filterEmptyCountSmall) el.filterEmptyCountSmall.textContent = String(state.results.length);
    if (el.filterEmptyTitle) {
      el.filterEmptyTitle.textContent = state.minRatio > 0
        ? "이 배율에는 걸리는 레퍼런스가 없어요."
        : "소표본을 빼면 남는 레퍼런스가 없어요.";
    }
    if (el.filterEmptyRatio) el.filterEmptyRatio.hidden = !(state.minRatio > 0);
    if (el.filterEmptySmall) el.filterEmptySmall.hidden = !state.excludeSmall;
    if (el.tableWrap) el.tableWrap.hidden = !items.length;
    if (el.resultsCards) el.resultsCards.hidden = !items.length;

    if (el.resultsBody) el.resultsBody.innerHTML = items.map(tableRow).join("");
    if (el.resultsCards) el.resultsCards.innerHTML = items.map(cardItem).join("");
    decorateThumbs();

    if (el.resultsFoot) {
      const parts = [];
      if (state.source === "demo") {
        parts.push("예시 데이터예요. 실제 게시물·수치가 아닙니다.");
        parts.push("저장·원본 열기는 실시간 검색에서만 돼요");
      } else if (state.source === "live" && state.lastMeta) {
        parts.push(state.lastMeta.actor.replace("~", "/"));
        if (state.lastMeta.at) parts.push(new Date(state.lastMeta.at).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }));
        if (state.cached) parts.push("저장된 결과");
      }
      if (state.minRatio > 0) parts.push("최소 " + state.minRatio + "배 필터 적용");
      if (state.excludeSmall) parts.push("소표본(조회 3,000 미만) 제외");
      if (state.minRatio > 0 && unknownRatioCount() > 0) {
        parts.push("배수 미확인 " + unknownRatioCount() + "개는 배율 필터에서 빠져요");
      }
      if (items.length !== state.results.length) parts.push("전체 " + state.results.length + "개 중 " + items.length + "개");
      el.resultsFoot.textContent = parts.join(" · ");
      el.resultsFoot.hidden = !parts.length || !hasAny;
    }
  }

  function platformIcon(platform) {
    return PLATFORMS[platform] ? PLATFORMS[platform].icon : "i-basketball";
  }

  function ratioHTML(item) {
    if (item.ratio === null || item.ratio === undefined) {
      return '<span class="ratio-badge is-muted" title="팔로워 수를 가져오지 못했어요">—</span>';
    }
    const r = fmtRatio(item.ratio);
    return '<span class="ratio-badge" title="조회수 ÷ 팔로워"><small>×</small>' + esc(r) + "</span>";
  }

  /* 조회수 3,000 미만은 소표본 — 만뷰당 댓글이 커 보여도 강조하지 않는다. */
  function isSmallSample(item) {
    return item.views !== null && item.views !== undefined && item.views < SMALL_SAMPLE_VIEWS;
  }

  function commentRateHTML(item) {
    const has = item.commentRate !== null && item.commentRate !== undefined;
    const small = has && isSmallSample(item);
    const hot = has && !small && item.commentRate >= 20;
    const cls = "comment-rate" + (hot ? " hot" : "") + (small ? " is-small" : "");
    const tip = small ? "소표본: 조회수 3,000 미만이라 만뷰당 댓글이 과장될 수 있어요" : (hot ? "반응이 많은 편이에요 (댓글 ÷ 조회수 × 10,000)" : "");
    return '<span class="' + cls + '"' + (tip ? ' title="' + esc(tip) + '"' : "") + ">" + esc(fmtCommentRate(item.commentRate)) + "</span>";
  }

  function thumbHTML(item) {
    const icon = '<svg aria-hidden="true"><use href="#' + platformIcon(item.platform) + '"></use></svg>';
    if (item.thumb) {
      return '<span class="thumb" data-thumb><img src="' + esc(item.thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' + icon + "</span>";
    }
    return '<span class="thumb is-empty">' + icon + "</span>";
  }

  function metaHTML(item) {
    return '<div class="meta-row">' +
      '<span class="author">@' + esc(item.author || "unknown") + "</span>" +
      '<span class="plat-mini"><svg aria-hidden="true"><use href="#' + platformIcon(item.platform) + '"></use></svg>' + esc(PLATFORMS[item.platform].short) + "</span>" +
      (item.followers !== null ? '<span class="meta-dim">팔로워 ' + esc(fmtCount(item.followers)) + "</span>" : "") +
      "</div>";
  }

  function footnote(item) {
    const bits = [];
    if (item.duration) bits.push(fmtDuration(item.duration));
    bits.push(relDate(item.postedAt));
    return bits.join(" · ");
  }

  function captionBody(item) {
    const lines = String(item.caption || "").split("\n").map((s) => s.trim()).filter(Boolean);
    if (lines.length < 2) return "";
    return lines.slice(1).join(" ");
  }

  function tableRow(item) {
    const key = esc(item.key);
    const saved = isArchived(item.key);
    const url = item.url;
    return "<tr data-key=\"" + key + "\">" +
      '<td><div class="content-cell">' + thumbHTML(item) +
        '<div class="content-main">' +
          '<p class="hook" title="' + esc(item.hook) + '">' + esc(item.hook || "(캡션 없음)") + "</p>" +
          metaHTML(item) +
        "</div></div></td>" +
      '<td class="num">' + ratioHTML(item) + "</td>" +
      '<td class="num"><span class="num-main">' + esc(fmtCount(item.views)) + "</span></td>" +
      '<td class="num"><span class="num-main">' + esc(fmtCount(item.likes)) + "</span></td>" +
      '<td class="num"><span class="num-main">' + esc(fmtCount(item.comments)) + "</span></td>" +
      '<td class="num">' + commentRateHTML(item) + "</td>" +
      '<td class="num date-cell">' + esc(fmtDuration(item.duration)) + "</td>" +
      '<td class="num date-cell" title="' + esc(absDate(item.postedAt)) + '">' + esc(relDate(item.postedAt)) + "</td>" +
      '<td><div class="row-actions">' +
        actionButtons(item, saved, url) +
      "</div></td></tr>";
  }

  function cardItem(item) {
    const saved = isArchived(item.key);
    const url = item.url;
    return '<article class="ref-card" data-key="' + esc(item.key) + '">' +
      '<div class="ref-card-top">' +
        '<div class="ref-card-author">' +
          '<span class="avatar">' + (item.thumb ? '<img src="' + esc(item.thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer" data-thumb>' : esc(initials(item.author))) + "</span>" +
          "<div><b>@" + esc(item.author || "unknown") + "</b><span>" + esc(PLATFORMS[item.platform].label) + " · 팔로워 " + esc(fmtCount(item.followers)) + "</span></div>" +
        "</div>" + ratioHTML(item) +
      "</div>" +
      '<p class="hook">' + esc(item.hook || "(캡션 없음)") + "</p>" +
      '<dl class="metric-grid">' +
        "<div><dt>조회수</dt><dd>" + esc(fmtCount(item.views)) + "</dd></div>" +
        "<div><dt>좋아요</dt><dd>" + esc(fmtCount(item.likes)) + "</dd></div>" +
        "<div><dt>댓글</dt><dd>" + esc(fmtCount(item.comments)) + "</dd></div>" +
        "<div><dt>만뷰당 댓글</dt><dd>" + commentRateHTML(item) + "</dd></div>" +
      "</dl>" +
      (captionBody(item) ? '<p class="caption-line">' + esc(captionBody(item)) + "</p>" : "") +
      '<div class="ref-card-foot">' +
        '<span class="date-cell">' + esc(footnote(item)) + "</span>" +
        '<div class="card-actions">' + actionButtons(item, saved, url) + "</div>" +
      "</div></article>";
  }

  function actionButtons(item, saved, url) {
    const demo = !!item.isDemo;
    const lockTip = "예시 데이터는 저장·원본 열기가 안 돼요";
    const openBtn = demo
      ? '<button class="act-btn is-locked" type="button" data-act="demo-block" data-key="' + esc(item.key) + '" data-tip="' + lockTip + '" aria-label="예시 데이터 - 원본 열기 불가" title="' + lockTip + '" aria-disabled="true"><svg><use href="#i-open"></use></svg></button>'
      : (url ? '<a class="act-btn" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" data-tip="원본 열기" aria-label="원본 열기"><svg><use href="#i-open"></use></svg></a>' : "");
    const saveBtn = demo
      ? '<button class="act-btn is-locked" type="button" data-act="demo-block" data-key="' + esc(item.key) + '" data-tip="' + lockTip + '" aria-label="예시 데이터 - 보관함 저장 불가" title="' + lockTip + '" aria-disabled="true"><svg><use href="#i-bookmark"></use></svg></button>'
      : '<button class="act-btn' + (saved ? " is-saved" : "") + '" type="button" data-act="save" data-key="' + esc(item.key) + '" data-tip="' + (saved ? "보관함에서 빼기" : "보관함에 저장") + '" aria-label="' + (saved ? "보관함에서 빼기" : "보관함에 저장") + '" aria-pressed="' + saved + '"><svg><use href="#' + (saved ? "i-bookmark-fill" : "i-bookmark") + '"></use></svg></button>';
    return '<button class="act-btn" type="button" data-act="copy-hook" data-key="' + esc(item.key) + '" data-tip="훅 복사" aria-label="첫 줄 훅 복사"><svg><use href="#i-copy"></use></svg></button>' +
      '<button class="act-btn" type="button" data-act="copy-summary" data-key="' + esc(item.key) + '" data-tip="요약 복사" aria-label="요약 복사"><svg><use href="#i-clipboard"></use></svg></button>' +
      openBtn + saveBtn;
  }

  function decorateThumbs() {
    $$("[data-thumb]").forEach((img) => {
      if (img.tagName !== "IMG") return;
      img.addEventListener("error", function () {
        const wrap = img.closest(".thumb") || img.closest(".avatar");
        if (wrap) {
          wrap.innerHTML = '<svg aria-hidden="true"><use href="#' + platformIcon(state.platform) + '"></use></svg>';
        } else {
          img.remove();
        }
      }, { once: true });
    });
  }

  function findItem(key) {
    const inResults = state.results.find((it) => it.key === key);
    if (inResults) return inResults;
    const inArchive = archiveItems().find((a) => a.item && a.item.key === key);
    return inArchive && inArchive.item ? inArchive.item : null;
  }

  function summaryText(item) {
    const lines = [];
    lines.push("[" + PLATFORMS[item.platform].label + "] @" + (item.author || "unknown") +
      (item.ratio !== null ? " · " + fmtRatio(item.ratio) + "배" : ""));
    if (item.views !== null) {
      lines.push("조회 " + fmtCount(item.views) +
        (item.followers !== null ? " / 팔로워 " + fmtCount(item.followers) : "") +
        (item.comments !== null ? " · 댓글 " + fmtCount(item.comments) : ""));
    }
    if (item.hook) lines.push('"' + item.hook + '"');
    if (item.url) lines.push(item.url);
    return lines.join("\n");
  }

  async function handleAction(act, key) {
    if (act === "demo-block") {
      toast("예시 데이터는 저장·원본 열기가 안 돼요");
      return;
    }
    const item = findItem(key);
    if (!item) return;
    if (item.isDemo && act === "save") {
      toast("예시 데이터는 저장·원본 열기가 안 돼요");
      return;
    }
    if (act === "copy-hook") {
      const ok = await copyText(item.hook || item.caption || "");
      toast(ok ? "첫 줄 훅을 복사했어요." : "복사하지 못했어요. 길게 눌러 직접 복사해 주세요.");
    } else if (act === "copy-summary") {
      const ok = await copyText(summaryText(item));
      toast(ok ? "요약을 복사했어요." : "복사하지 못했어요.");
    } else if (act === "save") {
      toggleArchive(item);
    }
  }

  /* ============================================================
     기록 · 보관함 · CSV
     ============================================================ */
  /* 기록마다 남기는 경량 스냅숏 — 표시에 쓰는 필드만 추리고 캡션은 220자까지.
     API 키·폼 원본은 절대 넣지 않는다. */
  function snapshotItem(item) {
    const out = {
      id: item.id ? String(item.id) : "",
      platform: item.platform,
      author: item.author || "",
      followers: item.followers === undefined ? null : item.followers,
      views: item.views === undefined ? null : item.views,
      likes: item.likes === undefined ? null : item.likes,
      comments: item.comments === undefined ? null : item.comments,
      duration: item.duration === undefined ? null : item.duration,
      postedAt: item.postedAt || null,
      url: item.url || "",
      caption: String(item.caption || "").slice(0, SNAPSHOT_CAPTION_MAX),
      keyword: item.keyword || ""
    };
    if (item.thumb && String(item.thumb).length < 300) out.thumb = item.thumb;
    return out;
  }

  function historyBytes(list) {
    try { return JSON.stringify(list).length * 2; } catch (e) { return Infinity; }
  }

  /* 가장 오래된 기록의 결과 스냅숏만 비우고 조건은 남긴다 (결과 만료). */
  function expireOldestSnapshot(list) {
    for (let i = list.length - 1; i >= 0; i--) {
      const h = list[i];
      if (h && Array.isArray(h.items) && h.items.length) {
        h.items = null;
        h.expired = true;
        return true;
      }
    }
    return false;
  }

  /* 용량 상한·QuotaExceededError에서도 기존 기록을 날리지 않고 저장한다. */
  function saveHistory(list) {
    const arr = list.slice(0, HISTORY_MAX).map((h) => Object.assign({}, h));
    while (arr.length && historyBytes(arr) > HISTORY_BUDGET_BYTES && expireOldestSnapshot(arr)) {
      /* 오래된 스냅숏을 비우고 다시 계산한다 */
    }
    let ok = ls.set(STORE.history, arr);
    while (!ok && expireOldestSnapshot(arr)) ok = ls.set(STORE.history, arr);
    if (!ok) {
      // 스냅숏을 다 비워도 안 되면 조건 기록만이라도 남긴다.
      const bare = arr.map((h) => Object.assign({}, h, {
        items: null,
        expired: Array.isArray(h.items) && h.items.length ? true : h.expired
      }));
      ok = ls.set(STORE.history, bare);
    }
    return ok;
  }

  function addHistory(form, count, source, items) {
    const list = historyItems();
    const entry = {
      id: uid(),
      at: new Date().toISOString(),
      platform: form.platform,
      mode: form.mode,
      region: form.region,
      keywords: form.keywords,
      days: form.days,
      limit: form.limit,
      enrich: form.enrich,
      enrichMax: enrichChoice(form),
      count: count,
      source: source
    };
    // 실제 결과만 스냅숏으로 남긴다 (예시 데이터는 addHistory 호출 자체가 없다).
    if (Array.isArray(items) && items.length) {
      entry.items = items.map(snapshotItem);
      entry.expired = false;
    }
    const key = form.platform + "|" + form.mode + "|" + form.keywords.join(",") + "|" + form.days + "|" + form.limit + "|" + source;
    const filtered = list.filter((h) => (h.platform + "|" + h.mode + "|" + (h.keywords || []).join(",") + "|" + h.days + "|" + h.limit + "|" + h.source) !== key);
    filtered.unshift(entry);
    saveHistory(filtered);
    renderHistory();
  }

  function historyItems() {
    const list = ls.get(STORE.history, []);
    return Array.isArray(list) ? list : [];
  }

  /* 예전 버전에서 "예시 보기"가 남긴 기록·보관함을 한 번 정리한다. */
  function purgeDemoEntries() {
    const hist = historyItems();
    const keptHist = hist.filter((h) => h && h.source !== "demo");
    if (keptHist.length !== hist.length) ls.set(STORE.history, keptHist);
    const arch = archiveItems();
    const keptArch = arch.filter((a) => a && a.item && !a.item.isDemo && !a.item.demo);
    if (keptArch.length !== arch.length) ls.set(STORE.archive, keptArch);
    const cache = ls.get(STORE.lastResult, null);
    if (cache && Array.isArray(cache.items) && cache.items.some((it) => it && (it.isDemo || it.demo))) {
      ls.del(STORE.lastResult);
    }
  }

  function renderHistory() {
    const list = historyItems();
    if (el.historyCount) el.historyCount.textContent = String(list.length);
    if (el.historyEmpty) el.historyEmpty.hidden = list.length > 0;
    if (!el.historyList) return;
    el.historyList.innerHTML = list.map((h) => {
      const plat = PLATFORMS[h.platform] || PLATFORMS.reels;
      const modeLabel = (MODES[h.platform] || []).find((m) => m.id === h.mode) ? (MODES[h.platform].find((m) => m.id === h.mode).label) : h.mode;
      const when = new Date(h.at);
      const kwText = (h.keywords || []).join(", ") || (h.source === "demo" ? "예시 둘러보기" : "(검색어 없음)");
      const hasSnap = Array.isArray(h.items) && h.items.length > 0;
      const badge = hasSnap
        ? '<em class="hist-badge is-saved" title="클릭하면 그 때 결과를 크레딧 0원으로 불러와요">결과 저장됨</em>'
        : (h.expired ? '<em class="hist-badge is-expired" title="저장 공간이 차서 결과는 비웠어요. 클릭하면 조건만 불러와요">결과 만료</em>' : "");
      const tip = hasSnap
        ? "그 때 검색 결과를 그대로 불러와요 (크레딧 0원)"
        : "조건만 불러와요. 검색은 '레퍼런스 찾기'로 실행해요";
      return '<li><div class="history-item" data-hist="run" data-id="' + esc(h.id) + '" title="' + esc(tip) + '">' +
        '<span class="plat-chip" aria-hidden="true"><svg><use href="#' + plat.icon + '"></use></svg></span>' +
        '<div class="history-main">' +
          "<b>" + esc(kwText) + "</b>" +
          "<span>" + esc(plat.short) + " · " + esc(modeLabel) + " · " + esc(periodLabel(h.days)) + " · " +
            esc(Number.isFinite(when.getTime()) ? when.toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "") +
            (h.source === "demo" ? " · 예시" : "") + " · " + (h.count || 0) + "개" + (badge ? " " + badge : "") + "</span>" +
        "</div>" +
        '<div class="history-actions">' +
          '<button class="act-btn" type="button" data-hist="run" data-id="' + esc(h.id) + '" data-tip="조건만 불러오기" aria-label="검색 조건만 불러오기 (검색은 레퍼런스 찾기로)"><svg><use href="#i-refresh"></use></svg></button>' +
          '<button class="act-btn" type="button" data-hist="del" data-id="' + esc(h.id) + '" data-tip="삭제" aria-label="검색 기록 삭제"><svg><use href="#i-close"></use></svg></button>' +
        "</div></div></li>";
    }).join("");
  }

  function periodLabel(days) {
    return days === 0 ? "전체 기간" : days + "일";
  }

  /* 검색 기록 클릭 — 결과 스냅숏이 있으면 크레딧 0원으로 그 때 결과까지 복원하고,
     없거나 만료된 기록은 조건만 채운다. 여기서 유료 검색을 자동 실행하지 않는다. */
  function restoreHistory(id) {
    const h = historyItems().find((x) => x.id === id);
    if (!h) return;
    const prevPlatform = state.platform;
    state.minRatio = 0;
    state.excludeSmall = false;
    applyConditions({
      platform: h.platform,
      mode: h.mode,
      region: h.region,
      days: h.days,
      limit: h.limit,
      keywords: h.keywords || [],
      enrich: h.enrich !== false
    });

    const snap = Array.isArray(h.items)
      ? dedupe(h.items.map((it) => finishItem(Object.assign({}, it))).filter(Boolean))
      : [];
    if (snap.length) {
      state.results = snap;
      state.source = "live";
      state.cached = true;
      state.lastMeta = { actor: h.actor || "", at: h.at, form: conditionOf(readForm()), cached: true, fromHistory: true };
      applyView();
      savePrefs();
      syncUrl();
      clearStatus();
      if (el.resultsSection) el.resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
      toast("이전 검색 결과를 불러왔어요 (크레딧 0원)");
      return;
    }

    // 스냅숏이 없거나 만료 — 조건만 복원한다. 플랫폼이 바뀌면 이전 플랫폼 결과는 지운다.
    if (state.platform !== prevPlatform) {
      state.results = [];
      state.view = [];
      state.source = null;
      state.cached = false;
      state.lastMeta = null;
    }
    applyView();
    savePrefs();
    syncUrl();
    clearStatus();
    focusSearchStart();
    toast("조건을 불러왔어요. '레퍼런스 찾기'를 누르면 검색해요");
  }

  function archiveItems() {
    const list = ls.get(STORE.archive, []);
    return Array.isArray(list) ? list : [];
  }

  function isArchived(key) {
    return archiveItems().some((a) => a.item && a.item.key === key);
  }

  function toggleArchive(item) {
    if (item.isDemo) { toast("예시 데이터는 저장·원본 열기가 안 돼요"); return; }
    const list = archiveItems();
    const idx = list.findIndex((a) => a.item && a.item.key === item.key);
    if (idx >= 0) {
      list.splice(idx, 1);
      ls.set(STORE.archive, list);
      toast("보관함에서 뺐어요.");
    } else {
      list.unshift({ id: uid(), at: new Date().toISOString(), item: item });
      ls.set(STORE.archive, list.slice(0, 100));
      toast("보관함에 저장했어요. CSV로도 내보낼 수 있어요.");
    }
    renderArchive();
    renderResults();
  }

  function renderArchive() {
    const list = archiveItems();
    if (el.archiveCount) el.archiveCount.textContent = String(list.length);
    if (el.archiveEmpty) el.archiveEmpty.hidden = list.length > 0;
    if (!el.archiveList) return;
    el.archiveList.innerHTML = list.map((a) => {
      const it = a.item || {};
      const plat = PLATFORMS[it.platform] || PLATFORMS.reels;
      return '<li><div class="archive-item">' +
        '<span class="plat-chip" aria-hidden="true"><svg><use href="#' + plat.icon + '"></use></svg></span>' +
        '<div class="archive-main">' +
          "<b>" + esc(it.hook || it.caption || "(제목 없음)") + "</b>" +
          "<span>@" + esc(it.author || "unknown") + " · " + esc(fmtCount(it.views)) + "조회 · " + esc(relDate(it.postedAt)) + "</span>" +
        "</div>" +
        (it.ratio !== null && it.ratio !== undefined ? '<span class="archive-ratio">×' + esc(fmtRatio(it.ratio)) + "</span>" : "") +
        '<div class="history-actions">' +
          (safeUrl(it.url) ? '<a class="act-btn" href="' + esc(safeUrl(it.url)) + '" target="_blank" rel="noopener noreferrer" aria-label="원본 열기" data-tip="원본 열기"><svg><use href="#i-open"></use></svg></a>' : "") +
          '<button class="act-btn" type="button" data-arch="del" data-id="' + esc(a.id) + '" data-tip="빼기" aria-label="보관함에서 빼기"><svg><use href="#i-trash"></use></svg></button>' +
        "</div></div></li>";
    }).join("");
  }

  function csvEscape(v) {
    let s = String(v == null ? "" : v);
    // 엑셀 수식 인젝션 방지 (=, +, -, @ 로 시작하는 셀)
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""').replace(/\r?\n/g, " ") + '"';
  }

  function toCsv(items) {
    const head = ["플랫폼", "계정", "팔로워", "조회수", "좋아요", "댓글", "배수", "만뷰당 댓글", "길이(초)", "게시일", "첫 줄(훅)", "캡션", "링크"];
    const rows = items.map((it) => [
      PLATFORMS[it.platform] ? PLATFORMS[it.platform].label : it.platform,
      "@" + (it.author || ""),
      it.followers !== null ? it.followers : "",
      it.views !== null ? it.views : "",
      it.likes !== null ? it.likes : "",
      it.comments !== null ? it.comments : "",
      it.ratio !== null ? it.ratio.toFixed(2) : "",
      it.commentRate !== null ? it.commentRate.toFixed(2) : "",
      it.duration !== null ? Math.round(it.duration) : "",
      it.postedAt ? String(it.postedAt).slice(0, 10) : "",
      it.hook || "",
      it.caption || "",
      it.url || ""
    ].map(csvEscape).join(","));
    return "\uFEFF" + [head.map(csvEscape).join(",")].concat(rows).join("\r\n");
  }

  function exportCsv(items, label) {
    if (!items.length) { toast("내보낼 항목이 없어요."); return; }
    const plat = PLATFORMS[state.platform] ? PLATFORMS[state.platform].short : "결과";
    const name = "터진각_" + (label || plat) + "_" + todayStamp() + ".csv";
    downloadFile(name, toCsv(items));
    toast(items.length + "개를 CSV로 내보냈어요.");
  }

  /* ============================================================
     상태 배너
     ============================================================ */
  let statusHandler = null;
  function setStatus(kind, title, text, actionLabel, action) {
    if (!el.statusBanner) return;
    el.statusBanner.hidden = false;
    el.statusBanner.classList.toggle("is-info", kind === "info");
    if (el.statusTitle) el.statusTitle.textContent = title;
    if (el.statusText) el.statusText.textContent = text || "";
    if (el.statusAction) {
      el.statusAction.hidden = !actionLabel;
      el.statusAction.textContent = actionLabel || "";
      statusHandler = action || null;
    }
    if (el.statusBanner) el.statusBanner.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function clearStatus() {
    if (el.statusBanner) el.statusBanner.hidden = true;
    statusHandler = null;
  }

  /* ============================================================
     API 키 모달
     ============================================================ */
  let lastFocused = null;

  function openKeyModal(message) {
    if (!el.keyModal) return;
    lastFocused = document.activeElement;
    el.keyModal.hidden = false;
    document.body.style.overflow = "hidden";
    const current = getKey();
    if (el.apiKeyInput) {
      el.apiKeyInput.value = "";
      el.apiKeyInput.type = "password";
      el.apiKeyInput.placeholder = current ? "저장된 키가 있어요 (바꾸려면 새 키 입력)" : "apify_api_...";
    }
    if (el.keyToggleReveal) {
      el.keyToggleReveal.setAttribute("aria-pressed", "false");
      el.keyToggleReveal.setAttribute("aria-label", "키 보기");
      el.keyToggleReveal.innerHTML = '<svg><use href="#i-eye"></use></svg>';
    }
    setKeyStatus(current ? "success" : "", current ? "키가 저장되어 있어요. 연결 테스트로 확인해 보세요." : "");
    if (el.keyDeleteBtn) {
      el.keyDeleteBtn.hidden = !current;
      el.keyDeleteBtn.disabled = !current;
    }
    if (el.threadsActorInput) el.threadsActorInput.value = ls.get(STORE.threadsActor, "") || "";
    if (el.keyHelp) el.keyHelp.open = !current;
    if (message) setKeyStatus("", message);
    setTimeout(() => { if (el.apiKeyInput) el.apiKeyInput.focus(); }, 40);
  }

  function closeKeyModal() {
    if (!el.keyModal) return;
    el.keyModal.hidden = true;
    document.body.style.overflow = "";
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  function setKeyStatus(kind, message) {
    if (!el.keyStatus) return;
    el.keyStatus.hidden = !message;
    el.keyStatus.textContent = message || "";
    el.keyStatus.classList.remove("is-error", "is-loading");
    if (kind === "error") el.keyStatus.classList.add("is-error");
    if (kind === "loading") el.keyStatus.classList.add("is-loading");
  }

  async function testConnection() {
    const typed = el.apiKeyInput ? el.apiKeyInput.value.trim() : "";
    const key = typed || getKey();
    if (!key) {
      setKeyStatus("error", "먼저 API 토큰을 넣어 주세요.");
      if (el.apiKeyInput) el.apiKeyInput.focus();
      return;
    }
    if (el.keyTestBtn) el.keyTestBtn.disabled = true;
    setKeyStatus("loading", "Apify에 연결하는 중…");
    try {
      const me = await fetchMe(key);
      const name = me.username || me.email || "내 계정";
      const plan = me.plan && (me.plan.id || me.plan.name) ? String(me.plan.id || me.plan.name) : "";
      let limitTxt = "";
      try {
        const lim = await fetchLimits(key);
        if (Number.isFinite(lim.max)) {
          const remain = Math.max(0, lim.max - (Number.isFinite(lim.used) ? lim.used : 0));
          limitTxt = " · 남은 크레딧 $" + remain.toFixed(2);
        }
      } catch (e) { /* 한도는 부가 정보 */ }
      setKeyStatus("success", "연결됐어요 · " + name + (plan ? " (" + plan + " 플랜)" : "") + limitTxt);
      if (!typed) refreshCredit({ quiet: true });
      toast("Apify에 연결됐어요.");
    } catch (err) {
      setKeyStatus("error", err && err.message ? err.message : "연결하지 못했어요. 키를 확인해 주세요.");
    } finally {
      if (el.keyTestBtn) el.keyTestBtn.disabled = false;
    }
  }

  function saveKeyFromModal(ev) {
    if (ev) ev.preventDefault();
    const typed = el.apiKeyInput ? el.apiKeyInput.value.trim() : "";
    const actor = el.threadsActorInput ? el.threadsActorInput.value.trim() : "";
    if (actor) ls.set(STORE.threadsActor, actor);
    else ls.del(STORE.threadsActor);

    if (!typed) {
      if (getKey()) {
        setKeyStatus("success", "변경 없이 저장했어요. 스레드 수집기 설정도 반영했습니다.");
        updateActorLabel();
        setTimeout(closeKeyModal, 500);
      } else {
        setKeyStatus("error", "API 토큰을 넣어 주세요. 또는 예시로 먼저 둘러보세요.");
      }
      return;
    }
    if (typed.length < 12) {
      setKeyStatus("error", "토큰이 너무 짧아요. apify_api_로 시작하는 토큰을 넣어 주세요.");
      return;
    }
    setKey(typed);
    setKeyStatus("success", "저장했어요. 이 키는 이 브라우저에만 남습니다.");
    toast("API 키를 저장했어요.");
    refreshCredit();
    updateActorLabel();
    setTimeout(closeKeyModal, 650);
  }

  function deleteKey() {
    setKey("");
    if (el.apiKeyInput) el.apiKeyInput.value = "";
    setCreditState("empty");
    setKeyStatus("success", "저장된 키를 삭제했어요. 예시 모드는 계속 쓸 수 있어요.");
    toast("API 키를 삭제했어요.");
  }

  /* ============================================================
     이벤트
     ============================================================ */
  function bindEvents() {
    if (el.themeToggle) el.themeToggle.addEventListener("click", toggleTheme);

    $$(".js-open-key").forEach((b) => b.addEventListener("click", () => openKeyModal()));

    if (el.platformTabs) {
      el.platformTabs.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-platform]");
        if (!btn) return;
        setPlatform(btn.dataset.platform);
      });
      el.platformTabs.addEventListener("keydown", (ev) => {
        const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
        if (!keys.includes(ev.key)) return;
        const tabs = $$("[data-platform]", el.platformTabs);
        const idx = tabs.indexOf(document.activeElement);
        if (idx < 0) return;
        ev.preventDefault();
        let next = idx;
        if (ev.key === "ArrowRight") next = (idx + 1) % tabs.length;
        if (ev.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
        if (ev.key === "Home") next = 0;
        if (ev.key === "End") next = tabs.length - 1;
        tabs[next].focus();
        setPlatform(tabs[next].dataset.platform);
      });
    }

    if (el.presetRow) {
      el.presetRow.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-preset]");
        if (!btn || btn.disabled) return;
        const preset = PRESETS.find((p) => p.id === btn.dataset.preset);
        if (!preset) return;
        const text = preset[state.platform] || "";
        if (el.keywords) el.keywords.value = text;
        $$("#presetRow .preset-chip").forEach((b) => b.classList.toggle("is-active", b === btn));
        updateKeywordMeta();
        updateEstimate();
        syncUrl();
        toast(preset.label + " 추천 검색어를 채웠어요.");
      });
    }

    if (el.regionGroup) {
      el.regionGroup.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-region]");
        if (!btn || btn.disabled) return;
        state.region = btn.dataset.region;
        syncControls();
        savePrefs();
        syncUrl();
      });
    }

    if (el.modeGroup) {
      el.modeGroup.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-mode]");
        if (!btn) return;
        state.mode = btn.dataset.mode;
        renderModes();
        syncControls();
        savePrefs();
        syncUrl();
      });
    }

    if (el.periodGroup) {
      el.periodGroup.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-days]");
        if (!btn) return;
        state.days = Number(btn.dataset.days);
        syncControls();
        savePrefs();
        syncUrl();
      });
    }

    if (el.limitGroup) {
      el.limitGroup.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-limit]");
        if (!btn) return;
        state.limit = Number(btn.dataset.limit);
        syncControls();
        savePrefs();
        syncUrl();
      });
    }

    if (el.minRatioGroup) {
      el.minRatioGroup.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-min]");
        if (!btn) return;
        state.minRatio = Number(btn.dataset.min);
        syncControls();
        applyView();
        savePrefs();
      });
    }

    if (el.smallSampleToggle) {
      el.smallSampleToggle.addEventListener("click", () => {
        state.excludeSmall = !state.excludeSmall;
        syncControls();
        applyView();
        savePrefs();
        toast(state.excludeSmall ? "조회수 3,000 미만 소표본을 숨겼어요." : "소표본도 다시 보여드려요.");
      });
    }

    if (el.shareBtn) {
      el.shareBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        toggleShareMenu();
      });
    }

    if (el.shareMenu) {
      el.shareMenu.addEventListener("click", (ev) => {
        const opt = ev.target.closest("[data-share]");
        if (!opt) return;
        ev.preventDefault();
        runShareAction(opt.dataset.share);
      });
      el.shareMenu.addEventListener("keydown", (ev) => {
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(ev.key)) return;
        const opts = $$("[data-share]", el.shareMenu);
        const idx = opts.indexOf(document.activeElement);
        if (idx < 0) return;
        ev.preventDefault();
        let next = idx;
        if (ev.key === "ArrowDown") next = (idx + 1) % opts.length;
        if (ev.key === "ArrowUp") next = (idx - 1 + opts.length) % opts.length;
        if (ev.key === "Home") next = 0;
        if (ev.key === "End") next = opts.length - 1;
        opts[next].focus();
      });
    }

    document.addEventListener("pointerdown", (ev) => {
      if (!shareMenuOpen) return;
      if (el.shareWrap && el.shareWrap.contains(ev.target)) return;
      closeShareMenu(false);
    });

    if (el.sortSelect) {
      el.sortSelect.addEventListener("change", () => {
        state.sort = el.sortSelect.value;
        applyView();
        savePrefs();
      });
    }

    if (el.keywords) {
      el.keywords.addEventListener("input", () => {
        updateKeywordMeta();
        updateEstimate();
        scheduleUrlSync();
      });
      el.keywords.addEventListener("keydown", (ev) => {
        if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") onSearch();
      });
    }

    if (el.keywordClear) {
      el.keywordClear.addEventListener("click", () => {
        if (el.keywords) el.keywords.value = "";
        updateKeywordMeta();
        updateEstimate();
        if (el.keywords) el.keywords.focus();
      });
    }

    if (el.enrichToggle) {
      el.enrichToggle.addEventListener("change", () => {
        state.enrich = el.enrichToggle.checked;
        syncControls();
        savePrefs();
      });
    }

    if (el.enrichMaxGroup) {
      el.enrichMaxGroup.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-enrich-max]");
        if (!btn || btn.disabled) return;
        const val = Number(btn.dataset.enrichMax);
        if (!ENRICH_CHOICES.includes(val)) return;
        state.enrichMax = val;
        syncControls();
        savePrefs();
        toast(val === 0 ? "팔로워는 결과에 나온 계정 전부까지 확인해요. (비용이 가장 큼)"
          : "팔로워는 조회수 높은 순 상위 " + val + "명까지 확인해요.");
      });
    }

    if (el.searchForm) el.searchForm.addEventListener("submit", onSearch);
    if (el.resetFilterBtn) {
      el.resetFilterBtn.addEventListener("click", () => {
        state.minRatio = 0;
        state.excludeSmall = false;
        syncControls();
        applyView();
        savePrefs();
      });
    }
    if (el.demoBtn) el.demoBtn.addEventListener("click", onDemo);
    if (el.emptyDemoBtn) el.emptyDemoBtn.addEventListener("click", onDemo);
    if (el.modalDemoBtn) el.modalDemoBtn.addEventListener("click", () => { closeKeyModal(); onDemo(); });

    if (el.cancelBtn) {
      el.cancelBtn.addEventListener("click", () => {
        if (!state.abort) return;
        state.abort.abort();
        toast("화면 대기를 멈췄어요. Apify에서 이미 시작된 작업은 소액 과금될 수 있어요.");
      });
    }

    if (el.csvBtn) el.csvBtn.addEventListener("click", () => exportCsv(state.view, PLATFORMS[state.platform].short));

    if (el.resultsSection) {
      el.resultsSection.addEventListener("click", (ev) => {
        const actBtn = ev.target.closest("[data-act]");
        if (!actBtn) return;
        ev.preventDefault();
        handleAction(actBtn.dataset.act, actBtn.dataset.key);
      });
    }

    if (el.historyList) {
      el.historyList.addEventListener("click", (ev) => {
        const del = ev.target.closest("[data-hist='del']");
        if (del) {
          const list = historyItems().filter((h) => h.id !== del.dataset.id);
          ls.set(STORE.history, list);
          renderHistory();
          toast("검색 기록을 지웠어요.");
          return;
        }
        // 항목 본문을 눌러도 조건만 불러온다 (검색 자동 실행 없음)
        const run = ev.target.closest("[data-hist='run']");
        if (run) restoreHistory(run.dataset.id);
      });
    }

    if (el.clearHistory) {
      el.clearHistory.addEventListener("click", () => {
        if (!historyItems().length) { toast("지울 기록이 없어요."); return; }
        ls.set(STORE.history, []);
        renderHistory();
        toast("검색 기록을 모두 지웠어요.");
      });
    }

    if (el.archiveList) {
      el.archiveList.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-arch]");
        if (!btn) return;
        const list = archiveItems().filter((a) => a.id !== btn.dataset.id);
        ls.set(STORE.archive, list);
        renderArchive();
        renderResults();
        toast("보관함에서 뺐어요.");
      });
    }

    if (el.archiveCsvBtn) {
      el.archiveCsvBtn.addEventListener("click", () => {
        exportCsv(archiveItems().map((a) => a.item).filter(Boolean), "보관함");
      });
    }

    if (el.clearArchive) {
      el.clearArchive.addEventListener("click", () => {
        if (!archiveItems().length) { toast("보관함이 비어 있어요."); return; }
        ls.set(STORE.archive, []);
        renderArchive();
        renderResults();
        toast("보관함을 비웠어요.");
      });
    }

    if (el.creditRefresh) {
      el.creditRefresh.addEventListener("click", () => {
        if (!getKey()) { openKeyModal("잔여 크레딧을 보려면 API 키를 먼저 연결해 주세요."); return; }
        refreshCredit();
      });
    }

    if (el.statusClose) el.statusClose.addEventListener("click", clearStatus);
    if (el.statusAction) {
      el.statusAction.addEventListener("click", () => {
        if (typeof statusHandler === "function") statusHandler();
      });
    }

    if (el.keyClose) el.keyClose.addEventListener("click", closeKeyModal);
    if (el.keyModal) {
      el.keyModal.addEventListener("mousedown", (ev) => {
        if (ev.target === el.keyModal) closeKeyModal();
      });
    }
    if (el.keyForm) el.keyForm.addEventListener("submit", saveKeyFromModal);
    if (el.keyTestBtn) el.keyTestBtn.addEventListener("click", testConnection);
    if (el.keyDeleteBtn) el.keyDeleteBtn.addEventListener("click", deleteKey);
    if (el.keyToggleReveal) {
      el.keyToggleReveal.addEventListener("click", () => {
        if (!el.apiKeyInput) return;
        const show = el.apiKeyInput.type === "password";
        el.apiKeyInput.type = show ? "text" : "password";
        el.keyToggleReveal.setAttribute("aria-pressed", String(show));
        el.keyToggleReveal.setAttribute("aria-label", show ? "키 가리기" : "키 보기");
        el.keyToggleReveal.innerHTML = '<svg><use href="#' + (show ? "i-eye-off" : "i-eye") + '"></use></svg>';
        el.apiKeyInput.focus();
      });
    }

    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && shareMenuOpen) {
        closeShareMenu(true);
      }
      if (ev.key === "Escape" && el.keyModal && !el.keyModal.hidden) {
        closeKeyModal();
      }
      if (ev.key === "Tab" && el.keyModal && !el.keyModal.hidden) {
        const focusables = $$("a[href], button:not([disabled]), input, select, textarea, summary", el.keyModal)
          .filter((n) => n.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
        else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
      }
    });

    window.addEventListener("online", () => toast("다시 연결됐어요."));
  }

  function setPlatform(p) {
    if (!PLATFORMS[p] || state.platform === p) return;
    if (state.loading) { toast("검색이 끝난 뒤 플랫폼을 바꿀 수 있어요."); return; }
    $$("#presetRow .preset-chip").forEach((b) => b.classList.remove("is-active"));
    state.platform = p;
    state.mode = MODES[p].some((m) => m.id === state.mode) ? state.mode : DEFAULT_MODE[p];
    state.results = [];
    state.view = [];
    state.source = null;
    state.cached = false;
    state.lastMeta = null;
    state.minRatio = 0;
    renderModes();
    syncControls();
    renderResults();
    savePrefs();
    syncUrl();
    clearStatus();
  }

  /* ============================================================
     초기화
     ============================================================ */
  function init() {
    cacheDom();
    initTheme();
    purgeDemoEntries();
    renderPresets();
    renderModes();
    bindEvents();
    syncControls();
    renderHistory();
    renderArchive();
    // URL 조건 → 마지막 실제 검색 결과 캐시 복원 (유료 호출 없음)
    initFromUrlAndCache();
    applyView();
    renderResults();
    updateKeyUI();
    if (el.year) el.year.textContent = String(new Date().getFullYear());
    if (el.apiKeyInput) el.apiKeyInput.value = "";
    if (getKey()) refreshCredit({ quiet: true });
    updateEstimate();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
