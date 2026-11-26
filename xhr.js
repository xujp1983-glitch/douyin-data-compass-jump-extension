(function () {
  if (window.__doudianJumpAssistantInstalled) {
    return;
  }

  window.__doudianJumpAssistantInstalled = true;

  const core = window.DoudianJumpCore;
  if (!core) {
    console.error("[竞品助手] core.js 未加载，跳转功能无法启动");
    return;
  }

  const state = {
    contexts: new Map(),
    activeContextKey: "",
    activeGeneration: 0,
    talentContexts: new Map(),
    activeTalentContextKey: "",
    activeTalentGeneration: 0,
    latestTalentRequestGeneration: 0,
    talentHoverBinding: null,
    talentHoverToken: 0,
    baiyingGraphicContexts: new Map(),
    activeBaiyingGraphicContextKey: "",
    activeBaiyingGraphicGeneration: 0,
    latestBaiyingGraphicRequestGeneration: 0,
    competitorVideoContexts: new Map(),
    activeCompetitorVideoContextKey: "",
    activeCompetitorVideoGeneration: 0,
    latestCompetitorVideoRequestGeneration: 0,
    requestGeneration: 0,
    clickToken: 0,
    clipboardCapture: null,
    installingHooks: false,
    resolvedVideoRefs: new Map(),
    resolvedPlayUrls: new Map(),
    resolvedMediaKeys: new Map(),
    cacheUpdatedAt: {
      refs: new Map(),
      playUrls: new Map(),
      mediaKeys: new Map()
    },
    persistedCacheLoaded: false,
    cacheHydratedCount: 0,
    cacheHitOpens: 0,
    lastEntityByRefVideo: null,
    pendingVideoRefResolves: new Map(),
    maxContexts: 12
  };
  const MAX_RESPONSE_BYTES = 1500000;
  const CACHE_STORAGE_KEY = "__doudian_jump_video_cache_v1";
  const CACHE_VERSION = 1;
  const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  const MAX_PERSISTED_ENTRIES = 2000;
  const CACHE_REFRESH_WINDOW_MS = 60 * 60 * 1000;
  const responseRequestMeta = new WeakMap();
  const internalResponseReads = new WeakSet();
  const guardedProperties = new WeakMap();
  const xhrRequestMeta = new WeakMap();

  const diagnostics = {
    version: "0.0.18",
    capturedRequests: [],
    parsedRecordCount: 0,
    records: [],
    talentRowCount: 0,
    talentVideoCount: 0,
    talentRows: [],
    lastTalentMatch: null,
    baiyingGraphicRecordCount: 0,
    baiyingGraphicRecords: [],
    lastBaiyingGraphicMatch: null,
    competitorVideoCount: 0,
    competitorVideoRecords: [],
    lastCompetitorVideoMatch: null,
    lastClickSnapshot: null,
    lastMatch: null,
    lastFloatingPlayerMatch: null,
    lastProductMatch: null,
    lastBoundProductProbe: null,
    lastOpenUrl: "",
    lastPayloadStats: null,
    bestPayloadStats: null,
    recentPayloadStats: [],
    networkResources: [],
    recentBusinessRequests: [],
    hookHealth: {},
    getState() {
      return {
        version: this.version,
        capturedRequests: this.capturedRequests.slice(),
        parsedRecordCount: this.parsedRecordCount,
        records: this.records.slice(),
        activeContextKey: state.activeContextKey,
        activeGeneration: state.activeGeneration,
        activeTalentContextKey: state.activeTalentContextKey,
        activeTalentGeneration: state.activeTalentGeneration,
        talentRowCount: this.talentRowCount,
        talentVideoCount: this.talentVideoCount,
        talentRows: this.talentRows.slice(),
        lastTalentMatch: this.lastTalentMatch,
        activeBaiyingGraphicContextKey: state.activeBaiyingGraphicContextKey,
        activeBaiyingGraphicGeneration: state.activeBaiyingGraphicGeneration,
        baiyingGraphicRecordCount: this.baiyingGraphicRecordCount,
        baiyingGraphicRecords: this.baiyingGraphicRecords.slice(),
        lastBaiyingGraphicMatch: this.lastBaiyingGraphicMatch,
        activeCompetitorVideoContextKey: state.activeCompetitorVideoContextKey,
        activeCompetitorVideoGeneration: state.activeCompetitorVideoGeneration,
        competitorVideoCount: this.competitorVideoCount,
        competitorVideoRecords: this.competitorVideoRecords.slice(),
        lastCompetitorVideoMatch: this.lastCompetitorVideoMatch,
        lastClickSnapshot: this.lastClickSnapshot,
        lastMatch: this.lastMatch,
        lastFloatingPlayerMatch: this.lastFloatingPlayerMatch,
        lastProductMatch: this.lastProductMatch,
        lastBoundProductProbe: this.lastBoundProductProbe,
        lastOpenUrl: this.lastOpenUrl,
        lastPayloadStats: this.lastPayloadStats,
        bestPayloadStats: this.bestPayloadStats,
        recentPayloadStats: this.recentPayloadStats.slice(),
        networkResources: this.networkResources.slice(),
        recentBusinessRequests: this.recentBusinessRequests.slice(),
        resolvedVideoRefCount: state.resolvedVideoRefs.size,
        resolvedPlayUrlCount: state.resolvedPlayUrls.size,
        resolvedMediaKeyCount: state.resolvedMediaKeys.size,
        persistedCacheLoaded: state.persistedCacheLoaded,
        cacheHydratedCount: state.cacheHydratedCount,
        cacheHitOpens: state.cacheHitOpens,
        hookHealth: Object.assign({}, this.hookHealth)
      };
    }
  };

  window.__doudianJumpAssistant = diagnostics;

  let internalClick = false;

  function collectPayloadStats(payload) {
    const seenIds = new Set();
    const seenUrls = new Set();
    const keyCounts = new Map();
    const idKeyCounts = new Map();
    const objectKeySamples = [];
    const stack = [{ value: payload, depth: 0, path: "" }];

    while (stack.length > 0) {
      const item = stack.pop();
      const value = item.value;
      const depth = item.depth;
      const path = item.path;
      if (!value || depth > 8) continue;

      if (typeof value === "string") {
        const ids = value.match(/\b\d{12,24}\b/g);
        if (ids) ids.forEach(id => seenIds.add(id));
        const urls = value.match(/https?:\/\/[^\s"'<>]+/g);
        if (urls) urls.forEach(url => seenUrls.add(url));
        continue;
      }

      if (typeof value === "number" || typeof value === "bigint") {
        const text = String(value);
        if (/^\d{12,24}$/.test(text)) seenIds.add(text);
        continue;
      }

      if (Array.isArray(value)) {
        value.slice(0, 80).forEach((child, index) => stack.push({ value: child, depth: depth + 1, path: path + "[" + index + "]" }));
        continue;
      }

      if (typeof value === "object") {
        let objectHasLongId = false;
        const objectKeys = Object.keys(value).slice(0, 120);

        objectKeys.forEach(key => {
          const child = value[key];
          const text = typeof child === "string" || typeof child === "number" || typeof child === "bigint" ? String(child) : "";
          if (/\b\d{12,24}\b/.test(text)) {
            objectHasLongId = true;
            idKeyCounts.set(key, (idKeyCounts.get(key) || 0) + 1);
          }

        });

        if (objectHasLongId && objectKeySamples.length < 4) {
          objectKeySamples.push((path || "$") + ":" + objectKeys.slice(0, 10).join("|"));
        }

        objectKeys.forEach(key => {
          if (/(id|url|link|type|title|name|desc|aweme|note|article|content|item|image|cover|music)/i.test(key)) {
            keyCounts.set(key, (keyCounts.get(key) || 0) + 1);
          }
          stack.push({ value: value[key], depth: depth + 1, path: path ? path + "." + key : key });
        });
      }
    }

    return {
      ids: seenIds.size,
      urls: seenUrls.size,
      keys: Array.from(keyCounts.keys()).slice(0, 6).join(","),
      idKeys: Array.from(idKeyCounts.keys()).slice(0, 8).join(","),
      samples: objectKeySamples.join(" || ")
    };
  }

  function tailUrl(url) {
    return String(url || "")
      .replace(/^https?:\/\//i, "")
      .replace(/\?.*$/, "")
      .slice(-90);
  }

  function isEntityByRefUrl(url) {
    try {
      const parsed = new URL(String(url || ""), window.location.href);
      return parsed.hostname === "compass.jinritemai.com"
        && parsed.pathname.replace(/\/+$/, "") === "/compass_api/shop/common/market/entity_by_ref";
    } catch (_err) {
      return false;
    }
  }

  function isBusinessUrl(url) {
    const text = String(url || "");
    try {
      const parsed = new URL(text, window.location.href);
      if (parsed.hostname !== "compass.jinritemai.com") return false;
      const pathname = parsed.pathname.replace(/\/+$/, "");
      if (pathname === "/compass_api/graphic/lander/interface/18598") return true;
      if (pathname === "/compass_api/shop/common/market/entity_by_ref") return true;
      return /\/(?:compass_)?api\//i.test(parsed.pathname)
        && /rank|board(?:_list)?|flow_more/i.test(parsed.pathname);
    } catch (_err) {
      return false;
    }
  }

  function isTalentAuthorRankUrl(url) {
    try {
      const parsed = new URL(String(url || ""), window.location.href);
      return parsed.hostname === "compass.jinritemai.com"
        && parsed.pathname.endsWith("/compass_api/shop/mall/market/author_rank");
    } catch (_err) {
      return false;
    }
  }

  function isTalentCommonRankUrl(url) {
    try {
      const parsed = new URL(String(url || ""), window.location.href);
      return parsed.hostname === "compass.jinritemai.com"
        && parsed.pathname.endsWith("/compass_api/shop/mall/market/common_rank");
    } catch (_err) {
      return false;
    }
  }

  function isTalentRankRoute() {
    try {
      const parsed = new URL(String(window.location.href || ""));
      return parsed.pathname.replace(/\/+$/, "") === "/shop/chance/rank-talent";
    } catch (_err) {
      return false;
    }
  }

  function isTalentVideoRankRequest(url) {
    return isTalentAuthorRankUrl(url)
      || (isTalentRankRoute() && isTalentCommonRankUrl(url));
  }

  function isBaiyingGraphicRankRoute() {
    try {
      const parsed = new URL(String(window.location.href || ""), "https://compass.jinritemai.com/");
      return parsed.pathname.replace(/\/+$/, "") === "/talent/graphic/graphic-rank";
    } catch (_err) {
      return false;
    }
  }

  function isBaiyingGraphicRankRequest(url) {
    if (!isBaiyingGraphicRankRoute()) return false;
    try {
      const parsed = new URL(String(url || ""), window.location.href);
      return parsed.hostname === "compass.jinritemai.com"
        && parsed.pathname.replace(/\/+$/, "") === "/compass_api/graphic/lander/interface/18598";
    } catch (_err) {
      return false;
    }
  }

  function isCompetitorVideoListRequest(url) {
    try {
      const parsed = new URL(String(url || ""), window.location.href);
      return parsed.hostname === "compass.jinritemai.com"
        && parsed.pathname.replace(/\/+$/, "")
          === "/compass_api/shop/product/compete_product_detail/flow_source/flow_more";
    } catch (_err) {
      return false;
    }
  }

  function isCompetitorVideoDetailRoute() {
    try {
      const parsed = new URL(String(window.location.href || ""), "https://compass.jinritemai.com/");
      return parsed.pathname.replace(/\/+$/, "") === "/shop/chance/rank-product/detail";
    } catch (_err) {
      return false;
    }
  }

  function isProductRankRoute() {
    try {
      const parsed = new URL(String(window.location.href || ""), "https://compass.jinritemai.com/");
      return parsed.pathname.replace(/\/+$/, "") === "/shop/chance/rank-product";
    } catch (_err) {
      return false;
    }
  }

  function isContentVideoRankRoute() {
    try {
      const parsed = new URL(String(window.location.href || ""), "https://compass.jinritemai.com/");
      return parsed.pathname.replace(/\/+$/, "") === "/shop/chance/rank-video";
    } catch (_err) {
      return false;
    }
  }

  function refreshNetworkResources() {
    if (!performance || typeof performance.getEntriesByType !== "function") return;

    const interesting = performance
      .getEntriesByType("resource")
      .map(entry => String(entry.name || ""))
      .filter(isBusinessUrl);

    diagnostics.networkResources = Array.from(new Set(interesting))
      .slice(-12)
      .reverse()
      .map(url => ({
        url,
        tail: tailUrl(url)
      }));
  }

  function rememberPayloadStats(url, stats) {
    diagnostics.lastPayloadStats = stats;

    const enriched = Object.assign({}, stats, { url: String(url || ""), urlTail: tailUrl(url) });
    diagnostics.recentPayloadStats.push(enriched);
    diagnostics.recentPayloadStats = diagnostics.recentPayloadStats.filter(item => item.ids || item.urls || item.keys).slice(-8);

    const looksBusiness = isBusinessUrl(enriched.url);
    const currentBusiness = diagnostics.bestPayloadStats && diagnostics.bestPayloadStats.looksBusiness;
    const currentScore = ((diagnostics.bestPayloadStats && diagnostics.bestPayloadStats.ids) || 0) * 3 + ((diagnostics.bestPayloadStats && diagnostics.bestPayloadStats.urls) || 0);
    const nextScore = (enriched.ids || 0) * 3 + (enriched.urls || 0);
    enriched.looksBusiness = looksBusiness;

    if (!looksBusiness && currentBusiness) return;
    if (!diagnostics.bestPayloadStats || nextScore >= currentScore) {
      diagnostics.bestPayloadStats = enriched;
    }
  }

  function summariseRecord(record) {
    return {
      kind: record.kind,
      id: record.id,
      ids: record.ids || [],
      videoRef: record.videoRef || "",
      title: record.title,
      targetUrl: record.targetUrl,
      candidateUrls: (record.candidateUrls || []).slice(0, 5),
      targetDecision: record.targetDecision || null,
      imageCount: (record.imageKeys || []).length,
      products: (record.products || []).map(summariseProduct),
      sourceUrl: record.sourceUrl
    };
  }

  function summariseProduct(product) {
    if (!product) return null;
    return {
      id: product.id,
      targetUrl: product.targetUrl,
      imageCount: (product.imageKeys || []).length
    };
  }

  function summariseTalentRow(row) {
    return {
      authorId: row.authorId || "",
      authorName: row.authorName || "",
      rank: row.rank,
      videos: (row.videos || []).map(video => ({
        index: video.index,
        id: video.id,
        title: video.title || "",
        targetUrl: video.targetUrl,
        imageCount: (video.imageKeys || []).length
      }))
    };
  }

  function summariseBaiyingGraphicRecord(record) {
    return {
      id: record.id,
      title: record.title || "",
      authorName: record.authorName || "",
      publishTime: record.publishTime || "",
      targetUrl: record.targetUrl,
      imageCount: (record.imageKeys || []).length
    };
  }

  function summariseCompetitorVideoRecord(record) {
    return {
      index: record.index,
      id: record.id,
      videoRef: record.videoRef || "",
      title: record.title || "",
      authorName: record.authorName || "",
      publishTime: record.publishTime || "",
      targetUrl: record.targetUrl,
      imageCount: (record.imageKeys || []).length
    };
  }

  function summarizeBody(body) {
    if (body === null || body === undefined) return "";

    if (typeof body === "string") {
      const text = body.slice(0, 2000);
      try {
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === "object") {
          return Object.keys(parsed).slice(0, 8).join(",");
        }
      } catch (_err) {
        // Fall back to parameter names below.
      }

      const params = [];
      text.replace(/(?:^|[?&])([^=&\s]{1,40})=/g, (_match, key) => {
        params.push(key);
        return _match;
      });
      return Array.from(new Set(params)).slice(0, 8).join(",");
    }

    if (body instanceof URLSearchParams) {
      return Array.from(body.keys()).slice(0, 8).join(",");
    }

    if (typeof FormData !== "undefined" && body instanceof FormData) {
      return Array.from(body.keys()).slice(0, 8).join(",");
    }

    if (typeof body === "object") {
      return Object.keys(body).slice(0, 8).join(",");
    }

    return "";
  }

  function rememberRequest(meta, recordCount, stats) {
    const request = {
      time: new Date().toISOString(),
      url: String((meta && meta.url) || meta || ""),
      method: String((meta && meta.method) || "GET").toUpperCase(),
      bodyKeys: String((meta && meta.bodyKeys) || ""),
      status: meta && meta.status,
      recordCount,
      ids: stats && stats.ids,
      urls: stats && stats.urls,
      idKeys: stats && stats.idKeys,
      keys: stats && stats.keys
    };

    diagnostics.capturedRequests.push(request);

    diagnostics.capturedRequests = diagnostics.capturedRequests.slice(-50);

    if (isBusinessUrl(request.url)) {
      diagnostics.recentBusinessRequests.unshift({
        time: request.time,
        method: request.method,
        tail: tailUrl(request.url),
        bodyKeys: request.bodyKeys,
        status: request.status,
        recordCount,
        ids: request.ids || 0,
        urls: request.urls || 0,
        idKeys: request.idKeys || "",
        keys: request.keys || ""
      });
      diagnostics.recentBusinessRequests = diagnostics.recentBusinessRequests.slice(0, 12);
    }
  }

  function bodyFingerprint(body) {
    if (body === null || body === undefined) return "";
    if (typeof body === "string") return body.slice(0, 4096);
    if (body instanceof URLSearchParams) return body.toString();
    if (typeof FormData !== "undefined" && body instanceof FormData) {
      return Array.from(body.entries()).map(entry => entry[0] + "=" + String(entry[1]).slice(0, 200)).join("&");
    }
    try {
      return JSON.stringify(body).slice(0, 4096);
    } catch (_err) {
      return "";
    }
  }

  function requestContextKey(meta) {
    try {
      const parsed = new URL(String(meta.url || ""), window.location.href);
      const query = Array.from(parsed.searchParams.entries())
        .sort((left, right) => left.join("=").localeCompare(right.join("=")))
        .map(entry => entry[0] + "=" + entry[1])
        .join("&");
      return parsed.pathname + "?" + query + "|" + String(meta.bodyFingerprint || "");
    } catch (_err) {
      return "";
    }
  }

  function beginBusinessRequest(meta, body) {
    if (!meta || !isBusinessUrl(meta.url)) return false;
    meta.bodyFingerprint = bodyFingerprint(body);
    meta.contextKey = requestContextKey(meta);
    meta.generation = ++state.requestGeneration;
    if (isTalentVideoRankRequest(meta.url)) {
      state.latestTalentRequestGeneration = meta.generation;
      state.activeTalentContextKey = meta.contextKey;
      state.activeTalentGeneration = 0;
      state.talentContexts.delete(meta.contextKey);
      state.talentHoverBinding = null;
      diagnostics.talentRowCount = 0;
      diagnostics.talentVideoCount = 0;
      diagnostics.talentRows = [];
    }
    if (isBaiyingGraphicRankRequest(meta.url)) {
      state.latestBaiyingGraphicRequestGeneration = meta.generation;
      state.activeBaiyingGraphicContextKey = meta.contextKey;
      state.activeBaiyingGraphicGeneration = 0;
      state.baiyingGraphicContexts.delete(meta.contextKey);
      diagnostics.baiyingGraphicRecordCount = 0;
      diagnostics.baiyingGraphicRecords = [];
    }
    if (isCompetitorVideoListRequest(meta.url)) {
      state.latestCompetitorVideoRequestGeneration = meta.generation;
      state.activeCompetitorVideoContextKey = meta.contextKey;
      state.activeCompetitorVideoGeneration = 0;
      state.competitorVideoContexts.delete(meta.contextKey);
      diagnostics.competitorVideoCount = 0;
      diagnostics.competitorVideoRecords = [];
    }
    return Boolean(meta.contextKey);
  }

  function activeRecords() {
    const context = state.contexts.get(state.activeContextKey);
    return context ? context.records : [];
  }

  function activeTalentRows() {
    const context = state.talentContexts.get(state.activeTalentContextKey);
    if (!context || context.generation !== state.latestTalentRequestGeneration) return [];
    return context.rows;
  }

  function activeBaiyingGraphicRecords() {
    const context = state.baiyingGraphicContexts.get(state.activeBaiyingGraphicContextKey);
    if (!context || context.generation !== state.latestBaiyingGraphicRequestGeneration) return [];
    return context.records;
  }

  function activeCompetitorVideoRecords() {
    const context = state.competitorVideoContexts.get(state.activeCompetitorVideoContextKey);
    if (!context || context.generation !== state.latestCompetitorVideoRequestGeneration) return [];
    return context.records;
  }

  function isValidVideoRef(value) {
    return Boolean(core.isVideoRef ? core.isVideoRef(value) : (typeof value === "string" && /^k\d+\.[A-Za-z0-9_-]{12,}$/.test(value.trim())));
  }

  function safeLocalStorage() {
    try {
      const storage = window.localStorage;
      if (!storage || typeof storage.getItem !== "function" || typeof storage.setItem !== "function") {
        return null;
      }
      return storage;
    } catch (_err) {
      return null;
    }
  }

  function trimCacheMap(map, tsMap, maxEntries) {
    while (map.size > maxEntries) {
      const oldestKey = map.keys().next().value;
      map.delete(oldestKey);
      if (tsMap) tsMap.delete(oldestKey);
    }
  }

  function normalizeMediaTitle(value) {
    return String(value || "")
      .replace(/\s+/g, "")
      .replace(/[.。…]+/g, "")
      .toLowerCase();
  }

  function isSharedNonCoverUrl(url) {
    return /aweme-avatar|aweme-qrcode|\/play\.png/i.test(String(url || ""));
  }

  function recordMediaFingerprints(record) {
    if (!record || record.kind !== "video") return [];
    const titleKey = normalizeMediaTitle(record.title);
    if (titleKey.length < 4) return [];

    const productIds = new Set();
    (record.products || []).forEach(product => {
      (product && product.imageKeys || []).forEach(img => {
        const id = imageIdentity(img);
        if (id) productIds.add(id);
      });
    });

    const covers = Array.from(new Set(
      (record.imageKeys || [])
        .filter(img => !isSharedNonCoverUrl(img))
        .map(imageIdentity)
        .filter(id => id && !productIds.has(id))
    ));
    return covers.map(cover => cover + "|" + titleKey);
  }

  function setCacheEntry(map, tsMap, key, videoId, now) {
    if (!key || !/^\d{12,24}$/.test(videoId)) return false;
    const prevId = map.get(key);
    const prevAt = tsMap.get(key) || 0;
    if (prevId === videoId && (now - prevAt) < CACHE_REFRESH_WINDOW_MS) {
      return false;
    }
    if (map.has(key)) map.delete(key);
    map.set(key, videoId);
    tsMap.set(key, now);
    trimCacheMap(map, tsMap, MAX_PERSISTED_ENTRIES);
    return true;
  }

  function serializeCacheMap(map, tsMap, limit, now) {
    const entries = [];
    map.forEach((videoId, key) => {
      const at = tsMap.get(key) || now;
      if ((now - at) <= CACHE_TTL_MS && /^\d{12,24}$/.test(videoId)) {
        entries.push([key, videoId, at]);
      }
    });
    if (entries.length > limit) {
      return entries.slice(entries.length - limit);
    }
    return entries;
  }

  function persistVideoCache() {
    const storage = safeLocalStorage();
    if (!storage) return false;
    const now = Date.now();
    const writePayload = limit => {
      const payload = JSON.stringify({
        version: CACHE_VERSION,
        refs: serializeCacheMap(state.resolvedVideoRefs, state.cacheUpdatedAt.refs, limit, now),
        playUrls: serializeCacheMap(state.resolvedPlayUrls, state.cacheUpdatedAt.playUrls, limit, now),
        mediaKeys: serializeCacheMap(state.resolvedMediaKeys, state.cacheUpdatedAt.mediaKeys, limit, now)
      });
      storage.setItem(CACHE_STORAGE_KEY, payload);
    };

    try {
      writePayload(MAX_PERSISTED_ENTRIES);
      return true;
    } catch (_err) {
      try {
        const reducedLimit = Math.max(50, Math.floor(MAX_PERSISTED_ENTRIES / 2));
        trimCacheMap(state.resolvedVideoRefs, state.cacheUpdatedAt.refs, reducedLimit);
        trimCacheMap(state.resolvedPlayUrls, state.cacheUpdatedAt.playUrls, reducedLimit);
        trimCacheMap(state.resolvedMediaKeys, state.cacheUpdatedAt.mediaKeys, reducedLimit);
        writePayload(reducedLimit);
        return true;
      } catch (_retryErr) {
        return false;
      }
    }
  }

  function loadPersistedVideoCache() {
    const storage = safeLocalStorage();
    if (!storage) return false;
    state.persistedCacheLoaded = true;
    let raw = "";
    try {
      raw = storage.getItem(CACHE_STORAGE_KEY) || "";
    } catch (_err) {
      return false;
    }
    if (!raw || typeof raw !== "string") return true;

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (_err) {
      return false;
    }
    if (!parsed || typeof parsed !== "object" || parsed.version !== CACHE_VERSION) return false;

    const now = Date.now();
    const loadEntries = (list, map, tsMap, validator) => {
      if (!Array.isArray(list)) return;
      list.forEach(entry => {
        if (!Array.isArray(entry) || entry.length < 2) return;
        const key = typeof entry[0] === "string" ? entry[0].trim() : "";
        const videoId = typeof entry[1] === "string" ? entry[1].trim() : "";
        const at = Number(entry[2]) || now;
        if (!key || !/^\d{12,24}$/.test(videoId)) return;
        if ((now - at) > CACHE_TTL_MS) return;
        if (validator && !validator(key)) return;
        const existingAt = tsMap.get(key) || 0;
        if (existingAt > at) return;
        if (map.has(key)) map.delete(key);
        map.set(key, videoId);
        tsMap.set(key, at);
      });
      trimCacheMap(map, tsMap, MAX_PERSISTED_ENTRIES);
    };

    loadEntries(parsed.refs, state.resolvedVideoRefs, state.cacheUpdatedAt.refs, isValidVideoRef);
    loadEntries(parsed.playUrls, state.resolvedPlayUrls, state.cacheUpdatedAt.playUrls, key => !/[?#]/.test(key));
    loadEntries(parsed.mediaKeys, state.resolvedMediaKeys, state.cacheUpdatedAt.mediaKeys, key => key.includes("|") && !/[?#]/.test(key));
    return true;
  }

  function hydrateAllActiveContexts() {
    state.contexts.forEach(ctx => {
      (ctx && ctx.records || []).forEach(record => hydrateRecordFromResolvedRef(record));
    });
    state.competitorVideoContexts.forEach(ctx => {
      (ctx && ctx.records || []).forEach(record => hydrateRecordFromResolvedRef(record));
    });
    diagnostics.records = activeRecords().map(summariseRecord).slice(-100);
    diagnostics.competitorVideoRecords = activeCompetitorVideoRecords().map(summariseCompetitorVideoRecord).slice(0, 100);
  }

  function installStorageSyncHandler() {
    if (typeof window.addEventListener !== "function") return;
    window.addEventListener("storage", event => {
      if (!event || (event.key !== null && event.key !== CACHE_STORAGE_KEY)) return;
      loadPersistedVideoCache();
      hydrateAllActiveContexts();
    });
  }

  function hydrateRecordFromResolvedRef(record) {
    if (!record || record.targetUrl) return record;
    let cachedId = "";
    let cacheReason = "";

    if (isValidVideoRef(record.videoRef)) {
      const refId = state.resolvedVideoRefs.get(record.videoRef);
      if (refId) {
        cachedId = refId;
        cacheReason = "video_ref_cached";
      }
    }

    if (!cachedId && record.kind === "video") {
      const fingerprints = recordMediaFingerprints(record);
      const matchedIds = new Set();
      fingerprints.forEach(fp => {
        const id = state.resolvedMediaKeys.get(fp);
        if (id) matchedIds.add(id);
      });
      if (matchedIds.size === 1) {
        cachedId = matchedIds.values().next().value;
        cacheReason = "video_media_cached";
      }
    }

    if (!cachedId) return record;
    record.id = cachedId;
    record.ids = Array.from(new Set((record.ids || []).concat(cachedId)));
    record.targetUrl = "https://www.douyin.com/video/" + cachedId;
    record.targetDecision = { reason: cacheReason };
    state.cacheHydratedCount += 1;

    if (cacheReason === "video_media_cached" && isValidVideoRef(record.videoRef)) {
      if (setCacheEntry(state.resolvedVideoRefs, state.cacheUpdatedAt.refs, record.videoRef, cachedId, Date.now())) {
        persistVideoCache();
      }
    }
    return record;
  }

  function cacheResolvedVideoRef(ref, videoId) {
    const cleanRef = typeof ref === "string" ? ref.trim() : "";
    const cleanId = typeof videoId === "string" ? videoId.trim() : "";
    if (!isValidVideoRef(cleanRef) || !/^\d{12,24}$/.test(cleanId)) return "";
    const now = Date.now();
    let changed = setCacheEntry(state.resolvedVideoRefs, state.cacheUpdatedAt.refs, cleanRef, cleanId, now);

    const recordMatchingRef = record => {
      if (!record || record.videoRef !== cleanRef) return;
      hydrateRecordFromResolvedRef(record);
      recordMediaFingerprints(record).forEach(fp => {
        if (setCacheEntry(state.resolvedMediaKeys, state.cacheUpdatedAt.mediaKeys, fp, cleanId, now)) {
          changed = true;
        }
      });
    };

    state.contexts.forEach(ctx => {
      (ctx && ctx.records || []).forEach(recordMatchingRef);
    });
    state.competitorVideoContexts.forEach(ctx => {
      (ctx && ctx.records || []).forEach(recordMatchingRef);
    });
    if (changed) persistVideoCache();
    diagnostics.records = activeRecords().map(summariseRecord).slice(-100);
    diagnostics.competitorVideoRecords = activeCompetitorVideoRecords().map(summariseCompetitorVideoRecord).slice(0, 100);
    return cleanId;
  }

  function extractRefFromBodyFingerprint(fingerprint) {
    const text = String(fingerprint || "").trim();
    if (!text) return "";
    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed.ref === "string" && isValidVideoRef(parsed.ref)) {
        return parsed.ref.trim();
      }
    } catch (_err) {
      const match = text.match(/"ref"\s*:\s*"(k\d+\.[A-Za-z0-9_-]{12,})"/);
      if (match) return match[1];
    }
    return "";
  }

  function playUrlIdentity(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    try {
      const parsed = new URL(raw, window.location.href);
      const pathname = decodeURIComponent(parsed.pathname || "").replace(/\/+$/, "");
      const tosMatch = pathname.match(/(\/video\/tos\/.+)$/i);
      if (tosMatch) return tosMatch[1];
      return parsed.origin + pathname;
    } catch (_err) {
      return raw.split("#")[0].split("?")[0].replace(/\/+$/, "");
    }
  }

  function extractEntityByRefPlayUrl(payload) {
    if (!payload || typeof payload !== "object") return "";
    const video = (payload.entity && payload.entity.video)
      || (payload.data && payload.data.entity && payload.data.entity.video)
      || (payload.data && payload.data.video)
      || null;
    if (!video || typeof video !== "object") return "";
    return typeof video.play_url === "string" ? video.play_url.trim() : "";
  }

  function cacheResolvedPlayUrl(playUrl, videoId, ref) {
    const cleanId = typeof videoId === "string" ? videoId.trim() : "";
    if (!/^\d{12,24}$/.test(cleanId)) return;
    const key = playUrlIdentity(playUrl);
    if (key) {
      if (setCacheEntry(state.resolvedPlayUrls, state.cacheUpdatedAt.playUrls, key, cleanId, Date.now())) {
        persistVideoCache();
      }
    }
    state.lastEntityByRefVideo = {
      ref: typeof ref === "string" ? ref.trim() : "",
      videoId: cleanId,
      playUrlIdentity: key,
      at: Date.now()
    };
  }

  function extractEntityByRefVideoId(payload) {
    if (!payload || typeof payload !== "object") return "";
    const video = (payload.entity && payload.entity.video)
      || (payload.data && payload.data.entity && payload.data.entity.video)
      || (payload.data && payload.data.video)
      || null;
    if (!video || typeof video !== "object") return "";
    const candidate = video.video_id || video.item_id || video.aweme_id || "";
    const text = typeof candidate === "string" ? candidate.trim() : "";
    return /^\d{12,24}$/.test(text) ? text : "";
  }

  function replaceCompetitorVideoContextRecords(meta, records) {
    if (!meta || !meta.contextKey || !Array.isArray(records)) return;
    if (meta.generation !== state.latestCompetitorVideoRequestGeneration) return;

    const existing = state.competitorVideoContexts.get(meta.contextKey);
    if (existing && existing.generation === meta.generation
      && existing.records.length >= records.length) {
      return;
    }

    const byTarget = new Map();
    records.forEach(record => {
      if (!record) return;
      hydrateRecordFromResolvedRef(record);
      const key = record.targetUrl || (isValidVideoRef(record.videoRef) ? "video_ref:" + record.videoRef : "");
      if (key) byTarget.set(key, record);
    });
    const deduped = Array.from(byTarget.values());
    state.competitorVideoContexts.set(meta.contextKey, {
      generation: meta.generation,
      records: deduped
    });
    while (state.competitorVideoContexts.size > state.maxContexts) {
      state.competitorVideoContexts.delete(state.competitorVideoContexts.keys().next().value);
    }
    state.activeCompetitorVideoContextKey = meta.contextKey;
    state.activeCompetitorVideoGeneration = meta.generation;
    diagnostics.competitorVideoCount = deduped.length;
    diagnostics.competitorVideoRecords = deduped.map(summariseCompetitorVideoRecord).slice(0, 100);
    console.log("[竞品助手] 已更新竞品详情视频数据:", deduped.length);
  }

  function replaceBaiyingGraphicContextRecords(meta, records) {
    if (!meta || !meta.contextKey || !Array.isArray(records)) return;
    if (meta.generation !== state.latestBaiyingGraphicRequestGeneration) return;

    const byTarget = new Map();
    records.forEach(record => {
      if (record && record.targetUrl) byTarget.set(record.targetUrl, record);
    });
    const deduped = Array.from(byTarget.values());
    state.baiyingGraphicContexts.set(meta.contextKey, {
      generation: meta.generation,
      records: deduped
    });
    while (state.baiyingGraphicContexts.size > state.maxContexts) {
      state.baiyingGraphicContexts.delete(state.baiyingGraphicContexts.keys().next().value);
    }
    state.activeBaiyingGraphicContextKey = meta.contextKey;
    state.activeBaiyingGraphicGeneration = meta.generation;
    diagnostics.baiyingGraphicRecordCount = deduped.length;
    diagnostics.baiyingGraphicRecords = deduped.map(summariseBaiyingGraphicRecord).slice(0, 100);
    console.log("[竞品助手] 已更新百应图文榜数据:", deduped.length);
  }

  function replaceTalentContextRows(meta, rows) {
    if (!meta || !meta.contextKey || !Array.isArray(rows)) return;
    if (meta.generation !== state.latestTalentRequestGeneration) return;

    const existing = state.talentContexts.get(meta.contextKey);
    if (existing && existing.generation === meta.generation) {
      const existingCount = existing.rows.reduce((total, row) => total + ((row && row.videos && row.videos.length) || 0), 0);
      const nextCount = rows.reduce((total, row) => total + ((row && row.videos && row.videos.length) || 0), 0);
      if (existingCount >= nextCount) return;
    }

    state.talentContexts.set(meta.contextKey, {
      generation: meta.generation,
      rows
    });
    while (state.talentContexts.size > state.maxContexts) {
      state.talentContexts.delete(state.talentContexts.keys().next().value);
    }
    state.activeTalentContextKey = meta.contextKey;
    state.activeTalentGeneration = meta.generation;
    diagnostics.talentRowCount = rows.length;
    diagnostics.talentVideoCount = rows.reduce((total, row) => total + ((row && row.videos && row.videos.length) || 0), 0);
    diagnostics.talentRows = rows.map(summariseTalentRow).slice(0, 100);
    console.log("[竞品助手] 已更新达人榜单视频数据:", diagnostics.talentVideoCount);
  }

  function replaceContextRecords(meta, records) {
    if (!meta || !meta.contextKey || !Array.isArray(records)) return;
    if (meta.generation < state.activeGeneration) return;

    const deduped = new Map();
    records.forEach(record => {
      if (!record) return;
      hydrateRecordFromResolvedRef(record);
      const productTargets = (record.products || []).map(product => product.targetUrl).filter(Boolean).sort();
      const refKey = isValidVideoRef(record.videoRef) ? "video_ref:" + record.videoRef : "";
      const key = record.targetUrl || refKey || ["products", productTargets.join(","), record.title || ""].join("|");
      if (record.targetUrl || refKey || productTargets.length > 0) deduped.set(key, record);
    });
    state.contexts.set(meta.contextKey, {
      generation: meta.generation,
      records: Array.from(deduped.values())
    });
    while (state.contexts.size > state.maxContexts) {
      state.contexts.delete(state.contexts.keys().next().value);
    }
    state.activeContextKey = meta.contextKey;
    state.activeGeneration = meta.generation;
    diagnostics.parsedRecordCount = activeRecords().length;
    diagnostics.records = activeRecords().map(summariseRecord).slice(-100);
    console.log(
      "[竞品助手] 已更新当前榜单跳转数据:",
      diagnostics.parsedRecordCount,
      tailUrl(meta && meta.url)
    );
  }

  function parsePayload(meta, payload) {
    try {
      const url = (meta && meta.url) || meta || "";
      const stats = collectPayloadStats(payload);
      rememberPayloadStats(url, stats);
      if (isEntityByRefUrl(url)) {
        const ref = extractRefFromBodyFingerprint(meta && meta.bodyFingerprint);
        const videoId = extractEntityByRefVideoId(payload);
        const playUrl = extractEntityByRefPlayUrl(payload);
        const cached = ref && videoId ? cacheResolvedVideoRef(ref, videoId) : "";
        if (videoId) cacheResolvedPlayUrl(playUrl, videoId, ref);
        rememberRequest(meta, cached || videoId ? 1 : 0, stats);
        return;
      }
      if (isBaiyingGraphicRankRequest(url)) {
        if (meta && meta.responseOnly) {
          rememberRequest(meta, 0, stats);
          return;
        }
        const records = core.extractBaiyingGraphicRecordsFromResponse(url, payload);
        rememberRequest(meta, records.length, stats);
        replaceBaiyingGraphicContextRecords(meta, records);
        return;
      }
      if (isCompetitorVideoListRequest(url)) {
        const records = core.extractCompetitorVideoRecordsFromResponse(url, payload);
        rememberRequest(meta, records.length, stats);
        if (records.length === 0) {
          console.warn(
            "[竞品助手] 竞品详情视频解析为 0，字段诊断:",
            stats.idKeys || "-",
            stats.keys || "-",
            stats.samples || "-"
          );
        }
        replaceCompetitorVideoContextRecords(meta, records);
        return;
      }
      if (isTalentVideoRankRequest(url)) {
        if (meta && meta.responseOnly) {
          rememberRequest(meta, 0, stats);
          return;
        }
        const rows = core.extractTalentVideoRowsFromResponse(url, payload);
        const videoCount = rows.reduce((total, row) => total + ((row && row.videos && row.videos.length) || 0), 0);
        rememberRequest(meta, videoCount, stats);
        replaceTalentContextRows(meta, rows);
        return;
      }
      const records = core.extractRecordsFromResponse(url || "", payload);
      rememberRequest(meta, records.length, stats);
      replaceContextRecords(meta, records);
    } catch (err) {
      if (isCompetitorVideoListRequest(meta && meta.url)) {
        console.warn("[竞品助手] 竞品视频载荷处理失败:", String((err && err.message) || err));
      }
    }
  }

  function parseResponse(meta, text) {
    if (!text || typeof text !== "string") return;

    if (text.length > MAX_RESPONSE_BYTES) {
      if (isCompetitorVideoListRequest(meta && meta.url)) {
        console.warn("[竞品助手] 竞品视频响应过大:", text.length);
      }
      return;
    }
    const trimmed = text.trim();
    if (!trimmed || (trimmed[0] !== "{" && trimmed[0] !== "[")) {
      if (isCompetitorVideoListRequest(meta && meta.url)) {
        console.warn(
          "[竞品助手] 竞品视频响应不是直接 JSON:",
          text.length,
          JSON.stringify(trimmed.slice(0, 12))
        );
      }
      return;
    }

    try {
      const losslessIds = trimmed.replace(
        /("(?:item|aweme|note|article|content|video)[_-]?id"\s*:\s*)(\d{12,24})(?=\s*[,}])/gi,
        "$1\"$2\""
      );
      parsePayload(meta, JSON.parse(losslessIds));
    } catch (err) {
      if (isCompetitorVideoListRequest(meta && meta.url)) {
        console.warn("[竞品助手] 竞品视频 JSON 解析失败:", String((err && err.message) || err));
      }
    }
  }

  function requestUrlFromFetchArgs(args) {
    const first = args && args[0];

    if (typeof first === "string") return first;
    if (first && typeof first.url === "string") return first.url;

    return "";
  }

  function requestMethodFromFetchArgs(args) {
    const first = args && args[0];
    const second = args && args[1];

    if (second && second.method) return second.method;
    if (first && first.method) return first.method;

    return "GET";
  }

  function requestBodyFromFetchArgs(args) {
    const first = args && args[0];
    const second = args && args[1];

    if (second && second.body !== undefined) return second.body;
    if (first && first.body !== undefined) return first.body;

    return undefined;
  }

  function isSuccessfulJsonResponse(meta, contentType, contentLength) {
    if (!meta || !meta.contextKey) return false;
    const status = Number(meta.status || 0);
    if (status < 200 || status >= 300) return false;
    if (!/application\/(?:json|[^;]+\+json)/i.test(String(contentType || ""))) return false;
    const length = Number(contentLength || 0);
    return !Number.isFinite(length) || length <= 0 || length <= MAX_RESPONSE_BYTES;
  }

  function installXhrHook() {
    const XhrConstructor = window.XMLHttpRequest;
    if (typeof XhrConstructor !== "function" || !XhrConstructor.prototype) return;
    const currentOpen = XhrConstructor.prototype.open;
    const currentSend = XhrConstructor.prototype.send;
    if (currentOpen && currentOpen.__doudianJumpHook === "xhr-open"
      && currentSend && currentSend.__doudianJumpHook === "xhr-send") {
      diagnostics.hookHealth.xhr = "active";
      return;
    }

    const hookedOpen = function () {
      this.__doudianJumpMethod = arguments[0] || "GET";
      this.__doudianJumpUrl = arguments[1] || "";
      return currentOpen.apply(this, arguments);
    };

    const hookedSend = function () {
      if (xhrRequestMeta.has(this)) {
        return currentSend.apply(this, arguments);
      }
      const meta = {
        url: this.__doudianJumpUrl,
        method: this.__doudianJumpMethod || "GET",
        bodyKeys: summarizeBody(arguments[0])
      };
      if (!beginBusinessRequest(meta, arguments[0])) {
        return currentSend.apply(this, arguments);
      }
      xhrRequestMeta.set(this, meta);

      this.addEventListener("loadend", () => {
        xhrRequestMeta.delete(this);
        meta.status = this.status;
        const contentType = this.getResponseHeader && this.getResponseHeader("content-type");
        const contentLength = this.getResponseHeader && this.getResponseHeader("content-length");
        let responseTextLength = -1;
        let responseTextSnapshot;
        let responseSnapshot;
        try {
          responseTextSnapshot = this.responseText;
          responseTextLength = typeof responseTextSnapshot === "string" ? responseTextSnapshot.length : -2;
        } catch (_err) {
          responseTextLength = -3;
        }
        const effectiveContentLength = responseTextLength >= 0 ? responseTextLength : contentLength;
        if (!isSuccessfulJsonResponse(meta, contentType, effectiveContentLength)) return;
        if (typeof responseTextSnapshot === "string" && responseTextSnapshot) {
          parseResponse(meta, responseTextSnapshot);
          return;
        }

        try {
          responseSnapshot = this.response;
        } catch (_err) {
          responseSnapshot = undefined;
        }
        if (responseSnapshot && typeof responseSnapshot === "object") {
          parsePayload(meta, responseSnapshot);
          return;
        }

      });

      try {
        return currentSend.apply(this, arguments);
      } catch (err) {
        xhrRequestMeta.delete(this);
        throw err;
      }
    };

    hookedOpen.__doudianJumpHook = "xhr-open";
    hookedSend.__doudianJumpHook = "xhr-send";
    XhrConstructor.prototype.open = hookedOpen;
    XhrConstructor.prototype.send = hookedSend;
    diagnostics.hookHealth.xhr = "active";
  }

  function installFetchHook() {
    const currentFetch = window.fetch;
    if (typeof currentFetch !== "function") return;
    if (currentFetch.__doudianJumpHook === "fetch") {
      diagnostics.hookHealth.fetch = "active";
      return;
    }

    const hookedFetch = function () {
      const args = arguments;
      const requestMeta = {
        url: requestUrlFromFetchArgs(args),
        method: requestMethodFromFetchArgs(args),
        bodyKeys: summarizeBody(requestBodyFromFetchArgs(args))
      };
      const requestBody = requestBodyFromFetchArgs(args);
      if (!beginBusinessRequest(requestMeta, requestBody)) {
        return currentFetch.apply(this, args);
      }

      return currentFetch.apply(this, args).then(response => {
        if (response && (typeof response === "object" || typeof response === "function")) {
          responseRequestMeta.set(response, requestMeta);
        }
        requestMeta.status = response.status;
        const contentType = response.headers && response.headers.get && response.headers.get("content-type");
        const contentLength = response.headers && response.headers.get && response.headers.get("content-length");
        if (!isSuccessfulJsonResponse(requestMeta, contentType, contentLength)) return response;
        try {
          const clone = response.clone();
          internalResponseReads.add(clone);
          clone.text().then(text => {
            parseResponse(requestMeta, text);
          });
        } catch (_err) {
          // Some response bodies cannot be cloned; the original response still goes through.
        }

        return response;
      });
    };
    hookedFetch.__doudianJumpHook = "fetch";
    window.fetch = hookedFetch;
    diagnostics.hookHealth.fetch = "active";
  }

  function responseMeta(response) {
    const meta = {
      url: String((response && response.url) || ""),
      method: "GET",
      bodyKeys: "",
      status: response && response.status
    };
    if (!beginBusinessRequest(meta, undefined)) return null;
    meta.responseOnly = true;
    return meta;
  }

  function installResponseBodyHook() {
    const ResponseConstructor = window.Response;
    if (typeof ResponseConstructor !== "function" || !ResponseConstructor.prototype) return;

    const currentClone = ResponseConstructor.prototype.clone;
    if (typeof currentClone === "function" && currentClone.__doudianJumpHook !== "response-clone") {
      const hookedClone = function () {
        const clone = currentClone.apply(this, arguments);
        const meta = responseRequestMeta.get(this);
        if (meta && clone && (typeof clone === "object" || typeof clone === "function")) {
          responseRequestMeta.set(clone, meta);
        }
        return clone;
      };
      hookedClone.__doudianJumpHook = "response-clone";
      ResponseConstructor.prototype.clone = hookedClone;
    }

    ["json", "text"].forEach(method => {
      const original = ResponseConstructor.prototype[method];
      if (typeof original !== "function") return;
      if (original.__doudianJumpHook === "response-" + method) return;

      const hookedResponseMethod = function () {
        const response = this;
        if (internalResponseReads.has(response)) {
          internalResponseReads.delete(response);
          return original.apply(response, arguments);
        }
        const meta = responseRequestMeta.get(response) || responseMeta(response);
        const result = original.apply(response, arguments);
        if (!meta || !result || typeof result.then !== "function") return result;

        return result.then(payload => {
          const contentType = response.headers && response.headers.get && response.headers.get("content-type");
          const contentLength = response.headers && response.headers.get && response.headers.get("content-length");
          if (isSuccessfulJsonResponse(meta, contentType, contentLength)) {
            if (method === "json") parsePayload(meta, payload);
            else parseResponse(meta, payload);
          }
          return payload;
        });
      };
      hookedResponseMethod.__doudianJumpHook = "response-" + method;
      ResponseConstructor.prototype[method] = hookedResponseMethod;
    });
    diagnostics.hookHealth.response = "active";
  }

  function consumeClipboardWrite(value) {
    const capture = state.clipboardCapture;
    if (!capture) return;
    if (capture.clickToken !== state.clickToken || Date.now() > capture.deadline) {
      if (state.clipboardCapture === capture) state.clipboardCapture = null;
      return;
    }

    const id = extractGraphicIdFromText(value) || extractLongIdFromText(value);
    if (!id) return;

    state.clipboardCapture = null;
    capture.onId(id);
  }

  function installClipboardWriteHook() {
    const clipboard = navigator.clipboard;
    if (!clipboard || typeof clipboard.writeText !== "function") return;
    if (clipboard.writeText.__doudianJumpHook === "clipboard-write") return;

    const originalWriteText = clipboard.writeText;
    const hookedWriteText = function (value) {
      consumeClipboardWrite(value);
      return originalWriteText.apply(this, arguments);
    };
    hookedWriteText.__doudianJumpHook = "clipboard-write";

    try {
      clipboard.writeText = hookedWriteText;
      diagnostics.hookHealth.clipboardWrite = "active";
    } catch (_err) {
      diagnostics.hookHealth.clipboardWrite = "unavailable";
    }
  }

  function guardWritableMethod(target, name) {
    if (!target) return;
    const descriptor = Object.getOwnPropertyDescriptor(target, name);
    const targetGuards = guardedProperties.get(target);
    const activeGuard = targetGuards && targetGuards.get(name);
    if (activeGuard && descriptor
      && descriptor.get === activeGuard.get
      && descriptor.set === activeGuard.set) {
      return;
    }
    if (descriptor && !descriptor.configurable) return;

    let current = target[name];
    try {
      const get = function () {
        return current;
      };
      const set = function (next) {
        current = next;
        if (!state.installingHooks) {
          installHooks();
          installHookGuards();
        }
      };
      Object.defineProperty(target, name, {
        configurable: true,
        enumerable: descriptor ? descriptor.enumerable : true,
        get,
        set
      });
      const guards = targetGuards || new Map();
      guards.set(name, { get, set });
      if (!targetGuards) guardedProperties.set(target, guards);
    } catch (_err) {
      // Keep the initial hook even when a browser-owned property cannot be guarded.
    }
  }

  function installHookGuards() {
    guardWritableMethod(window, "fetch");
    guardWritableMethod(window, "XMLHttpRequest");
    guardWritableMethod(window, "Response");
    const XhrConstructor = window.XMLHttpRequest;
    if (typeof XhrConstructor === "function" && XhrConstructor.prototype) {
      guardWritableMethod(XhrConstructor.prototype, "open");
      guardWritableMethod(XhrConstructor.prototype, "send");
    }
  }

  function installHooks() {
    if (state.installingHooks) return;
    state.installingHooks = true;
    try {
      installXhrHook();
      installFetchHook();
      installResponseBodyHook();
      installClipboardWriteHook();
    } finally {
      state.installingHooks = false;
    }
  }

  function openTarget(record) {
    if (!record || !record.targetUrl) return false;

    diagnostics.lastOpenUrl = record.targetUrl;
    window.open(record.targetUrl, "_blank", "noopener,noreferrer");
    console.log("[竞品助手] 打开链接:", record.targetUrl);
    return true;
  }

  function resolveVideoRefToUrl(videoRef) {
    const cleanRef = typeof videoRef === "string" ? videoRef.trim() : "";
    if (!isValidVideoRef(cleanRef)) return Promise.resolve("");
    const cachedId = state.resolvedVideoRefs.get(cleanRef);
    if (cachedId) return Promise.resolve("https://www.douyin.com/video/" + cachedId);

    const existingPromise = state.pendingVideoRefResolves.get(cleanRef);
    if (existingPromise) return existingPromise;

    if (typeof window.fetch !== "function") return Promise.resolve("");

    let fetchPromise;
    try {
      fetchPromise = window.fetch("/compass_api/shop/common/market/entity_by_ref", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ref: cleanRef, access_type: 1 })
      });
    } catch (err) {
      console.warn("[竞品助手] entity_by_ref 发起失败:", String((err && err.message) || err));
      return Promise.resolve("");
    }

    const promise = Promise.resolve(fetchPromise)
      .then(res => {
        if (!res || Number(res.status || 0) < 200 || Number(res.status || 0) >= 300) return "";
        const reader = typeof res.text === "function"
          ? res.text()
          : (typeof res.clone === "function" ? res.clone().text() : "");
        return Promise.resolve(reader);
      })
      .then(text => {
        if (!text || typeof text !== "string") return "";
        const lossless = text.replace(
          /("(?:item|aweme|note|article|content|video)[_-]?id"\s*:\s*)(\d{12,24})(?=\s*[,}])/gi,
          "$1\"$2\""
        );
        const payload = JSON.parse(lossless);
        const videoId = extractEntityByRefVideoId(payload);
        const playUrl = extractEntityByRefPlayUrl(payload);
        if (!videoId) return "";
        cacheResolvedVideoRef(cleanRef, videoId);
        cacheResolvedPlayUrl(playUrl, videoId, cleanRef);
        return "https://www.douyin.com/video/" + videoId;
      })
      .catch(err => {
        console.warn("[竞品助手] entity_by_ref 解析异常:", String((err && err.message) || err));
        return "";
      })
      .finally(() => {
        state.pendingVideoRefResolves.delete(cleanRef);
      });

    state.pendingVideoRefResolves.set(cleanRef, promise);
    return promise;
  }

  function openTargetOrResolveRef(record) {
    if (!record) return false;
    hydrateRecordFromResolvedRef(record);
    if (record.targetUrl) {
      const reason = record.targetDecision && record.targetDecision.reason;
      if (reason === "video_ref_cached" || reason === "video_media_cached") {
        state.cacheHitOpens += 1;
      }
      return openTarget(record);
    }
    if (!isValidVideoRef(record.videoRef)) return false;

    const pendingWindow = window.open("about:blank", "_blank");
    if (pendingWindow) {
      try {
        pendingWindow.opener = null;
      } catch (_err) {
        // Ignore non-writable opener in test/sandboxed environments.
      }
    }

    resolveVideoRefToUrl(record.videoRef).then(targetUrl => {
      if (!targetUrl) {
        if (pendingWindow && !pendingWindow.closed && typeof pendingWindow.close === "function") {
          try { pendingWindow.close(); } catch (_err) {}
        }
        console.warn("[竞品助手] 未能从 video_ref 解析出有效视频 ID:", record.videoRef);
        return;
      }

      hydrateRecordFromResolvedRef(record);
      diagnostics.lastOpenUrl = targetUrl;
      if (pendingWindow && !pendingWindow.closed && pendingWindow.location) {
        if (typeof pendingWindow.location.replace === "function") {
          pendingWindow.location.replace(targetUrl);
        } else {
          pendingWindow.location.href = targetUrl;
        }
      } else {
        window.open(targetUrl, "_blank", "noopener,noreferrer");
      }
      console.log("[竞品助手] 解析 video_ref 打开链接:", targetUrl);
    });
    return true;
  }

  function productFromDirectHref(href) {
    try {
      const parsed = new URL(String(href || ""), window.location.href);
      const id = parsed.searchParams.get("id") || "";
      if (parsed.hostname !== "haohuo.jinritemai.com") return null;
      if (parsed.pathname !== "/ecommerce/trade/detail/index.html") return null;
      return productFromId(id);
    } catch (_err) {
      return null;
    }
  }

  function productFromId(id) {
    const value = String(id || "");
    if (!/^\d{12,24}$/.test(value)) return null;

    return {
      id: value,
      targetUrl: "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id="
        + value
        + "&origin_type=buyin_profile_other",
      imageKeys: []
    };
  }

  function collectBoundImageValues(value, output, depth) {
    if (depth > 3 || output.length >= 30 || value === null || value === undefined) return;
    if (typeof value === "string") {
      output.push(value);
      return;
    }
    if (!Array.isArray(value) && typeof value !== "object") return;

    Object.keys(value).slice(0, 30).forEach(key => {
      try {
        collectBoundImageValues(value[key], output, depth + 1);
      } catch (_err) {
        // Ignore inaccessible framework fields.
      }
    });
  }

  function productFromBoundDomState(productClick) {
    if (!productClick || !productClick.image) return null;

    const clickedImage = core.normalizeImageUrl(
      productClick.image.currentSrc || productClick.image.src || ""
    );
    if (!clickedImage) return null;

    const nodes = [];
    let current = productClick.image;
    for (let depth = 0; current && depth < 6; depth += 1) {
      nodes.push(current);
      if (current === productClick.cell) break;
      current = current.parentElement;
    }
    if (productClick.wrapper && !nodes.includes(productClick.wrapper)) nodes.push(productClick.wrapper);

    const roots = [];
    const customPropertyNames = new Set();
    nodes.forEach(node => {
      let names = [];
      try {
        names = Object.getOwnPropertyNames(node);
      } catch (_err) {
        return;
      }

      names.filter(name => /^__(?:react|vue|svelte|preact|solid)/i.test(name)).forEach(name => {
        customPropertyNames.add(name.replace(/\$.*/, "$"));
        try {
          roots.push(node[name]);
        } catch (_err) {
          // Ignore inaccessible framework fields.
        }
      });
    });

    const stack = roots.map(value => ({ value, depth: 0 }));
    const seen = new Set();
    const productIds = new Set();
    const keySamples = new Set();
    let matchingObjects = 0;
    let visited = 0;

    while (stack.length > 0 && visited < 600) {
      const item = stack.pop();
      const value = item.value;
      if (!value || (typeof value !== "object" && typeof value !== "function")) continue;
      if (seen.has(value) || item.depth > 8) continue;
      seen.add(value);
      visited += 1;

      let keys = [];
      try {
        keys = Object.keys(value).slice(0, 100);
      } catch (_err) {
        continue;
      }

      const directIds = [];
      const imageValues = [];
      keys.forEach(key => {
        let child;
        try {
          child = value[key];
        } catch (_err) {
          return;
        }

        const normalizedKey = String(key || "").toLowerCase().replace(/[_\-\s]/g, "");
        if (/(product|goods|commodity|item|image|img|pic|cover|url|id)/i.test(normalizedKey)) {
          keySamples.add(normalizedKey);
        }
        if (/^(productid|goodsid|commodityid)$/.test(normalizedKey) && /^\d{12,24}$/.test(String(child || ""))) {
          directIds.push(String(child));
        }
        if (/(image|img|pic|cover)/i.test(normalizedKey)) {
          collectBoundImageValues(child, imageValues, 0);
        }

        if (/^(child|sibling|stateNode|_owner)$/.test(key)) return;
        if (child && (typeof child === "object" || typeof child === "function")) {
          stack.push({ value: child, depth: item.depth + 1 });
        }
      });

      const imageMatches = imageValues.some(value => core.normalizeImageUrl(value) === clickedImage);
      if (imageMatches) {
        matchingObjects += 1;
        directIds.forEach(id => productIds.add(id));
      }
    }

    diagnostics.lastBoundProductProbe = {
      customPropertyNames: Array.from(customPropertyNames).slice(0, 12),
      rootCount: roots.length,
      visited,
      matchingObjects,
      productIds: Array.from(productIds).slice(0, 5),
      keySamples: Array.from(keySamples).slice(0, 20)
    };
    if (productIds.size !== 1) return null;
    return productFromId(productIds.values().next().value);
  }

  function findCachedRecordById(id) {
    const value = String(id || "");
    if (!value) return null;

    const records = activeRecords();
    for (let index = 0; index < records.length; index += 1) {
      const record = records[index];
      if (!record) continue;

      const ids = (record.ids || []).concat(record.id || []);
      if (ids.some(item => String(item || "") === value)) return record;
    }

    return null;
  }

  function makeGraphicRecordFromId(id, reason) {
    return {
      kind: "graphic",
      id,
      ids: [id],
      title: "",
      targetUrl: "https://www.douyin.com/note/" + id,
      candidateUrls: [],
      targetDecision: {
        reason: reason || "dom_graphic_id_note_fallback"
      },
      imageKeys: [],
      sourceUrl: "dom-copy-id"
    };
  }

  function recordFromGraphicId(id, reason) {
    return findCachedRecordById(id) || makeGraphicRecordFromId(id, reason);
  }

  function rowContainerFromElement(element) {
    if (!element || !element.closest) return null;

    const semanticRow = element.closest([
      "tr",
      "[role='row']",
      "[data-row-key]",
      ".ant-table-row",
      ".semi-table-row",
      ".rank-item",
      ".rank-card",
      ".card",
      "li"
    ].join(","));
    if (semanticRow) return semanticRow;

    let current = element;
    for (let depth = 0; current && current !== document.documentElement && depth < 10; depth += 1) {
      if (current.querySelectorAll && findCopyIdElement(current)) {
        return current;
      }
      current = current.parentElement;
    }

    return null;
  }

  function findProductImageClick(target) {
    if (!target || !target.closest) return null;

    const productWrapper = target.closest("[class*='product'],[class*='goods'],[class*='commodity']");
    let image = String(target.tagName || "").toLowerCase() === "img" ? target : null;
    if (!image && productWrapper && productWrapper.querySelectorAll) {
      const wrapperImages = Array.from(productWrapper.querySelectorAll("img"));
      if (wrapperImages.length === 1) image = wrapperImages[0];
    }
    if (!image) return null;

    const cell = target.closest("td,[role='cell']");
    const row = cell && rowContainerFromElement(cell);
    if (!cell || !row) return null;

    const table = cell.closest && cell.closest("table");
    const headers = table && table.querySelectorAll ? Array.from(table.querySelectorAll("thead th")) : [];
    const header = headers[Number(cell.cellIndex)];
    const headerText = elementSignalText(header);
    if (header && !/关联商品/.test(String(headerText || ""))) return null;
    if (!header && !productWrapper) return null;

    const link = target.closest("a[href]") || (image.closest && image.closest("a[href]"));
    return {
      cell,
      row,
      wrapper: productWrapper,
      image,
      directHref: String((link && (link.href || (link.getAttribute && link.getAttribute("href")))) || "")
    };
  }

  function elementSignalText(element) {
    if (!element) return "";

    const attrs = ["title", "aria-label", "alt", "data-clipboard-text", "data-copy-text", "data-id", "data-item-id", "data-note-id"];
    const parts = [element.innerText, element.textContent];

    if (element.getAttribute) {
      attrs.forEach(name => {
        const value = element.getAttribute(name);
        if (value) parts.push(value);
      });
    }

    return parts.filter(Boolean).join(" ");
  }

  function isTalentRankVideoPage() {
    try {
      const parsed = new URL(String(window.location.href || ""), "https://compass.jinritemai.com/");
      const bodyText = String((document.body && document.body.innerText) || "");
      return parsed.pathname === "/shop/chance/rank-talent"
        && /短视频带货榜/.test(bodyText)
        && /TOP20短视频/.test(bodyText);
    } catch (_err) {
      return false;
    }
  }

  function isTalentVideoCell(cell) {
    if (!cell || !cell.closest) return false;
    const table = cell.closest("table");
    const headers = table && table.querySelectorAll ? Array.from(table.querySelectorAll("thead th")) : [];
    const header = headers[Number(cell.cellIndex)];
    return Boolean(header && /TOP20短视频/.test(elementSignalText(header)));
  }

  function talentAuthorNameFromDom(rowElement) {
    if (!rowElement || !rowElement.closest || !rowElement.querySelectorAll) return "";
    const table = rowElement.closest("table");
    const headers = table && table.querySelectorAll ? Array.from(table.querySelectorAll("thead th")) : [];
    const accountIndex = headers.findIndex(header => /帐号/.test(elementSignalText(header)));
    if (accountIndex < 0) return "";

    const cells = Array.from(rowElement.querySelectorAll("td"));
    const accountCell = cells[accountIndex];
    const lines = String((accountCell && (accountCell.innerText || accountCell.textContent)) || "")
      .split(/\n+/)
      .map(line => line.replace(/\s+/g, " ").trim())
      .filter(line => line && !/^粉丝数[：:]/.test(line));
    return lines[0] || "";
  }

  function talentRowFromDom(rowElement) {
    if (!rowElement) return null;
    const text = String((rowElement.innerText || rowElement.textContent) || "").replace(/\s+/g, " ").trim();
    const rows = activeTalentRows();
    if (!text || rows.length === 0) return null;

    const rankMatch = text.match(/^(\d{1,5})(?:\s|$)/);
    const rank = rankMatch ? Number(rankMatch[1]) : null;
    const namedRows = rows.filter(row => row.authorName);
    if (namedRows.length > 0) {
      const domAuthorName = talentAuthorNameFromDom(rowElement);
      if (!domAuthorName) return null;
      const namedMatches = namedRows.filter(row => {
        if (String(row.authorName).replace(/\s+/g, " ").trim() !== domAuthorName) return false;
        if (rank === null || row.rank === "" || row.rank === null || row.rank === undefined) return true;
        return Number(row.rank) === rank;
      });
      if (namedMatches.length === 1) return namedMatches[0];
    }

    const coverMatch = talentRowFromVisibleCovers(rowElement, rows, rank);
    if (coverMatch) return coverMatch;
    if (namedRows.length > 0) return null;

    const rankMatches = rank === null ? [] : rows.filter(row => Number(row.rank) === rank);
    return rankMatches.length === 1 ? rankMatches[0] : null;
  }

  function imageIdentity(value) {
    const normalized = core.normalizeImageUrl(value);
    if (!normalized) return "";

    try {
      const parsed = new URL(normalized);
      if (!/(?:douyinpic\.com|byteimg\.com|pstatp\.com)$/i.test(parsed.hostname)) {
        return normalized;
      }
      const path = decodeURIComponent(parsed.pathname);
      return path.replace(/~tplv-[^/]+$/i, "");
    } catch (_err) {
      return normalized;
    }
  }

  function elementImageIdentities(element) {
    if (!element || !element.querySelectorAll) return [];
    const identities = [];
    Array.from(element.querySelectorAll("img")).forEach(image => {
      [image.currentSrc, image.src].forEach(value => {
        const identity = imageIdentity(value);
        if (identity) identities.push(identity);
      });
    });
    return Array.from(new Set(identities));
  }

  function talentRowFromVisibleCovers(rowElement, rows, rank) {
    if (!rowElement || !rowElement.closest || !rowElement.querySelectorAll) return null;
    const table = rowElement.closest("table");
    const headers = table && table.querySelectorAll ? Array.from(table.querySelectorAll("thead th")) : [];
    const videoIndex = headers.findIndex(header => /TOP20短视频/.test(elementSignalText(header)));
    const cells = Array.from(rowElement.querySelectorAll("td"));
    const videoCell = videoIndex >= 0 ? cells[videoIndex] : null;
    const wrappers = videoCell && videoCell.querySelectorAll
      ? Array.from(videoCell.querySelectorAll("[class*='videoWrapper']")).slice(0, 2)
      : [];
    if (wrappers.length !== 2) return null;

    const observedByPosition = wrappers.map(wrapper => new Set(elementImageIdentities(wrapper)));
    if (observedByPosition.some(observed => observed.size === 0)) return null;

    const candidates = rows.filter(row => {
      if (rank !== null && row.rank !== "" && row.rank !== null && row.rank !== undefined
        && Number(row.rank) !== rank) {
        return false;
      }
      return observedByPosition.every((observed, position) => {
        const videos = (row.videos || []).filter(video => Number(video.index) === position);
        if (videos.length !== 1) return false;
        return (videos[0].imageKeys || []).map(imageIdentity).some(identity => observed.has(identity));
      });
    });

    return candidates.length === 1 ? candidates[0] : null;
  }

  function talentVideoAtPosition(row, position, evidenceElement) {
    if (!row || !Array.isArray(row.videos)) return null;
    const matches = row.videos.filter(video => Number(video.index) === Number(position));
    if (matches.length !== 1) return null;

    const video = matches[0];
    const expected = new Set((video.imageKeys || []).map(imageIdentity).filter(Boolean));
    const observed = elementImageIdentities(evidenceElement);
    if (expected.size === 0 || !observed.some(identity => expected.has(identity))) return null;
    if (!/^\d{12,24}$/.test(String(video.id || ""))) return null;
    if (video.targetUrl !== "https://www.douyin.com/video/" + video.id) return null;
    return video;
  }

  function talentPortalVideoAtPosition(row, position, evidenceElement) {
    const video = talentVideoAtPosition(row, position, evidenceElement);
    if (!video) return null;

    const observed = new Set(elementImageIdentities(evidenceElement));
    const matchedIdentities = (video.imageKeys || [])
      .map(imageIdentity)
      .filter(identity => identity && observed.has(identity));
    if (matchedIdentities.length === 0) return null;

    const conflictingRow = activeTalentRows().some(candidateRow => {
      if (candidateRow === row) return false;
      return (candidateRow.videos || []).some(candidateVideo => {
        return (candidateVideo.imageKeys || []).map(imageIdentity).some(identity => matchedIdentities.includes(identity));
      });
    });
    return conflictingRow ? null : video;
  }

  function normalizeTalentTitle(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function talentHoverCardVideoAtPosition(row, position, tip) {
    const video = talentPortalVideoAtPosition(row, position, tip);
    if (!video || !tip || !tip.querySelector) return null;

    const titleNode = tip.querySelector("[class*='videoName']");
    const cardTitle = normalizeTalentTitle(titleNode && (titleNode.innerText || titleNode.textContent));
    const expectedTitle = normalizeTalentTitle(video.title);
    if (!cardTitle || !expectedTitle || cardTitle !== expectedTitle) return null;

    const observed = new Set(elementImageIdentities(tip));
    const indistinguishable = (row.videos || []).some(candidate => {
      if (Number(candidate.index) === Number(position)) return false;
      if (normalizeTalentTitle(candidate.title) !== expectedTitle) return false;
      return (candidate.imageKeys || []).map(imageIdentity).some(identity => observed.has(identity));
    });
    return indistinguishable ? null : video;
  }

  function talentTriggerBinding(trigger, kind) {
    if (!trigger || !trigger.closest || !isTalentRankVideoPage()) return null;
    const cell = trigger.closest("td");
    const rowElement = trigger.closest("tr");
    if (!isTalentVideoCell(cell) || !rowElement) return null;
    const row = talentRowFromDom(rowElement);
    if (!row) return null;

    let position = null;
    if (kind === "direct") {
      const wrappers = Array.from(cell.querySelectorAll("[class*='videoWrapper']"));
      position = wrappers.indexOf(trigger);
      if (position < 0 || position > 1) return null;
    }

    return {
      token: ++state.talentHoverToken,
      kind,
      row,
      position,
      contextKey: state.activeTalentContextKey,
      generation: state.activeTalentGeneration,
      deadline: Date.now() + 10000
    };
  }

  function currentTalentHoverBinding(kind) {
    const binding = state.talentHoverBinding;
    if (!binding || binding.kind !== kind) return null;
    if (binding.token !== state.talentHoverToken) return null;
    if (binding.deadline < Date.now()) return null;
    if (binding.contextKey !== state.activeTalentContextKey) return null;
    if (binding.generation !== state.activeTalentGeneration) return null;
    return binding;
  }

  function installTalentHoverHandler() {
    document.addEventListener("mouseover", event => {
      if (!event || !event.target || !event.target.closest) return;

      const playerTitle = event.target.closest(".ecom-dorami-video-title,[class*='dorami-video-title']");
      if (playerTitle && playerTitle.style) {
        const playerContainer = playerTitle.closest(".ecom-dorami-video-container,[class*='dorami-video-container']");
        if (playerContainer && playerContainer.querySelector && playerContainer.querySelector("video")) {
          if (playerTitle.style.cursor !== "pointer") playerTitle.style.cursor = "pointer";
          if (playerTitle.setAttribute && !playerTitle.getAttribute("title")) {
            playerTitle.setAttribute("title", "点击跳转到抖音原视频");
          }
        }
      }

      if (!isTalentRankVideoPage()) return;

      const direct = event.target.closest("[class*='videoWrapper']");
      if (direct) {
        state.talentHoverBinding = talentTriggerBinding(direct, "direct");
        return;
      }

      const more = event.target.closest("[class*='moreVideo']");
      if (more) {
        state.talentHoverBinding = talentTriggerBinding(more, "more");
      }
    }, true);
  }

  function talentMatchResult(record, reason) {
    return {
      claimed: true,
      reason,
      record: record || null
    };
  }

  function findTalentVideoClick(target) {
    if (!isTalentRankVideoPage() || !target || !target.closest) return null;

    const direct = target.closest("[class*='videoWrapper']");
    if (direct) {
      const binding = talentTriggerBinding(direct, "direct");
      const record = binding && talentVideoAtPosition(binding.row, binding.position, direct);
      return talentMatchResult(record, record
        ? "talent_direct_video"
        : binding ? "talent_direct_evidence_mismatch" : "talent_direct_binding_missing");
    }

    const more = target.closest("[class*='moreVideo']");
    if (more) {
      return talentMatchResult(null, "talent_more_passthrough");
    }

    const gridItem = target.closest("[class*='videoItem']");
    const grid = gridItem && gridItem.closest && gridItem.closest("[class*='coverList']");
    if (gridItem && grid && grid.querySelectorAll) {
      const binding = currentTalentHoverBinding("more");
      const position = Array.from(grid.querySelectorAll("[class*='videoItem']")).indexOf(gridItem);
      const record = binding && position >= 0
        ? talentPortalVideoAtPosition(binding.row, position, gridItem)
        : null;
      return talentMatchResult(record, record ? "talent_more_grid_video" : "talent_more_grid_unresolved");
    }

    const tip = target.closest("[class*='videoTip']");
    if (tip) {
      const binding = currentTalentHoverBinding("direct");
      const record = binding
        ? talentHoverCardVideoAtPosition(binding.row, binding.position, tip)
        : null;
      return talentMatchResult(record, record ? "talent_hover_video" : "talent_hover_unresolved");
    }

    return null;
  }

  function isBaiyingGraphicInfoCell(cell) {
    if (!cell || !cell.closest) return false;
    const table = cell.closest("table");
    const headers = table && table.querySelectorAll ? Array.from(table.querySelectorAll("thead th")) : [];
    const header = headers[Number(cell.cellIndex)];
    return Boolean(header && /图文信息/.test(elementSignalText(header)));
  }

  function findBaiyingGraphicClick(target) {
    if (!isBaiyingGraphicRankRoute() || !target || !target.closest) return null;

    const cover = target.closest("[class*='videoCover'],[class*='graphicCover']");
    const title = target.closest("[class*='info-card-title-content'],[class*='graphicTitle']");
    const surface = cover || title;
    if (!surface) return null;

    const cell = target.closest("td,[role='cell']");
    const row = target.closest("tr,[role='row']");
    if (!cell || !row || !isBaiyingGraphicInfoCell(cell)) {
      return { claimed: true, reason: "baiying_graphic_surface_outside_info", record: null, snapshot: null };
    }

    const snapshot = core.createSnapshotFromElement(target);
    const result = core.explainBaiyingGraphicMatchForSnapshot(snapshot, activeBaiyingGraphicRecords());
    return {
      claimed: true,
      reason: (result && result.reason) || "baiying_graphic_unresolved",
      record: result && result.record || null,
      snapshot
    };
  }

  function isCompetitorVideoInfoCell(cell) {
    if (!cell || !cell.closest) return false;
    const table = cell.closest("table");
    const headers = table && table.querySelectorAll ? Array.from(table.querySelectorAll("thead th")) : [];
    const header = headers[Number(cell.cellIndex)];
    return Boolean(header && /短视频信息/.test(elementSignalText(header)));
  }

  function findCompetitorVideoClick(target) {
    if (!isCompetitorVideoDetailRoute() || !target || !target.closest) return null;

    const title = target.closest("[class*='title']");
    if (!title) return null;
    const cell = target.closest("td,[role='cell']");
    const row = target.closest("tr,[role='row']");
    if (!cell || !row || !isCompetitorVideoInfoCell(cell)) return null;

    const images = cell.querySelectorAll ? Array.from(cell.querySelectorAll("img")) : [];
    const cover = images[0];
    const coverUrl = cover && (cover.currentSrc || cover.src || "");
    const snapshot = core.createSnapshotFromElement(target);
    const result = core.explainCompetitorVideoMatchForSnapshot(
      coverUrl,
      snapshot,
      activeCompetitorVideoRecords()
    );
    return {
      claimed: true,
      reason: (result && result.reason) || "competitor_video_unresolved",
      record: result && result.record || null,
      snapshot
    };
  }

  function findCopyIdElement(container) {
    if (!container || !container.querySelectorAll) return null;

    const nodes = Array.from(container.querySelectorAll("*")).slice(0, 500);
    const candidates = nodes.filter(node => {
      const text = elementSignalText(node);
      if (/图文\s*ID\s*["“]?\d{12,24}/i.test(text)) return true;
      if (/点击复制.*ID|复制.*ID/i.test(text)) return true;
      if (/^\s*ID\s*$/i.test(text)) return true;
      return false;
    });

    return candidates.find(node => !candidates.some(other => other !== node && node.contains && node.contains(other))) || null;
  }

  function extractGraphicIdFromText(text) {
    const value = String(text || "");
    const strong = value.match(/图文\s*ID\s*["“]?(\d{12,24})/i);
    if (strong) return strong[1];

    const note = value.match(/(?:note|article|graphic|图文)[^\d]{0,30}(\d{12,24})/i);
    if (note) return note[1];

    return "";
  }

  function extractLongIdFromText(text) {
    const match = String(text || "").match(/\b\d{12,24}\b/);
    return match ? match[0] : "";
  }

  function findGraphicIdNearElement(element, boundary) {
    if (!element) return "";

    let current = element;
    for (let i = 0; current && i < 4; i += 1) {
      const id = extractGraphicIdFromText(elementSignalText(current));
      if (id) return id;
      if (current === boundary) break;
      current = current.parentElement;
    }

    return "";
  }

  function readClipboardText() {
    if (!navigator.clipboard || typeof navigator.clipboard.readText !== "function") {
      return Promise.resolve("");
    }

    return navigator.clipboard.readText().catch(() => "");
  }

  function pollGraphicIdAfterCopy(clickToken, deadline, clipboardBefore, onDone) {
    if (clickToken !== state.clickToken) return;
    if (Date.now() >= deadline) {
      onDone("");
      return;
    }

    readClipboardText().then(text => {
      if (clickToken !== state.clickToken) return;
      const clipboardId = extractGraphicIdFromText(text) || extractLongIdFromText(text);
      if (clipboardId && String(text || "") !== String(clipboardBefore || "")) {
        onDone(clipboardId);
        return;
      }

      setTimeout(() => pollGraphicIdAfterCopy(clickToken, deadline, clipboardBefore, onDone), 40);
    });
  }

  function openFromCopyIdControl(event, snapshot, clickToken) {
    const row = rowContainerFromElement(event.target);
    if (!row) return false;

    const copyElement = findCopyIdElement(row);
    if (!copyElement) return false;

    const immediateId = findGraphicIdNearElement(copyElement, row);
    if (immediateId) {
      const record = recordFromGraphicId(immediateId, "dom_graphic_id_note_fallback");
      diagnostics.lastMatch = {
        reason: "dom_graphic_id",
        record: summariseRecord(record)
      };
      openTarget(record);
      return true;
    }

    const text = String((snapshot && snapshot.text) || "");
    if (!/图文|note|article|graphic|image[_-]?text|photo/i.test(text)) return false;

    diagnostics.lastMatch = { reason: "pending_dom_copy_id", record: null };
    let completed = false;
    const finishWithId = (id, reason) => {
      if (completed || clickToken !== state.clickToken) return;
      completed = true;
      if (state.clipboardCapture && state.clipboardCapture.clickToken === clickToken) {
        state.clipboardCapture = null;
      }

      const record = recordFromGraphicId(id, reason);
      diagnostics.lastMatch = { reason, record: summariseRecord(record) };
      openTarget(record);
      console.log("[竞品助手] 通过页面图文ID打开链接:", record.targetUrl);
    };

    state.clipboardCapture = {
      clickToken,
      deadline: Date.now() + 1800,
      onId(id) {
        finishWithId(id, "dom_copy_write_id");
      }
    };

    const clipboardBeforePromise = readClipboardText();
    internalClick = true;
    try {
      copyElement.click();
    } finally {
      internalClick = false;
    }

    Promise.race([
      clipboardBeforePromise,
      new Promise(resolve => setTimeout(() => resolve(""), 120))
    ]).then(clipboardBefore => {
      if (completed || clickToken !== state.clickToken) return;
      pollGraphicIdAfterCopy(clickToken, Date.now() + 1800, clipboardBefore, id => {
        if (completed || clickToken !== state.clickToken) return;
        if (!id) {
          if (state.clipboardCapture && state.clipboardCapture.clickToken === clickToken) {
            state.clipboardCapture = null;
          }
          diagnostics.lastMatch = { reason: "dom_copy_id_not_found", record: null };
          return;
        }

        finishWithId(id, "dom_copy_id");
      });
    });

    return true;
  }

  function shouldPreferGraphicDomId(event, snapshot, record) {
    if (!record || record.kind !== "video") return false;
    const reason = record.targetDecision && record.targetDecision.reason;
    if (reason === "explicit_video_url" || reason === "strong_video_signal") return false;
    if (!/图文|note|article|graphic|image[_-]?text|photo/i.test(String((snapshot && snapshot.text) || ""))) {
      return false;
    }

    const row = rowContainerFromElement(event.target);
    return Boolean(row && findCopyIdElement(row));
  }

  function shouldHandleClick(event) {
    if (internalClick) return false;
    if (!event || event.defaultPrevented) return false;
    if (event.button !== undefined && event.button !== 0) return false;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    if (core.classifyJumpIntent && core.classifyJumpIntent(event.target) !== "content") return false;
    if (!core.classifyJumpIntent && core.shouldIgnoreClickTarget && core.shouldIgnoreClickTarget(event.target)) return false;

    return true;
  }

  function isPlainLeftClick(event) {
    if (!event || event.defaultPrevented) return false;
    if (event.button !== undefined && event.button !== 0) return false;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    return true;
  }

  function handleProductClick(event, productClick) {
    const clickToken = ++state.clickToken;
    if (state.clipboardCapture && state.clipboardCapture.clickToken !== clickToken) {
      state.clipboardCapture = null;
    }

    const snapshot = core.createSnapshotFromElement(productClick.image);
    const directProduct = productFromDirectHref(productClick.directHref);
    let result = directProduct
      ? { reason: "direct_product_href", product: directProduct }
      : core.explainProductMatchForSnapshot(
          productClick.image.currentSrc || productClick.image.src || "",
          snapshot,
          activeRecords()
        );
    if (!result || !result.product) {
      const boundProduct = productFromBoundDomState(productClick);
      if (boundProduct) {
        result = { reason: "bound_product_state", product: boundProduct };
      }
    }

    diagnostics.lastClickSnapshot = snapshot;
    diagnostics.lastProductMatch = {
      reason: (result && result.reason) || "product_id_missing",
      product: summariseProduct(result && result.product)
    };

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    if (result && result.product) {
      openTarget(result.product);
    } else {
      console.warn("[竞品助手] 商品图片匹配失败:", JSON.stringify(diagnostics.lastBoundProductProbe || {}));
    }
  }

  function isProductRankVideoColumnClick(target) {
    if (!isProductRankRoute() || !target || !target.closest) return false;
    const cell = target.closest("td,[role='cell']");
    if (cell) {
      const table = cell.closest && cell.closest("table");
      const headers = table && table.querySelectorAll ? Array.from(table.querySelectorAll("thead th")) : [];
      const header = headers[Number(cell.cellIndex)];
      if (header && /带货短视频/.test(elementSignalText(header))) return true;
    }
    // Also allow native preview playback inside "+N" popover video lists on rank-product
    if (target.closest("[class*='cover-'],[class*='playIcon'],[class*='videoWrapper'],[class*='videoItem']")) {
      return true;
    }
    return false;
  }

  function isContentVideoCoverPlayClick(target, record) {
    if (!isContentVideoRankRoute() || !target || !target.closest) return false;
    if (target.closest("[class*='title']")) return false;

    const isImgTarget = String(target.tagName || "").toLowerCase() === "img";
    const isCoverWrapper = Boolean(
      target.closest("[class*='cover'],[class*='poster'],[class*='thumb'],[class*='playIcon'],[class*='videoWrapper']")
    );
    if (!isImgTarget && !isCoverWrapper) return false;

    const cell = target.closest("td,[role='cell']") || rowContainerFromElement(target);
    const hasPlayOverlay = Boolean(
      cell && cell.querySelector && cell.querySelector("img[src*='play.png'],[class*='playIcon']")
    );
    const isVideoRefRecord = Boolean(record && record.kind === "video" && isValidVideoRef(record.videoRef));
    return hasPlayOverlay || isVideoRefRecord;
  }

  function findFloatingPlayerTitleClick(target) {
    if (!target || !target.closest) return null;
    const container = target.closest(".ecom-dorami-video-container,[class*='dorami-video-container']");
    if (!container) return null;

    // Ignore clicks on close button / SVG icons / video player controls
    if (target.closest("button,[role='button'],[class*='close'],[aria-label*='关闭'],svg,video,[class*='xgplayer']")) {
      return null;
    }

    const titleEl = target.closest(".ecom-dorami-video-title,[class*='dorami-video-title'],.ecom-dorami-video-header,[class*='dorami-video-header']");
    if (!titleEl) return null;

    const titleText = String((titleEl.innerText || titleEl.textContent) || "").replace(/\s+/g, " ").trim();
    const videoEl = container.querySelector ? container.querySelector("video") : null;
    if (!videoEl) return null;
    const videoSrc = videoEl.currentSrc || videoEl.src || "";
    const streamKey = playUrlIdentity(videoSrc);

    let videoId = streamKey ? (state.resolvedPlayUrls.get(streamKey) || "") : "";
    let reason = videoId ? "floating_player_stream_id" : "";

    if (!videoId && state.lastEntityByRefVideo
      && (Date.now() - state.lastEntityByRefVideo.at) < 30 * 60 * 1000) {
      if (!streamKey || !state.lastEntityByRefVideo.playUrlIdentity
        || state.lastEntityByRefVideo.playUrlIdentity === streamKey) {
        videoId = state.lastEntityByRefVideo.videoId;
        reason = "floating_player_recent_ref_id";
      }
    }

    if (!videoId) {
      return {
        claimed: true,
        reason: "floating_player_id_unresolved",
        record: null
      };
    }

    return {
      claimed: true,
      reason,
      record: {
        kind: "video",
        id: videoId,
        ids: [videoId],
        videoRef: (state.lastEntityByRefVideo && state.lastEntityByRefVideo.videoId === videoId)
          ? state.lastEntityByRefVideo.ref
          : "",
        title: titleText,
        targetUrl: "https://www.douyin.com/video/" + videoId,
        candidateUrls: [],
        targetDecision: { reason },
        imageKeys: [],
        products: [],
        sourceUrl: "floating-video-player"
      }
    };
  }

  function installClickHandler() {
    document.addEventListener(
      "click",
      event => {
        refreshHooksBeforeInteraction();

        if (isPlainLeftClick(event)) {
          const floatingPlayerMatch = findFloatingPlayerTitleClick(event.target);
          if (floatingPlayerMatch && floatingPlayerMatch.claimed) {
            diagnostics.lastFloatingPlayerMatch = {
              reason: floatingPlayerMatch.reason,
              record: floatingPlayerMatch.record ? summariseRecord(floatingPlayerMatch.record) : null
            };
            if (floatingPlayerMatch.record) {
              event.preventDefault();
              event.stopPropagation();
              event.stopImmediatePropagation();
              openTarget(floatingPlayerMatch.record);
            }
            return;
          }

          if (isProductRankVideoColumnClick(event.target)) {
            return;
          }

          const competitorVideoMatch = findCompetitorVideoClick(event.target);
          if (competitorVideoMatch && competitorVideoMatch.claimed) {
            diagnostics.lastClickSnapshot = competitorVideoMatch.snapshot;
            diagnostics.lastCompetitorVideoMatch = {
              reason: competitorVideoMatch.reason,
              record: competitorVideoMatch.record
                ? summariseCompetitorVideoRecord(competitorVideoMatch.record)
                : null
            };
            if (competitorVideoMatch.record) {
              event.preventDefault();
              event.stopPropagation();
              event.stopImmediatePropagation();
              openTargetOrResolveRef(competitorVideoMatch.record);
            }
            return;
          }

          const baiyingGraphicMatch = findBaiyingGraphicClick(event.target);
          if (baiyingGraphicMatch && baiyingGraphicMatch.claimed) {
            diagnostics.lastClickSnapshot = baiyingGraphicMatch.snapshot;
            diagnostics.lastBaiyingGraphicMatch = {
              reason: baiyingGraphicMatch.reason,
              record: baiyingGraphicMatch.record ? summariseBaiyingGraphicRecord(baiyingGraphicMatch.record) : null
            };
            if (baiyingGraphicMatch.record) {
              event.preventDefault();
              event.stopPropagation();
              event.stopImmediatePropagation();
              openTarget(baiyingGraphicMatch.record);
            }
            return;
          }

          const talentMatch = findTalentVideoClick(event.target);
          if (talentMatch && talentMatch.claimed) {
            diagnostics.lastTalentMatch = {
              reason: talentMatch.reason,
              record: talentMatch.record ? summariseRecord(talentMatch.record) : null
            };
            console.log(
              "[竞品助手] 达人视频点击:",
              talentMatch.reason,
              (talentMatch.record && talentMatch.record.targetUrl) || ""
            );
            if (talentMatch.record) {
              event.preventDefault();
              event.stopPropagation();
              event.stopImmediatePropagation();
              openTarget(talentMatch.record);
            }
            return;
          }

          const productClick = findProductImageClick(event.target);
          if (productClick) {
            handleProductClick(event, productClick);
            return;
          }
        }

        if (!shouldHandleClick(event)) return;
        const clickToken = ++state.clickToken;

        const snapshot = core.createSnapshotFromElement(event.target);
        const match = core.explainMatchForSnapshot
          ? core.explainMatchForSnapshot(snapshot, activeRecords())
          : { reason: "legacy", record: core.findBestRecordForSnapshot(snapshot, activeRecords()) };
        const record = match && match.record;

        diagnostics.lastClickSnapshot = snapshot;
        diagnostics.lastMatch = record
          ? {
              reason: match.reason,
              record: summariseRecord(record)
            }
          : {
              reason: "none",
              record: null
            };

        if (isContentVideoCoverPlayClick(event.target, record)) {
          return;
        }

        if (!record && openFromCopyIdControl(event, snapshot, clickToken)) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          return;
        }

        if (shouldPreferGraphicDomId(event, snapshot, record) && openFromCopyIdControl(event, snapshot, clickToken)) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          return;
        }

        if (!record && !openFromCopyIdControl(event, snapshot, clickToken)) return;

        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        if (record) {
          openTargetOrResolveRef(record);
        }
      },
      true
    );
  }

  function refreshHooksBeforeInteraction() {
    installHookGuards();
    installHooks();
    installHookGuards();
  }

  function installInteractionHookRefresh() {
    ["pointerdown", "mousedown", "touchstart", "keydown"].forEach(eventName => {
      document.addEventListener(eventName, refreshHooksBeforeInteraction, true);
    });
  }

  loadPersistedVideoCache();
  installStorageSyncHandler();
  installHookGuards();
  installHooks();
  installTalentHoverHandler();
  installInteractionHookRefresh();
  installClickHandler();
  refreshNetworkResources();

  console.log("[竞品助手] 图文/视频榜单跳转已启动:", diagnostics.version);
})();
