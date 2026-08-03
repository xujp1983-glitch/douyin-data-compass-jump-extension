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
    records: [],
    maxRecords: 1000
  };

  const diagnostics = {
    version: "2026-07-04-content-rank",
    capturedRequests: [],
    parsedRecordCount: 0,
    records: [],
    lastClickSnapshot: null,
    lastMatch: null,
    lastOpenUrl: "",
    lastPayloadStats: null,
    bestPayloadStats: null,
    recentPayloadStats: [],
    networkResources: [],
    recentBusinessRequests: [],
    getState() {
      return {
        version: this.version,
        capturedRequests: this.capturedRequests.slice(),
        parsedRecordCount: this.parsedRecordCount,
        records: this.records.slice(),
        lastClickSnapshot: this.lastClickSnapshot,
        lastMatch: this.lastMatch,
        lastOpenUrl: this.lastOpenUrl,
        lastPayloadStats: this.lastPayloadStats,
        bestPayloadStats: this.bestPayloadStats,
        recentPayloadStats: this.recentPayloadStats.slice(),
        networkResources: this.networkResources.slice(),
        recentBusinessRequests: this.recentBusinessRequests.slice()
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

  function isBusinessUrl(url) {
    const text = String(url || "");
    return /rank|榜|content|video|aweme|note|article|graphic|image|text|list|search|chance|compass|ecom|board/i.test(text)
      && !/\.js(?:\?|$)|\.css(?:\?|$)|\.(?:png|jpe?g|webp|gif|svg|ico|image)(?:\?|$)|tplv-|tos-cn|douyinpic|byteimg|pstatp|tcc-config|monitor_web|slardar|sentry|log|collect|tea/i.test(text);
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
      title: record.title,
      targetUrl: record.targetUrl,
      candidateUrls: (record.candidateUrls || []).slice(0, 5),
      targetDecision: record.targetDecision || null,
      imageCount: (record.imageKeys || []).length,
      sourceUrl: record.sourceUrl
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

  function mergeRecords(records) {
    if (!records || records.length === 0) return;

    const oldSize = state.records.length;
    const map = new Map();

    state.records.concat(records).forEach(record => {
      if (!record || !record.targetUrl) return;
      const key = [record.targetUrl, record.title || "", (record.imageKeys && record.imageKeys[0]) || ""].join("|");
      map.set(key, record);
    });

    state.records = Array.from(map.values()).slice(-state.maxRecords);
    diagnostics.parsedRecordCount = state.records.length;
    diagnostics.records = state.records.map(summariseRecord).slice(-100);

    if (state.records.length !== oldSize) {
      console.log("[竞品助手] 已缓存跳转数据:", state.records.length);
    }
  }

  function parsePayload(meta, payload) {
    try {
      const url = (meta && meta.url) || meta || "";
      const stats = collectPayloadStats(payload);
      rememberPayloadStats(url, stats);
      const records = core.extractRecordsFromResponse(url || "", payload);
      rememberRequest(meta, records.length, stats);
      mergeRecords(records);
    } catch (_err) {
      // Ignore business payloads that are not ranking lists.
    }
  }

  function parseResponse(meta, text) {
    if (!text || typeof text !== "string") return;

    const trimmed = text.trim();
    if (!trimmed || (trimmed[0] !== "{" && trimmed[0] !== "[")) return;

    try {
      parsePayload(meta, JSON.parse(trimmed));
    } catch (_err) {
      // Ignore non-JSON responses.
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

  function installXhrHook() {
    const originalOpen = XMLHttpRequest.prototype.open;
    const originalSend = XMLHttpRequest.prototype.send;

    XMLHttpRequest.prototype.open = function () {
      this.__doudianJumpMethod = arguments[0] || "GET";
      this.__doudianJumpUrl = arguments[1] || "";
      return originalOpen.apply(this, arguments);
    };

    XMLHttpRequest.prototype.send = function () {
      const meta = {
        url: this.__doudianJumpUrl,
        method: this.__doudianJumpMethod || "GET",
        bodyKeys: summarizeBody(arguments[0])
      };

      this.addEventListener("loadend", () => {
        meta.status = this.status;
        try {
          if (this.response && typeof this.response === "object") {
            parsePayload(meta, this.response);
            return;
          }
        } catch (_err) {
          // Fall through to responseText for text-like responses.
        }

        try {
          parseResponse(meta, this.responseText);
        } catch (_err) {
          // Keep the page request flow untouched even if parsing fails.
        }
      });

      return originalSend.apply(this, arguments);
    };
  }

  function installFetchHook() {
    const originalFetch = window.fetch;
    if (typeof originalFetch !== "function") return;

    window.fetch = function () {
      const args = arguments;
      const requestMeta = {
        url: requestUrlFromFetchArgs(args),
        method: requestMethodFromFetchArgs(args),
        bodyKeys: summarizeBody(requestBodyFromFetchArgs(args))
      };

      return originalFetch.apply(this, args).then(response => {
        requestMeta.status = response.status;
        try {
          response.clone().text().then(text => {
            if (!requestMeta.url) requestMeta.url = response.url;
            parseResponse(requestMeta, text);
          });
        } catch (_err) {
          // Some response bodies cannot be cloned; the original response still goes through.
        }

        return response;
      });
    };
  }

  function openTarget(record) {
    if (!record || !record.targetUrl) return false;

    diagnostics.lastOpenUrl = record.targetUrl;
    window.open(record.targetUrl, "_blank", "noopener,noreferrer");
    console.log("[竞品助手] 打开链接:", record.targetUrl);
    return true;
  }

  function findCachedRecordById(id) {
    const value = String(id || "");
    if (!value) return null;

    for (let index = state.records.length - 1; index >= 0; index -= 1) {
      const record = state.records[index];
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
    for (let depth = 0; current && current !== document.body && depth < 10; depth += 1) {
      if (current.querySelectorAll && findCopyIdElement(current)) {
        return current;
      }
      current = current.parentElement;
    }

    return null;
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

  function findCopyIdElement(container) {
    if (!container || !container.querySelectorAll) return null;

    const nodes = [container].concat(Array.from(container.querySelectorAll("*")).slice(0, 500));

    return nodes.find(node => {
      const text = elementSignalText(node);
      if (/图文\s*ID\s*["“]?\d{12,24}/i.test(text)) return true;
      if (/点击复制.*ID|复制.*ID/i.test(text)) return true;
      if (/^\s*ID\s*$/i.test(text) && node !== container) return true;
      return false;
    }) || null;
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

  function findGraphicIdNearElement(element) {
    if (!element) return "";

    let current = element;
    for (let i = 0; current && i < 4; i += 1) {
      const id = extractGraphicIdFromText(elementSignalText(current));
      if (id) return id;
      current = current.parentElement;
    }

    return "";
  }

  function findGraphicIdInDocument() {
    const tooltipSelectors = [
      "[role='tooltip']",
      ".semi-tooltip",
      ".semi-tooltip-content",
      ".ant-tooltip",
      ".ant-tooltip-inner",
      ".tooltip"
    ].join(",");

    const nodes = document.querySelectorAll ? Array.from(document.querySelectorAll(tooltipSelectors)).slice(-12) : [];
    for (let index = nodes.length - 1; index >= 0; index -= 1) {
      const id = extractGraphicIdFromText(elementSignalText(nodes[index]));
      if (id) return id;
    }

    return extractGraphicIdFromText(document.body && (document.body.innerText || document.body.textContent));
  }

  function navigatePendingWindow(pendingWindow, record) {
    diagnostics.lastOpenUrl = record.targetUrl;

    if (pendingWindow && !pendingWindow.closed) {
      try {
        pendingWindow.opener = null;
      } catch (_err) {
        // Some browsers disallow changing opener. Navigating the pending tab is still useful.
      }
      pendingWindow.location.href = record.targetUrl;
      return;
    }

    window.open(record.targetUrl, "_blank", "noopener,noreferrer");
  }

  function readClipboardText() {
    if (!navigator.clipboard || typeof navigator.clipboard.readText !== "function") {
      return Promise.resolve("");
    }

    return navigator.clipboard.readText().catch(() => "");
  }

  function pollGraphicIdAfterCopy(deadline, clipboardBefore, onDone) {
    const id = findGraphicIdInDocument();
    if (id || Date.now() >= deadline) {
      onDone(id);
      return;
    }

    readClipboardText().then(text => {
      const clipboardId = extractGraphicIdFromText(text) || extractLongIdFromText(text);
      if (clipboardId && String(text || "") !== String(clipboardBefore || "")) {
        onDone(clipboardId);
        return;
      }

      setTimeout(() => pollGraphicIdAfterCopy(deadline, clipboardBefore, onDone), 40);
    });
  }

  function openFromCopyIdControl(event, snapshot) {
    const row = rowContainerFromElement(event.target);
    if (!row) return false;

    const copyElement = findCopyIdElement(row);
    if (!copyElement) return false;

    const immediateId = findGraphicIdNearElement(copyElement);
    if (immediateId) {
      const record = recordFromGraphicId(immediateId, "dom_graphic_id_note_fallback");
      diagnostics.lastMatch = {
        reason: "dom_graphic_id",
        record: summariseRecord(record)
      };
      openTarget(record);
      return true;
    }

    const text = String((snapshot && snapshot.text) || "") + " " + String(document.body && document.body.innerText || "");
    if (!/图文|note|article|graphic|image[_-]?text|photo/i.test(text)) return false;

    let pendingWindow = null;
    try {
      pendingWindow = window.open("", "_blank");
    } catch (_err) {
      pendingWindow = null;
    }

    diagnostics.lastMatch = {
      reason: "pending_dom_copy_id",
      record: null
    };

    internalClick = true;
    try {
      copyElement.click();
    } finally {
      setTimeout(() => {
        internalClick = false;
      }, 0);
    }

    pollGraphicIdAfterCopy(Date.now() + 1800, "", id => {
      if (!id) {
        diagnostics.lastMatch = {
          reason: "dom_copy_id_not_found",
          record: null
        };
        if (pendingWindow && !pendingWindow.closed) {
          try {
            pendingWindow.close();
          } catch (_err) {
            // Ignore popup close failures.
          }
        }
        return;
      }

      const record = recordFromGraphicId(id, "dom_copy_id_note_fallback");
      diagnostics.lastMatch = {
        reason: "dom_copy_id",
        record: summariseRecord(record)
      };
      navigatePendingWindow(pendingWindow, record);
      console.log("[竞品助手] 通过页面图文ID打开链接:", record.targetUrl);
    });

    return true;
  }

  function shouldPreferGraphicDomId(event, snapshot, record) {
    if (!record || record.kind !== "video") return false;
    const reason = record.targetDecision && record.targetDecision.reason;
    if (reason === "explicit_video_url" || reason === "strong_video_signal") return false;
    if (!/图文|note|article|graphic|image[_-]?text|photo/i.test(String((snapshot && snapshot.text) || "") + " " + String(document.body && document.body.innerText || ""))) {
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

  function installClickHandler() {
    document.addEventListener(
      "click",
      event => {
        if (!shouldHandleClick(event)) return;

        const snapshot = core.createSnapshotFromElement(event.target);
        const match = core.explainMatchForSnapshot
          ? core.explainMatchForSnapshot(snapshot, state.records)
          : { reason: "legacy", record: core.findBestRecordForSnapshot(snapshot, state.records) };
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

        if (!record && openFromCopyIdControl(event, snapshot)) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          return;
        }

        if (shouldPreferGraphicDomId(event, snapshot, record) && openFromCopyIdControl(event, snapshot)) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          return;
        }

        if (!record && !openFromCopyIdControl(event, snapshot)) return;

        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        if (record) {
          openTarget(record);
        }
      },
      true
    );
  }

  installXhrHook();
  installFetchHook();
  installClickHandler();
  refreshNetworkResources();
  setInterval(refreshNetworkResources, 1000);

  console.log("[竞品助手] 图文/视频榜单跳转已启动");
})();
