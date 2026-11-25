(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.DoudianJumpCore = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  const LINK_KEYS = new Set([
    "url",
    "link",
    "shareurl",
    "sharelink",
    "detailurl",
    "detailuri",
    "itemurl",
    "awemeurl",
    "jumpurl",
    "schemaurl",
    "schema",
    "weburl",
    "playurl",
    "videoplayurl"
  ]);

  const IMAGE_KEYS = new Set([
    "cover",
    "coverurl",
    "coveruri",
    "image",
    "imageurl",
    "img",
    "imgurl",
    "pic",
    "picurl",
    "thumbnail",
    "thumburl",
    "videocover",
    "videoimg",
    "articlecover",
    "itemcover",
    "awemecover",
    "urllist"
  ]);

  const TITLE_KEYS = new Set([
    "title",
    "name",
    "desc",
    "description",
    "itemtitle",
    "awemetitle",
    "videoname",
    "videotitle",
    "articletitle",
    "graphictitle",
    "contenttitle",
    "arctvideo"
  ]);

  const ID_KEYS = new Set([
    "id",
    "itemid",
    "awemeid",
    "videoid",
    "noteid",
    "articleid",
    "contentid",
    "groupid",
    "materialid",
    "creativeid"
  ]);

  const GRAPHIC_ID_KEYS = ["noteid", "articleid", "awemeid", "contentid", "itemid", "groupid", "id"];
  const VIDEO_ID_KEYS = ["videoid", "awemeid", "itemid", "id"];
  const PRODUCT_ID_KEYS = ["productid", "goodsid", "commodityid", "itemid"];
  const TALENT_AUTHOR_ID_KEYS = new Set(["authorid", "talentid", "secuid", "uid"]);
  const TALENT_AUTHOR_NAME_KEYS = new Set(["authorname", "talentname", "nickname", "authornickname"]);
  const TALENT_VIDEO_ID_KEYS = ["videoid", "awemeid", "itemid"];
  const TALENT_VIDEO_TITLE_KEYS = ["videotitle", "itemtitle", "awemetitle", "title", "desc", "description", "name"];
  const TALENT_VIDEO_SCOPE_KEYS = new Set([
    "videoinfo",
    "videobaseinfo",
    "iteminfo",
    "itembaseinfo",
    "awemeinfo",
    "contentinfo",
    "contentbaseinfo"
  ]);
  const COMPETITOR_VIDEO_ID_KEYS = ["videoid", "awemeid", "itemid", "contentid"];
  const VIDEO_REF_KEYS = ["videoref", "itemref", "awemeref", "contentref"];
  const VIDEO_REF_RE = /^k\d+\.[A-Za-z0-9_-]{12,}$/;
  const COMPETITOR_VIDEO_TITLE_KEYS = [
    "videotitle",
    "itemtitle",
    "awemetitle",
    "contenttitle",
    "title",
    "desc",
    "description"
  ];
  const COMPETITOR_VIDEO_AUTHOR_KEYS = ["authorname", "nickname", "authornickname"];
  const COMPETITOR_VIDEO_PUBLISH_KEYS = ["publishtime", "publishts", "publishdate", "createtime", "createat"];
  const COMPETITOR_VIDEO_SCOPE_KEYS = new Set([
    "videoinfo",
    "videobaseinfo",
    "authorinfo",
    "iteminfo",
    "itembaseinfo",
    "awemeinfo",
    "contentinfo",
    "contentbaseinfo"
  ]);
  const LONG_ID_RE = /\b\d{12,24}\b/g;
  const IGNORED_CLICK_SELECTOR = [
    "button",
    "input",
    "textarea",
    "select",
    "[role='button']",
    "[role='menuitem']",
    "[role='tab']",
    "[aria-selected]",
    ".semi-tabs-tab",
    ".ant-tabs-tab",
    ".semi-pagination",
    ".ant-pagination",
    ".byted-pagination",
    "[class*='pagination']",
    "footer",
    "[class*='footer']",
    "[class*='float']",
    "[class*='robot']",
    "[class*='assistant']",
    "[class*='customer']",
    "[class*='help']",
  ].join(",");
  const CONTENT_CLICK_SELECTOR = [
    "img",
    "video",
    "picture",
    "[class*='cover']",
    "[class*='poster']",
    "[class*='thumb']",
    "[class*='title']",
    "[class*='name']",
    "[class*='author']",
    "[class*='avatar']",
    "[class*='creator']",
    "[data-clipboard-text]",
    "[data-copy-text]",
    "[data-id]",
    "[data-item-id]",
    "[data-note-id]"
  ].join(",");

  function normaliseKey(key) {
    return String(key || "").toLowerCase().replace(/[_\-\s]/g, "");
  }

  function isObject(value) {
    return value !== null && typeof value === "object";
  }

  function asText(value) {
    if (value === null || value === undefined) return "";
    if (typeof value === "string") return value.trim();
    if (typeof value === "number" || typeof value === "bigint") return String(value);
    return "";
  }

  function normalizeImageUrl(value) {
    let text = asText(value);
    if (!text) return "";
    if (text.startsWith("//")) text = "https:" + text;

    const match = text.match(/https?:\/\/[^\s"'<>]+/);
    if (match) text = match[0];

    return text.split("#")[0].split("?")[0];
  }

  function isProbablyImageUrl(url) {
    return /\.(jpe?g|png|webp|gif|bmp|avif)(?:$|[?#])/i.test(url) || /douyinpic\.com|byteimg\.com|pstatp\.com/i.test(url);
  }

  function decodeLoose(value) {
    let text = asText(value);

    for (let i = 0; i < 2; i += 1) {
      try {
        const decoded = decodeURIComponent(text);
        if (decoded === text) break;
        text = decoded;
      } catch (_err) {
        break;
      }
    }

    return text;
  }

  function extractHttpUrl(value) {
    const text = decodeLoose(value).replace(/\\u0026/g, "&");
    const direct = text.match(/https?:\/\/[^\s"'<>]+/);
    if (!direct) return "";

    return direct[0].replace(/[),.;]+$/, "");
  }

  function parseDouyinContentUrl(url) {
    const text = String(url || "");
    const match = text.match(/^https?:\/\/([^/]+\.)?douyin\.com\/(video|note)\/(\d{12,24})(?:[/?#]|$)/i);
    if (!match) return null;

    return {
      kind: match[2].toLowerCase() === "video" ? "video" : "graphic",
      path: match[2].toLowerCase(),
      id: match[3]
    };
  }

  function isDouyinContentUrl(url) {
    return Boolean(parseDouyinContentUrl(url));
  }

  function clickText(target) {
    if (!target) return "";

    const parts = [target.innerText, target.textContent];
    if (target.getAttribute) {
      ["title", "aria-label", "alt", "data-clipboard-text", "data-copy-text", "data-id", "data-item-id", "data-note-id"].forEach(name => {
        const value = target.getAttribute(name);
        if (value) parts.push(value);
      });
    }

    return parts.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  }

  function isMetricLikeText(text) {
    const value = String(text || "").trim();
    if (!value) return false;
    if (/^[￥¥]?\s*[\d,.]+(?:\s*[万千百kK])?(?:\s*[-~–—]\s*[￥¥]?\s*[\d,.]+(?:\s*[万千百kK])?)?$/.test(value)) return true;
    if (/^[\d,.]+(?:\s*[万千百kK])?(?:\s*[-~–—]\s*[\d,.]+(?:\s*[万千百kK])?)?$/.test(value)) return true;
    return false;
  }

  function isLikelyContentText(text) {
    const value = String(text || "").trim();
    if (!value || value.length > 120 || isMetricLikeText(value)) return false;
    if (/图文\s*ID|点击复制.*ID|复制.*ID|(?:note|article|aweme|video)[^\d]{0,30}\d{12,24}/i.test(value)) return true;
    if (/\b\d{12,24}\b/.test(value) && /ID|作者|达人|网友|推荐|@|#/.test(value)) return true;
    if (/[#@]|[\u4e00-\u9fff]{4,}/.test(value) && !/成交|金额|销量|指数|佣金|转化率|排名|上新榜/.test(value)) return true;
    return false;
  }

  function classifyJumpIntent(target) {
    if (!target || !target.closest) return "none";
    if (target.closest(IGNORED_CLICK_SELECTOR)) return "ignore";

    // Copy controls are part of a content row but must retain their own page action.
    if (/点击复制.*ID|复制.*ID/i.test(clickText(target))) return "ignore";

    const link = target.closest("a[href]");
    if (link) {
      const href = String(link.href || (link.getAttribute && link.getAttribute("href")) || "");
      return isDouyinContentUrl(href) ? "content" : "ignore";
    }

    if (target.closest(CONTENT_CLICK_SELECTOR)) return "content";

    const text = clickText(target);
    if (isLikelyContentText(text)) return "content";

    return "none";
  }

  function shouldIgnoreClickTarget(target) {
    return classifyJumpIntent(target) === "ignore";
  }

  function douyinVideoUrlFromId(id) {
    return id ? "https://www.douyin.com/video/" + id : "";
  }

  function douyinNoteUrlFromId(id) {
    return id ? "https://www.douyin.com/note/" + id : "";
  }

  function productDetailUrlFromId(id) {
    const value = String(id || "");
    if (!/^\d{12,24}$/.test(value)) return "";

    return "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id="
      + value
      + "&origin_type=buyin_profile_other";
  }

  function normalizeDouyinTargetUrl(url, id) {
    if (!url || !/^https?:\/\//i.test(url) || isProbablyImageUrl(url)) return "";

    const parsed = parseDouyinContentUrl(url);
    if (!parsed || (id && String(id) !== parsed.id)) return "";

    return "https://www.douyin.com/" + parsed.path + "/" + parsed.id;
  }

  function collectKeyValues(value, output, depth) {
    if (!isObject(value) || depth > 7 || output.length > 800) return;

    if (Array.isArray(value)) {
      value.forEach(item => collectKeyValues(item, output, depth + 1));
      return;
    }

    Object.keys(value).forEach(key => {
      const child = value[key];
      output.push({ key: normaliseKey(key), value: child });
      if (isObject(child)) collectKeyValues(child, output, depth + 1);
    });
  }

  function valuesForKeys(item, keys) {
    const pairs = [];
    collectKeyValues(item, pairs, 0);
    return pairs.filter(pair => keys.has(pair.key)).map(pair => pair.value);
  }

  function firstTextForKeys(item, keys) {
    const pairs = [];
    collectKeyValues(item, pairs, 0);

    for (const key of keys) {
      const found = pairs.find(pair => pair.key === key && asText(pair.value));
      if (found) {
        return asText(found.value);
      }
    }

    return "";
  }

  function firstIdForKind(item, kind) {
    const ids = collectIdsForKind(item, kind);
    return ids[0] || "";
  }

  function collectIdsForKind(item, kind) {
    const pairs = [];
    collectKeyValues(item, pairs, 0);
    const preferred = kind === "graphic" ? GRAPHIC_ID_KEYS : VIDEO_ID_KEYS;
    const results = [];

    for (const key of preferred) {
      pairs.forEach(pair => {
        if (pair.key !== key) return;
        const text = asText(pair.value);
        if (text) results.push(text);
      });
    }

    return Array.from(new Set(results));
  }

  function collectImageKeys(item) {
    const results = [];
    const pairs = [];
    collectKeyValues(item, pairs, 0);

    pairs.forEach(pair => {
      const keyLooksImage = IMAGE_KEYS.has(pair.key) || /(cover|image|img|pic|thumb)/i.test(pair.key);

      if (!keyLooksImage) return;

      if (typeof pair.value === "string") {
        const normalized = normalizeImageUrl(pair.value);
        if (normalized) results.push(normalized);
        return;
      }

      if (Array.isArray(pair.value)) {
        pair.value.forEach(item => {
          if (typeof item === "string") {
            const normalized = normalizeImageUrl(item);
            if (normalized) results.push(normalized);
          }
        });
      }
    });

    pairs.forEach(pair => {
      if (typeof pair.value !== "string") return;
      if (!isProbablyImageUrl(pair.value)) return;

      const normalized = normalizeImageUrl(pair.value);
      if (normalized) results.push(normalized);
    });

    return Array.from(new Set(results)).slice(0, 20);
  }

  function collectProductSubtrees(value, output, depth) {
    if (!isObject(value) || depth > 7 || output.length > 100) return;

    if (Array.isArray(value)) {
      value.forEach(child => collectProductSubtrees(child, output, depth + 1));
      return;
    }

    Object.keys(value).forEach(key => {
      const child = value[key];
      if (!isObject(child)) return;

      if (/(product|goods|commodity)/i.test(normaliseKey(key))) {
        if (Array.isArray(child)) {
          child.forEach(item => {
            if (isObject(item) && !Array.isArray(item)) output.push(item);
          });
        } else {
          output.push(child);
        }
      }

      collectProductSubtrees(child, output, depth + 1);
    });
  }

  function firstProductId(product) {
    const pairs = [];
    collectKeyValues(product, pairs, 0);

    for (const key of PRODUCT_ID_KEYS) {
      const found = pairs.find(pair => {
        if (pair.key !== key) return false;
        return /^\d{12,24}$/.test(asText(pair.value));
      });
      if (found) return asText(found.value);
    }

    return "";
  }

  function collectAssociatedProducts(item) {
    const subtrees = [];
    const byTarget = new Map();
    collectProductSubtrees(item, subtrees, 0);

    subtrees.forEach(product => {
      const id = firstProductId(product);
      const targetUrl = productDetailUrlFromId(id);
      const imageKeys = collectImageKeys(product);
      if (!targetUrl || imageKeys.length === 0) return;

      const current = byTarget.get(targetUrl);
      if (current) {
        current.imageKeys = Array.from(new Set(current.imageKeys.concat(imageKeys))).slice(0, 20);
        return;
      }

      byTarget.set(targetUrl, { id, targetUrl, imageKeys });
    });

    return Array.from(byTarget.values());
  }

  function collectCandidateUrls(item) {
    const pairs = [];
    const urls = [];
    collectKeyValues(item, pairs, 0);

    pairs.forEach(pair => {
      if (typeof pair.value !== "string") return;
      if (!LINK_KEYS.has(pair.key) && !/url|link|schema/i.test(pair.key)) return;

      const url = extractHttpUrl(pair.value);
      if (url && isDouyinContentUrl(url) && !isProbablyImageUrl(url)) urls.push(url);
    });

    pairs.forEach(pair => {
      if (typeof pair.value !== "string") return;
      const url = extractHttpUrl(pair.value);
      if (url && isDouyinContentUrl(url) && !isProbablyImageUrl(url)) urls.push(url);
    });

    return Array.from(new Set(urls));
  }

  function hasDirectRecordSignal(item) {
    if (!isObject(item) || Array.isArray(item)) return false;

    return Object.keys(item).some(key => {
      const normalized = normaliseKey(key);
      return LINK_KEYS.has(normalized) || IMAGE_KEYS.has(normalized) || TITLE_KEYS.has(normalized) || ID_KEYS.has(normalized) || /(aweme|video|article|note|graphic|content|item)/i.test(key);
    });
  }

  function collectSignalText(sourceUrl, item, explicitUrl) {
    const pairs = [];
    collectKeyValues(item, pairs, 0);

    const values = pairs
      .filter(pair => /type|content|media|rank|aweme|video|article|note|graphic|photo|item/.test(pair.key))
      .map(pair => asText(pair.value))
      .filter(Boolean);

    return [sourceUrl || "", explicitUrl || ""].concat(values).join(" ").toLowerCase();
  }

  function hasStrongVideoSignal(sourceUrl, item) {
    const pairs = [];
    collectKeyValues(item, pairs, 0);

    const source = String(sourceUrl || "").toLowerCase();
    if (/\/video(?:\/|_|-)|video_rank|rank_video/.test(source) && !/image[_-]?text|graphic|note|article|photo/.test(source)) {
      return true;
    }

    return pairs.some(pair => {
      const key = pair.key;
      const value = asText(pair.value);
      if (!value && typeof pair.value !== "number") return false;

      if (key === "videoid" || key === "videourl" || key === "videoplayurl") return true;
      if ((key === "duration" || key === "videoduration") && /^\d+$/.test(String(pair.value))) return true;
      if (/^video(play)?url$/.test(key)) return true;

      return false;
    });
  }

  function guessKind(sourceUrl, item, explicitUrl) {
    const haystack = collectSignalText(sourceUrl, item, explicitUrl);
    const strongVideoSignal = hasStrongVideoSignal(sourceUrl, item);
    const hasGraphicSignal = /\/note\/|image[_-]?text|graphic|article|note|photo|atlas|图文|图片/.test(haystack);
    const hasVideoSignal = /\/video\/|video|短视频|视频/.test(haystack);

    if (/artc_video|artcvideo/.test(haystack)) return "graphic";
    if (strongVideoSignal) return "video";
    if (hasGraphicSignal) return "graphic";
    if (hasVideoSignal) return "video";

    if (explicitUrl && /\/video\//i.test(explicitUrl)) return "video";

    return "graphic";
  }

  function chooseTarget(sourceUrl, item, kind, id, explicitUrl) {
    const normalizedExplicitUrl = normalizeDouyinTargetUrl(explicitUrl, id);
    if (normalizedExplicitUrl) {
      const explicitReason = /\/video\//i.test(normalizedExplicitUrl)
        ? "explicit_video_url"
        : /\/note\//i.test(normalizedExplicitUrl)
          ? "explicit_note_url"
          : "explicit_content_url";

      return {
        url: normalizedExplicitUrl,
        decision: {
          reason: explicitReason,
          explicitUrl: normalizedExplicitUrl
        }
      };
    }

    if (!id) {
      return {
        url: "",
        decision: {
          reason: "missing_id"
        }
      };
    }

    if (kind === "video" || (hasStrongVideoSignal(sourceUrl, item) && !/artc_video|artcvideo/i.test(String(sourceUrl || "")))) {
      return {
        url: douyinVideoUrlFromId(id),
        decision: {
          reason: "strong_video_signal"
        }
      };
    }

    return {
      url: douyinNoteUrlFromId(id),
      decision: {
        reason: "graphic_id_note_fallback"
      }
    };
  }

  function isVideoRef(value) {
    return typeof value === "string" && VIDEO_REF_RE.test(value.trim());
  }

  function collectVideoRefs(item) {
    const pairs = [];
    collectKeyValues(item, pairs, 0);
    const refs = [];

    for (const key of VIDEO_REF_KEYS) {
      pairs.forEach(pair => {
        if (pair.key !== key || typeof pair.value !== "string") return;
        const text = pair.value.trim();
        if (isVideoRef(text)) refs.push(text);
      });
    }

    return Array.from(new Set(refs));
  }

  function firstVideoRef(item) {
    const refs = collectVideoRefs(item);
    return refs.length === 1 ? refs[0] : "";
  }

  function firstDirectVideoRef(scopes) {
    for (const key of VIDEO_REF_KEYS) {
      for (const scope of scopes) {
        const sourceKey = Object.keys(scope).find(candidate => normaliseKey(candidate) === key);
        if (!sourceKey || typeof scope[sourceKey] !== "string") continue;
        const value = scope[sourceKey].trim();
        if (isVideoRef(value)) return value;
      }
    }
    return "";
  }

  function recordIdentityKey(record) {
    if (!record) return "";
    if (record.targetUrl) return record.targetUrl;
    if (record.videoRef && isVideoRef(record.videoRef)) return "video_ref:" + record.videoRef;
    return "";
  }

  function isPureProductRecordItem(sourceUrl, item) {
    if (!isObject(item) || Array.isArray(item)) return false;
    const keys = Object.keys(item).map(normaliseKey);
    const hasExplicitContentKey = keys.some(k => (
      k === "videoid" || k === "awemeid" || k === "noteid" || k === "articleid"
      || k === "itemid" || k === "contentid" || k === "videoref"
      || k === "videoinfo" || k === "videobaseinfo" || k === "contentinfo" || k === "awemeinfo"
    ));
    if (hasExplicitContentKey) return false;

    if (keys.includes("productdetailh5url") || keys.includes("leafcategoryid") || keys.includes("shoplist") || keys.includes("pricebin")) {
      return true;
    }
    if (/\/product_rank\/(?:market_hot_sale|video_bring_good|live_bring_good|search_rank|card_rank)/i.test(String(sourceUrl || ""))) {
      return true;
    }
    return false;
  }

  function makeRecord(sourceUrl, item) {
    if (!hasDirectRecordSignal(item)) return null;
    if (isPureProductRecordItem(sourceUrl, item)) return null;

    const videoRefs = collectVideoRefs(item);
    if (videoRefs.length > 1) return null;

    const candidateUrls = collectCandidateUrls(item);
    const inferredKind = guessKind(sourceUrl, item, "");
    const ids = collectIdsForKind(item, inferredKind);
    const id = ids[0] || "";
    const videoRef = videoRefs.length === 1 ? videoRefs[0] : "";
    const explicitUrl = candidateUrls.find(url => Boolean(normalizeDouyinTargetUrl(url, id))) || "";
    const kind = !id && videoRef ? "video" : guessKind(sourceUrl, item, explicitUrl);
    const target = chooseTarget(sourceUrl, item, kind, id, explicitUrl);
    const targetUrl = target.url;
    const title = firstTextForKeys(item, TITLE_KEYS);
    const imageKeys = collectImageKeys(item);
    const products = collectAssociatedProducts(item);

    if (!targetUrl && !videoRef && (!title || products.length === 0)) return null;
    if (!targetUrl && videoRef && !title && imageKeys.length === 0) return null;
    if (targetUrl && !explicitUrl && !title) return null;
    if (targetUrl && !title && imageKeys.length === 0 && !explicitUrl) return null;

    return {
      kind,
      id,
      ids,
      videoRef,
      title,
      targetUrl,
      candidateUrls,
      targetDecision: !targetUrl && videoRef ? { reason: "video_ref_pending" } : target.decision,
      imageKeys,
      products,
      sourceUrl: sourceUrl || ""
    };
  }

  function walkRecords(sourceUrl, value, output, depth) {
    if (!isObject(value) || depth > 8 || output.length > 500) return;

    if (Array.isArray(value)) {
      value.forEach(item => walkRecords(sourceUrl, item, output, depth + 1));
      return;
    }

    const record = makeRecord(sourceUrl, value);
    if (record) output.push(record);

    Object.keys(value).forEach(key => {
      const child = value[key];
      if (isObject(child)) walkRecords(sourceUrl, child, output, depth + 1);
    });
  }

  function dedupeRecords(records) {
    const byKey = new Map();

    records.forEach(record => {
      const productTargets = (record.products || []).map(product => product.targetUrl).filter(Boolean).sort();
      const key = recordIdentityKey(record)
        || ["products", productTargets.join(","), normalizeMatchText(record.title)].join("|");
      const current = byKey.get(key);

      if (!current || recordCompletenessScore(record) > recordCompletenessScore(current)) {
        byKey.set(key, record);
      }
    });

    return Array.from(byKey.values());
  }

  function recordCompletenessScore(record) {
    let score = 0;
    if (record.id) score += 10;
    if (record.videoRef) score += 15;
    if (record.title) score += Math.min(record.title.length, 20);
    if (record.imageKeys && record.imageKeys.length > 0) score += 20 + record.imageKeys.length;
    if (record.products && record.products.length > 0) score += 30 + record.products.length;
    if (record.targetUrl && isDouyinContentUrl(record.targetUrl)) score += 20;
    return score;
  }

  function extractRecordsFromResponse(sourceUrl, payload) {
    const records = [];
    walkRecords(sourceUrl || "", payload, records, 0);
    return dedupeRecords(records);
  }

  function isBaiyingGraphicRankUrl(sourceUrl) {
    try {
      const parsed = new URL(String(sourceUrl || ""), "https://compass.jinritemai.com/");
      if (parsed.hostname !== "compass.jinritemai.com") return false;
      return parsed.pathname.replace(/\/+$/, "") === "/compass_api/graphic/lander/interface/18598";
    } catch (_err) {
      return false;
    }
  }

  function baiyingCellString(container, key) {
    if (!isObject(container) || Array.isArray(container)) return "";
    const cell = container[key];
    const value = isObject(cell) && !Array.isArray(cell) ? cell.value : null;
    const text = isObject(value) && !Array.isArray(value) ? value.value_str : null;
    return typeof text === "string" ? text.trim() : "";
  }

  function extractBaiyingGraphicRecordsFromResponse(sourceUrl, payload) {
    if (!isBaiyingGraphicRankUrl(sourceUrl)) return [];
    const rows = payload
      && payload.data
      && payload.data.rpc_data
      && payload.data.rpc_data.data;
    if (!Array.isArray(rows)) return [];

    return rows.map(row => {
      const graphic = row && row.cell_info && row.cell_info.graphic;
      if (!isObject(graphic) || Array.isArray(graphic)) return null;

      const id = baiyingCellString(graphic, "graphic_id_value");
      if (!/^\d{12,24}$/.test(id)) return null;

      const cover = normalizeImageUrl(baiyingCellString(graphic, "graphic_cover_value"));
      if (!cover) return null;

      return {
        kind: "graphic",
        id,
        ids: [id],
        title: baiyingCellString(graphic, "graphic_title_value"),
        authorName: baiyingCellString(graphic, "graphic_author_name_value"),
        publishTime: baiyingCellString(graphic, "graphic_publish_ts_value"),
        targetUrl: douyinNoteUrlFromId(id),
        candidateUrls: [],
        targetDecision: { reason: "baiying_graphic_id" },
        imageKeys: [cover],
        products: [],
        sourceUrl: String(sourceUrl || "")
      };
    }).filter(Boolean);
  }

  function isTalentVideoRankUrl(sourceUrl) {
    try {
      const parsed = new URL(String(sourceUrl || ""), "https://compass.jinritemai.com/");
      if (parsed.hostname !== "compass.jinritemai.com") return false;
      return parsed.pathname.endsWith("/compass_api/shop/mall/market/author_rank")
        || parsed.pathname.endsWith("/compass_api/shop/mall/market/common_rank");
    } catch (_err) {
      return false;
    }
  }

  function talentVideoListFromRow(row) {
    if (!isObject(row) || Array.isArray(row)) return [];

    for (const key of Object.keys(row)) {
      const normalized = normaliseKey(key);
      if ((normalized === "videolist" || normalized === "videos" || normalized === "topvideos")
        && Array.isArray(row[key])) {
        return row[key];
      }
    }

    return [];
  }

  function collectTalentRows(value, output, depth) {
    if (!isObject(value) || depth > 7 || output.length > 100) return;

    if (Array.isArray(value)) {
      value.forEach(child => collectTalentRows(child, output, depth + 1));
      return;
    }

    if (talentVideoListFromRow(value).length > 0) {
      output.push(value);
      return;
    }

    Object.keys(value).forEach(key => collectTalentRows(value[key], output, depth + 1));
  }

  function collectTalentVideoScopes(value, output, depth) {
    if (!isObject(value) || Array.isArray(value) || depth > 3 || output.includes(value)) return;
    output.push(value);
    Object.keys(value).forEach(key => {
      if (!TALENT_VIDEO_SCOPE_KEYS.has(normaliseKey(key))) return;
      collectTalentVideoScopes(value[key], output, depth + 1);
    });
  }

  function firstDirectValueForKeys(scopes, keys) {
    for (const key of keys) {
      for (const scope of scopes) {
        const sourceKey = Object.keys(scope).find(candidate => normaliseKey(candidate) === key);
        if (!sourceKey) continue;
        const value = asText(scope[sourceKey]);
        if (value) return value;
      }
    }
    return "";
  }

  function firstDirectStringForKeys(scopes, keys) {
    for (const key of keys) {
      for (const scope of scopes) {
        const sourceKey = Object.keys(scope).find(candidate => normaliseKey(candidate) === key);
        if (!sourceKey || typeof scope[sourceKey] !== "string") continue;
        const value = scope[sourceKey].trim();
        if (value) return value;
      }
    }
    return "";
  }

  function collectImageValue(value, output, depth) {
    if (depth > 4 || value === null || value === undefined) return;
    if (typeof value === "string") {
      const normalized = normalizeImageUrl(value);
      if (normalized) output.push(normalized);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(child => collectImageValue(child, output, depth + 1));
      return;
    }
    if (!isObject(value)) return;
    Object.keys(value).forEach(key => collectImageValue(value[key], output, depth + 1));
  }

  function collectTalentVideoImageKeys(scopes) {
    const results = [];
    scopes.forEach(scope => {
      Object.keys(scope).forEach(key => {
        const normalizedKey = normaliseKey(key);
        if (!IMAGE_KEYS.has(normalizedKey) && !/(cover|image|img|pic|thumb)/i.test(normalizedKey)) return;
        collectImageValue(scope[key], results, 0);
      });
    });
    return Array.from(new Set(results)).slice(0, 20);
  }

  function extractTalentVideoRowsFromResponse(sourceUrl, payload) {
    if (!isTalentVideoRankUrl(sourceUrl)) return [];

    const sourceRows = [];
    collectTalentRows(payload, sourceRows, 0);

    return sourceRows.map(row => {
      const rankText = firstTextForKeys(row, new Set(["rank", "rankno", "rankindex"]));
      const videos = talentVideoListFromRow(row).map((video, index) => {
        if (!isObject(video) || Array.isArray(video)) return null;

        const scopes = [];
        collectTalentVideoScopes(video, scopes, 0);
        const id = firstDirectStringForKeys(scopes, TALENT_VIDEO_ID_KEYS);
        if (!/^\d{12,24}$/.test(id)) return null;

        return {
          index,
          id,
          title: firstDirectValueForKeys(scopes, TALENT_VIDEO_TITLE_KEYS),
          targetUrl: douyinVideoUrlFromId(id),
          imageKeys: collectTalentVideoImageKeys(scopes)
        };
      }).filter(Boolean);

      return {
        authorId: firstTextForKeys(row, TALENT_AUTHOR_ID_KEYS),
        authorName: firstTextForKeys(row, TALENT_AUTHOR_NAME_KEYS),
        rank: /^\d+$/.test(rankText) ? Number(rankText) : rankText,
        videos
      };
    }).filter(row => row.videos.length > 0);
  }

  function isCompetitorVideoListUrl(sourceUrl) {
    try {
      const parsed = new URL(String(sourceUrl || ""), "https://compass.jinritemai.com/");
      return parsed.hostname === "compass.jinritemai.com"
        && parsed.pathname.replace(/\/+$/, "")
          === "/compass_api/shop/product/compete_product_detail/flow_source/flow_more";
    } catch (_err) {
      return false;
    }
  }

  function collectCompetitorVideoScopes(value, output, depth) {
    if (!isObject(value) || Array.isArray(value) || depth > 3 || output.includes(value)) return;
    output.push(value);
    Object.keys(value).forEach(key => {
      if (!COMPETITOR_VIDEO_SCOPE_KEYS.has(normaliseKey(key))) return;
      collectCompetitorVideoScopes(value[key], output, depth + 1);
    });
  }

  function makeCompetitorVideoRecord(sourceUrl, value) {
    if (!isObject(value) || Array.isArray(value)) return null;

    const scopes = [];
    collectCompetitorVideoScopes(value, scopes, 0);
    const rawId = firstDirectStringForKeys(scopes, COMPETITOR_VIDEO_ID_KEYS);
    const id = /^\d{12,24}$/.test(rawId) ? rawId : "";
    const videoRef = firstDirectVideoRef(scopes);
    if (!id && !videoRef) return null;

    const title = firstDirectStringForKeys(scopes, COMPETITOR_VIDEO_TITLE_KEYS);
    const imageKeys = collectTalentVideoImageKeys(scopes);
    if (!title || imageKeys.length === 0) return null;

    return {
      kind: "video",
      id,
      ids: id ? [id] : [],
      videoRef,
      title,
      authorName: firstDirectStringForKeys(scopes, COMPETITOR_VIDEO_AUTHOR_KEYS),
      publishTime: firstDirectStringForKeys(scopes, COMPETITOR_VIDEO_PUBLISH_KEYS),
      targetUrl: id ? douyinVideoUrlFromId(id) : "",
      candidateUrls: [],
      targetDecision: { reason: id ? "competitor_video_id" : "competitor_video_ref" },
      imageKeys,
      products: [],
      sourceUrl: String(sourceUrl || "")
    };
  }

  function competitorRecordScore(record) {
    return recordCompletenessScore(record)
      + (record.authorName ? 5 : 0)
      + (record.publishTime ? 5 : 0);
  }

  function collectCompetitorVideoRecords(sourceUrl, value, output, depth) {
    if (!isObject(value) || depth > 8 || output.length > 500) return;
    if (Array.isArray(value)) {
      value.forEach(child => collectCompetitorVideoRecords(sourceUrl, child, output, depth + 1));
      return;
    }

    const record = makeCompetitorVideoRecord(sourceUrl, value);
    if (record) output.push(record);
    Object.keys(value).forEach(key => {
      if (isObject(value[key])) collectCompetitorVideoRecords(sourceUrl, value[key], output, depth + 1);
    });
  }

  function extractCompetitorVideoRecordsFromResponse(sourceUrl, payload) {
    if (!isCompetitorVideoListUrl(sourceUrl)) return [];

    const candidates = [];
    collectCompetitorVideoRecords(sourceUrl, payload, candidates, 0);
    const byTarget = new Map();
    candidates.forEach(record => {
      const key = recordIdentityKey(record);
      if (!key) return;
      const current = byTarget.get(key);
      if (!current || competitorRecordScore(record) > competitorRecordScore(current)) {
        byTarget.set(key, record);
      }
    });
    return Array.from(byTarget.values()).map((record, index) => Object.assign({ index }, record));
  }

  function directUrlFromSnapshot(snapshot) {
    const hrefs = Array.isArray(snapshot && snapshot.hrefs) ? snapshot.hrefs : [];

    for (const href of hrefs) {
      const url = extractHttpUrl(href);
      if (url && isDouyinContentUrl(url) && !isProbablyImageUrl(url)) {
        return normalizeDouyinTargetUrl(url, "");
      }
    }

    return "";
  }

  function findBestRecordForSnapshot(snapshot, records) {
    const result = explainMatchForSnapshot(snapshot, records);
    return result && result.record;
  }

  function isSharedNonCoverImage(url) {
    return /aweme-avatar|aweme-qrcode|\/play\.png/i.test(String(url || ""));
  }

  function primaryCoverIdentities(record) {
    const productIds = new Set();
    (record && record.products || []).forEach(product => {
      (product && product.imageKeys || []).forEach(img => {
        const id = mediaIdentity(img);
        if (id) productIds.add(id);
      });
    });

    return (record && record.imageKeys || [])
      .filter(img => !isSharedNonCoverImage(img))
      .map(mediaIdentity)
      .filter(id => id && !productIds.has(id));
  }

  function explainMatchForSnapshot(snapshot, records) {
    const directUrl = directUrlFromSnapshot(snapshot);
    if (directUrl) {
      return {
        reason: "direct_href",
        record: {
          kind: /\/video\//i.test(directUrl) ? "video" : "graphic",
          id: "",
          ids: [],
          title: "",
          targetUrl: directUrl,
          imageKeys: []
        }
      };
    }

    const imageKeys = new Set((snapshot.imageUrls || []).map(normalizeImageUrl).filter(Boolean));
    const imageIdentities = new Set((snapshot.imageUrls || []).map(mediaIdentity).filter(Boolean));
    const coverSnapshotIdentities = new Set(
      (snapshot.imageUrls || []).filter(u => !isSharedNonCoverImage(u)).map(mediaIdentity).filter(Boolean)
    );
    const text = String(snapshot.text || "").replace(/\s+/g, " ");
    const snapshotIds = collectSnapshotIds(snapshot);
    const candidates = Array.isArray(records) ? records : [];
    const idMatch = uniqueRecord(candidates.filter(record => {
      const recordIds = new Set((record.ids || [record.id]).filter(Boolean));
      return snapshotIds.some(id => recordIds.has(id));
    }));
    if (idMatch) return { reason: "id", record: idMatch };

    const primaryCoverMatch = uniqueRecord(candidates.filter(record => (
      primaryCoverIdentities(record).some(identity => coverSnapshotIdentities.has(identity))
    )));
    if (primaryCoverMatch) return { reason: "image", record: primaryCoverMatch };

    const imageMatch = uniqueRecord(candidates.filter(record => (
      record.imageKeys && record.imageKeys.some(image => (
        imageKeys.has(image) || imageIdentities.has(mediaIdentity(image))
      ))
    )));
    if (imageMatch) return { reason: "image", record: imageMatch };

    const titleMatch = uniqueRecord(candidates.filter(record => titleMatchesSnapshot(record.title, text)));
    if (titleMatch) return { reason: "title", record: titleMatch };

    return null;
  }

  function normalizeMatchText(value) {
    return String(value || "")
      .replace(/\s+/g, "")
      .replace(/[.。…]+/g, "")
      .toLowerCase();
  }

  function titleMatchesSnapshot(title, snapshotText) {
    const normalizedTitle = normalizeMatchText(title);
    const normalizedText = normalizeMatchText(snapshotText);

    if (normalizedTitle.length < 4 || !normalizedText) return false;
    if (normalizedText.includes(normalizedTitle)) return true;
    if (!/[.。…]/.test(String(snapshotText || ""))) return false;

    const rawText = String(snapshotText || "");
    const segments = rawText
      .split(/[.。…]+/)
      .map(normalizeMatchText)
      .filter(segment => segment.length >= 8);
    const rawPrefix = rawText.split(/[.。…]+/)[0] || "";
    const taggedPrefix = (rawPrefix.match(/#[^.。…]+$/) || [])[0] || "";
    const prefix = normalizeMatchText(taggedPrefix) || segments[0] || "";
    const suffix = segments.length > 1 ? segments[segments.length - 1] : "";

    return Boolean(prefix && normalizedTitle.startsWith(prefix))
      || Boolean(suffix && normalizedTitle.endsWith(suffix));
  }

  function uniqueRecord(records) {
    const byTarget = new Map();
    records.forEach(record => {
      const key = recordIdentityKey(record);
      if (key) byTarget.set(key, record);
    });
    return byTarget.size === 1 ? byTarget.values().next().value : null;
  }

  function mediaIdentity(value) {
    const normalized = normalizeImageUrl(value);
    if (!normalized) return "";

    try {
      const parsed = new URL(normalized);
      if (!/(?:douyinpic\.com|byteimg\.com|pstatp\.com)$/i.test(parsed.hostname)) return normalized;
      return decodeURIComponent(parsed.pathname).replace(/~tplv-[^/]+$/i, "");
    } catch (_err) {
      return normalized;
    }
  }

  function explainBaiyingGraphicMatchForSnapshot(snapshot, records) {
    const candidates = (Array.isArray(records) ? records : []).filter(record => {
      const id = String((record && record.id) || "");
      return record
        && record.kind === "graphic"
        && /^\d{12,24}$/.test(id)
        && record.targetUrl === douyinNoteUrlFromId(id);
    });
    const snapshotText = String((snapshot && snapshot.text) || "");
    const observedImages = new Set(((snapshot && snapshot.imageUrls) || []).map(mediaIdentity).filter(Boolean));
    const imageMatches = candidates.filter(record => (
      (record.imageKeys || []).map(mediaIdentity).some(identity => observedImages.has(identity))
    ));

    if (imageMatches.length === 1) {
      const imageRecord = imageMatches[0];
      const imageTitleMatches = !imageRecord.title || titleMatchesSnapshot(imageRecord.title, snapshotText);
      const competingTitleMatches = candidates.filter(record => (
        record !== imageRecord && titleMatchesSnapshot(record.title, snapshotText)
      ));
      if (!imageTitleMatches && competingTitleMatches.length > 0) {
        return { reason: "baiying_graphic_conflict", record: null };
      }
      return { reason: "baiying_graphic_cover", record: imageMatches[0] };
    }

    let narrowed = imageMatches.length > 0 ? imageMatches : candidates;
    const titleMatches = narrowed.filter(record => titleMatchesSnapshot(record.title, snapshotText));
    if (titleMatches.length > 0) narrowed = titleMatches;

    if (narrowed.length > 1) {
      const textIdentity = normalizeMatchText(snapshotText);
      const authorMatches = narrowed.filter(record => {
        const author = normalizeMatchText(record.authorName);
        return author && textIdentity.includes(author);
      });
      if (authorMatches.length > 0) narrowed = authorMatches;
    }

    if (narrowed.length > 1) {
      const publishMatches = narrowed.filter(record => {
        const publishTime = String(record.publishTime || "").trim();
        return publishTime && snapshotText.includes(publishTime);
      });
      if (publishMatches.length > 0) narrowed = publishMatches;
    }

    const record = uniqueRecord(narrowed);
    if (record) {
      return {
        reason: imageMatches.length > 0 ? "baiying_graphic_row_evidence" : "baiying_graphic_title",
        record
      };
    }

    return {
      reason: narrowed.length > 1 ? "baiying_graphic_ambiguous" : "baiying_graphic_unresolved",
      record: null
    };
  }

  function explainCompetitorVideoMatchForSnapshot(coverUrl, snapshot, records) {
    const coverIdentity = mediaIdentity(coverUrl);
    const candidates = (Array.isArray(records) ? records : []).filter(record => {
      if (!record || record.kind !== "video") return false;
      const id = String(record.id || "");
      const hasDirectId = /^\d{12,24}$/.test(id) && record.targetUrl === douyinVideoUrlFromId(id);
      const hasRef = isVideoRef(record.videoRef);
      return hasDirectId || hasRef;
    });
    if (!coverIdentity) return { reason: "competitor_video_cover_missing", record: null };

    let narrowed = candidates.filter(record => (
      (record.imageKeys || []).map(mediaIdentity).includes(coverIdentity)
    ));
    if (narrowed.length === 0) {
      return { reason: "competitor_video_cover_unresolved", record: null };
    }

    const snapshotText = String((snapshot && snapshot.text) || "");
    const titleMatches = narrowed.filter(record => titleMatchesSnapshot(record.title, snapshotText));
    if (titleMatches.length === 0) {
      return { reason: "competitor_video_title_conflict", record: null };
    }
    narrowed = titleMatches;

    if (narrowed.length > 1) {
      const textIdentity = normalizeMatchText(snapshotText);
      const authorMatches = narrowed.filter(record => {
        const author = normalizeMatchText(record.authorName);
        return author && textIdentity.includes(author);
      });
      if (authorMatches.length > 0) narrowed = authorMatches;
    }

    if (narrowed.length > 1) {
      const publishMatches = narrowed.filter(record => {
        const publishTime = String(record.publishTime || "").trim();
        return publishTime && snapshotText.includes(publishTime);
      });
      if (publishMatches.length > 0) narrowed = publishMatches;
    }

    const record = uniqueRecord(narrowed);
    return record
      ? { reason: "competitor_video_cover", record }
      : { reason: "competitor_video_ambiguous", record: null };
  }

  function uniqueProduct(products) {
    const byTarget = new Map();
    products.forEach(product => {
      if (product && product.targetUrl) byTarget.set(product.targetUrl, product);
    });
    return {
      product: byTarget.size === 1 ? byTarget.values().next().value : null,
      targetCount: byTarget.size
    };
  }

  function productsMatchingImage(records, imageUrl) {
    const normalizedImage = normalizeImageUrl(imageUrl);
    if (!normalizedImage) return [];

    const matches = [];
    records.forEach(record => {
      (record && record.products || []).forEach(product => {
        if ((product.imageKeys || []).some(image => normalizeImageUrl(image) === normalizedImage)) {
          matches.push(product);
        }
      });
    });
    return matches;
  }

  function explainProductMatchForSnapshot(clickedImageUrl, snapshot, records) {
    const normalizedImage = normalizeImageUrl(clickedImageUrl);
    const candidates = Array.isArray(records) ? records : [];
    if (!normalizedImage) return { reason: "product_image_missing", product: null };

    const contentMatch = explainMatchForSnapshot(snapshot || {}, candidates);
    if (contentMatch && contentMatch.record) {
      const scoped = uniqueProduct(productsMatchingImage([contentMatch.record], normalizedImage));
      if (scoped.product) return { reason: "content_product_image", product: scoped.product };
      if (scoped.targetCount > 1) return { reason: "product_match_ambiguous", product: null };
      return { reason: "product_image_mismatch", product: null };
    }

    const fallback = uniqueProduct(productsMatchingImage(candidates, normalizedImage));
    if (fallback.product) return { reason: "unique_product_image", product: fallback.product };
    if (fallback.targetCount > 1) return { reason: "product_match_ambiguous", product: null };

    const hasProducts = candidates.some(record => record && record.products && record.products.length > 0);
    return {
      reason: hasProducts ? "product_image_mismatch" : "product_id_missing",
      product: null
    };
  }

  function collectSnapshotIds(snapshot) {
    const values = []
      .concat((snapshot && snapshot.ids) || [])
      .concat((snapshot && snapshot.hrefs) || [])
      .concat(snapshot && snapshot.text ? [snapshot.text] : []);

    const ids = [];
    values.forEach(value => {
      const text = asText(value);
      if (!text) return;
      const matches = text.match(LONG_ID_RE);
      if (matches) ids.push(...matches);
    });

    return Array.from(new Set(ids));
  }

  function closestContainer(element) {
    if (!element || !element.closest) return element;

    const selectors = [
      "tr",
      "[role='row']",
      "[data-row-key]",
      ".ant-table-row",
      ".semi-table-row",
      ".rank-item",
      ".rank-card",
      ".card",
      "li"
    ];

    for (const selector of selectors) {
      const found = element.closest(selector);
      if (found) return found;
    }

    let current = element;
    for (let i = 0; current && i < 5; i += 1) {
      if (current.querySelectorAll && current.querySelectorAll("img").length > 0) {
        return current;
      }
      current = current.parentElement;
    }

    return element;
  }

  function createSnapshotFromElement(element) {
    const container = closestContainer(element);
    const hrefs = [];
    const imageUrls = [];
    const ids = [];
    const attributeTexts = [];

    const ownLink = element && element.closest ? element.closest("a[href]") : null;
    if (ownLink && ownLink.href) hrefs.push(ownLink.href);

    if (container && container.querySelectorAll) {
      container.querySelectorAll("a[href]").forEach(link => hrefs.push(link.href));
      container.querySelectorAll("img").forEach(img => {
        if (img.currentSrc) imageUrls.push(img.currentSrc);
        if (img.src) imageUrls.push(img.src);
      });
      collectElementIds(container, ids, attributeTexts);
    }

    return {
      hrefs: Array.from(new Set(hrefs)),
      imageUrls: Array.from(new Set(imageUrls)),
      ids: Array.from(new Set(ids)),
      text: [
        String((container && (container.innerText || container.textContent)) || ""),
        attributeTexts.join(" ")
      ].filter(Boolean).join(" ")
    };
  }

  function collectElementIds(container, output, attributeTexts) {
    if (!container || !container.querySelectorAll) return;

    [container].concat(Array.from(container.querySelectorAll("*"))).forEach(node => {
      if (!node || !node.attributes) return;

      Array.from(node.attributes).forEach(attr => {
        if (!attr) return;

        const name = String(attr.name || "");
        const value = String(attr.value || "");
        const interestingName = /^data-/i.test(name) || /title|aria|alt|label|id|href|copy|clip|value/i.test(name);
        const interestingValue = /图文\s*ID|点击复制|复制.*ID|\/note\/|note|article|aweme|image[_-]?text|graphic/i.test(value);

        if (!interestingName && !interestingValue) return;

        const matches = value.match(LONG_ID_RE);
        if (matches) output.push(...matches);
        if (interestingValue && attributeTexts) attributeTexts.push(value);
      });
    });
  }

  return {
    normalizeImageUrl,
    isVideoRef,
    extractRecordsFromResponse,
    extractBaiyingGraphicRecordsFromResponse,
    extractTalentVideoRowsFromResponse,
    extractCompetitorVideoRecordsFromResponse,
    findBestRecordForSnapshot,
    explainMatchForSnapshot,
    explainBaiyingGraphicMatchForSnapshot,
    explainCompetitorVideoMatchForSnapshot,
    explainProductMatchForSnapshot,
    createSnapshotFromElement,
    isDouyinContentUrl,
    classifyJumpIntent,
    shouldIgnoreClickTarget
  };
});
