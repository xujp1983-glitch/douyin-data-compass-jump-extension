const assert = require("node:assert/strict");
const core = require("../core.js");

function baiyingCellValue(value) {
  return {
    cell_type: 1,
    children: [],
    value: { unit: 1, value_str: value }
  };
}

function baiyingGraphicRow(options = {}) {
  const id = options.id === undefined ? "7649281197138406011" : options.id;
  const title = options.title === undefined ? "百应图文作品" : options.title;
  const cover = options.cover || "https://p6-compass-sign.byteimg.com/baiying-work.webp?x-expires=1";
  const authorName = options.authorName || "百应达人";
  const publishTime = options.publishTime || "2026/06/09 14:37:45";
  return {
    cell_info: {
      graphic: {
        graphic_id_value: baiyingCellValue(id),
        graphic_title_value: baiyingCellValue(title),
        graphic_cover_value: baiyingCellValue(cover),
        graphic_author_id_value: baiyingCellValue("60964180324"),
        graphic_author_name_value: baiyingCellValue(authorName),
        graphic_publish_ts_value: baiyingCellValue(publishTime),
        graphic_img_children: {
          cell_type: 4,
          children: [{ cell_info: { img: { img_value: baiyingCellValue(cover) } } }]
        }
      },
      product: {
        product_children: {
          cell_type: 4,
          children: [{
            cell_info: {
              product_id: { product_id_value: baiyingCellValue("3820939314917933334") },
              product_img: { product_img_value: baiyingCellValue("https://p6-hadad-sign.byteimg.com/product.webp") }
            }
          }]
        }
      }
    }
  };
}

const videoPayload = {
  data: {
    list: [
      {
        video_id: "7123456789012345678",
        video_name: "成交视频",
        video_img: "https://p3-sign.douyinpic.com/video-cover.jpeg?x-expires=1"
      }
    ]
  }
};

const graphicPayloadWithUrl = {
  data: {
    list: [
      {
        item_id: "7388888888888888888",
        content_type: "图文",
        title: "夏日穿搭图文",
        share_url: "https://www.douyin.com/note/7388888888888888888?previous_page=app_code_link",
        cover_url: "https://p3-sign.douyinpic.com/graphic-cover.jpeg?x-expires=1"
      }
    ]
  }
};

const graphicPayloadWithExplicitVideoUrl = {
  data: {
    list: [
      {
        item_id: "7355555555555555555",
        content_type: "图文",
        title: "图文榜里的视频承载作品",
        share_url: "https://www.douyin.com/video/7355555555555555555",
        cover_url: "https://p3-sign.douyinpic.com/graphic-video-cover.jpeg?x-expires=1"
      }
    ]
  }
};

const graphicPayloadWithIdOnly = {
  data: {
    list: [
      {
        article_id: "7399999999999999999",
        item_type: "image_text",
        item_title: "只有ID的图文",
        image_url: "https://p3-sign.douyinpic.com/id-only.jpeg"
      }
    ]
  }
};

const graphicPayloadWithStrongVideoSignal = {
  data: {
    list: [
      {
        content_type: "图文",
        video_id: "7366666666666666666",
        duration: 23000,
        item_title: "图文榜强视频信号",
        video_cover: "https://p3-sign.douyinpic.com/strong-video.jpeg"
      }
    ]
  }
};

const graphicPayloadWithAwemeId = {
  data: {
    list: [
      {
        aweme_id: "7311111111111111111",
        content_type: "图文",
        item_title: "带 aweme_id 的图文",
        cover_url: "https://p3-sign.douyinpic.com/aweme-graphic.jpeg",
        music_url: "https://lf26-music-east.douyinstatic.com/obj/ies-music-hj/7633424670670293818.mp3"
      }
    ]
  }
};

const duplicateTitleGraphicPayload = {
  data: {
    list: [
      {
        item_id: "7377777777777777771",
        content_type: "图文",
        title: "#重复标题",
        share_url: "https://www.douyin.com/note/7377777777777777771",
        cover_url: "https://p3-sign.douyinpic.com/dup-one.jpeg"
      },
      {
        item_id: "7377777777777777772",
        content_type: "图文",
        title: "#重复标题",
        share_url: "https://www.douyin.com/video/7377777777777777772",
        cover_url: "https://p3-sign.douyinpic.com/dup-two.jpeg"
      }
    ]
  }
};

const nestedGraphicPayload = {
  data: {
    list: [
      {
        rank: 1,
        content_info: {
          content_type: "image_text",
          aweme_info: {
            aweme_id: "7322222222222222222",
            share_url: "https://www.douyin.com/note/7322222222222222222",
            desc: "嵌套图文内容"
          },
          item_base_info: {
            title: "嵌套图文标题",
            cover: {
              url_list: [
                "https://p3-sign.douyinpic.com/nested-graphic.webp?x-expires=1"
              ]
            }
          }
        }
      }
    ]
  }
};

const realShapeGraphicPayload = {
  data: {
    rank_list: [
      {
        rank: 1,
        content_info: {
          item_type: "photo",
          item_base_info: {
            item_id: "7344444444444444444",
            item_title: "#玛朵缇狸红野樱 不愧是男神收割机",
            item_cover: "https://p3-sign.douyinpic.com/real-shape-cover.jpeg?x-expires=1"
          },
          statistics_info: {
            pay_amt: "100000"
          }
        },
        product_info: {
          title: "关联商品"
        }
      }
    ]
  }
};

{
  const records = core.extractRecordsFromResponse(
    "/compass_api/shop/video/video_rank/bring_good_flow_hot_v2",
    videoPayload
  );

  assert.equal(records.length, 1);
  assert.equal(records[0].kind, "video");
  assert.equal(records[0].targetUrl, "https://www.douyin.com/video/7123456789012345678");
}

{
  const records = core.extractRecordsFromResponse(
    "/compass_api/shop/product/product_rank/image_text_bring_good",
    graphicPayloadWithUrl
  );

  assert.equal(records.length, 1);
  assert.equal(records[0].kind, "graphic");
  assert.equal(records[0].targetUrl, "https://www.douyin.com/note/7388888888888888888");
  assert.deepEqual(records[0].candidateUrls, ["https://www.douyin.com/note/7388888888888888888?previous_page=app_code_link"]);
  assert.equal(records[0].targetDecision && records[0].targetDecision.reason, "explicit_note_url");
  assert.deepEqual(records[0].imageKeys, ["https://p3-sign.douyinpic.com/graphic-cover.jpeg"]);
}

{
  const records = core.extractRecordsFromResponse(
    "/compass_api/shop/product/product_rank/image_text_bring_good",
    graphicPayloadWithExplicitVideoUrl
  );

  assert.equal(records.length, 1);
  assert.equal(records[0].kind, "graphic");
  assert.equal(records[0].targetUrl, "https://www.douyin.com/video/7355555555555555555");
  assert.equal(records[0].targetDecision && records[0].targetDecision.reason, "explicit_video_url");
}

{
  const records = core.extractRecordsFromResponse(
    "/compass_api/shop/product/product_rank/graphic_trade_rank",
    graphicPayloadWithIdOnly
  );

  assert.equal(records.length, 1);
  assert.equal(records[0].kind, "graphic");
  assert.equal(records[0].targetUrl, "https://www.douyin.com/note/7399999999999999999");
  assert.equal(records[0].targetDecision && records[0].targetDecision.reason, "graphic_id_note_fallback");
}

{
  const records = core.extractRecordsFromResponse(
    "/compass_api/content/rank/image_text_direct_trade",
    graphicPayloadWithStrongVideoSignal
  );

  assert.equal(records.length, 1);
  assert.equal(records[0].kind, "video");
  assert.equal(records[0].targetUrl, "https://www.douyin.com/video/7366666666666666666");
  assert.equal(records[0].targetDecision && records[0].targetDecision.reason, "strong_video_signal");
}

{
  const records = core.extractRecordsFromResponse(
    "/compass_api/content/rank/direct_trade",
    graphicPayloadWithAwemeId
  );

  assert.equal(records.length, 1);
  assert.equal(records[0].kind, "graphic");
  assert.equal(records[0].targetUrl, "https://www.douyin.com/note/7311111111111111111");
}

{
  const records = core.extractRecordsFromResponse(
    "/compass_api/content/rank/image_text_direct_trade",
    nestedGraphicPayload
  );

  assert.equal(records.length, 1);
  assert.equal(records[0].kind, "graphic");
  assert.equal(records[0].targetUrl, "https://www.douyin.com/note/7322222222222222222");
  assert.equal(records[0].title, "嵌套图文标题");
  assert.deepEqual(records[0].imageKeys, ["https://p3-sign.douyinpic.com/nested-graphic.webp"]);
}

{
  const records = core.extractRecordsFromResponse(
    "/compass_api/shop/content/image_text_direct_trade/board_list",
    realShapeGraphicPayload
  );

  assert.equal(records.length, 1);
  assert.equal(records[0].kind, "graphic");
  assert.equal(records[0].targetUrl, "https://www.douyin.com/note/7344444444444444444");
  assert.equal(records[0].title, "#玛朵缇狸红野樱 不愧是男神收割机");
}

{
  const records = core.extractRecordsFromResponse(
    "/compass_api/shop/product/product_rank/image_text_bring_good",
    graphicPayloadWithUrl
  );
  const match = core.findBestRecordForSnapshot(
    {
      hrefs: [],
      imageUrls: ["https://p3-sign.douyinpic.com/graphic-cover.jpeg?from=dom"],
      text: "排名 1 夏日穿搭图文 成交金额"
    },
    records
  );

  assert.equal(match && match.targetUrl, records[0].targetUrl);
}

{
  const records = core.extractRecordsFromResponse(
    "/compass_api/content/rank/direct_trade",
    graphicPayloadWithAwemeId
  );
  const match = core.findBestRecordForSnapshot(
    {
      hrefs: [],
      imageUrls: [],
      ids: ["7311111111111111111"],
      text: "成交金额 佣金 图文"
    },
    records
  );

  assert.equal(match && match.targetUrl, "https://www.douyin.com/note/7311111111111111111");
}

{
  const records = core.extractRecordsFromResponse(
    "/compass_api/shop/content/image_text_direct_trade/board_list",
    duplicateTitleGraphicPayload
  );
  const match = core.findBestRecordForSnapshot(
    {
      hrefs: [],
      imageUrls: ["https://p3-sign.douyinpic.com/dup-two.jpeg?from=dom"],
      ids: ["7377777777777777772"],
      text: "排名 2 #重复标题 成交金额"
    },
    records
  );

  assert.equal(match && match.targetUrl, "https://www.douyin.com/video/7377777777777777772");
}

{
  const oldRecord = {
    kind: "graphic",
    id: "7310000000000000001",
    ids: ["7310000000000000001"],
    title: "#同款商品标题",
    targetUrl: "https://www.douyin.com/note/7310000000000000001",
    imageKeys: ["https://p3-sign.douyinpic.com/same-product.jpeg"]
  };
  const newRecord = {
    kind: "graphic",
    id: "7310000000000000002",
    ids: ["7310000000000000002"],
    title: "#同款商品标题",
    targetUrl: "https://www.douyin.com/note/7310000000000000002",
    imageKeys: ["https://p3-sign.douyinpic.com/same-product.jpeg"]
  };
  const match = core.findBestRecordForSnapshot(
    {
      hrefs: [],
      imageUrls: ["https://p3-sign.douyinpic.com/same-product.jpeg?from=dom"],
      ids: [],
      text: "排名 1 #同款商品标题 成交金额"
    },
    [oldRecord, newRecord]
  );

  assert.equal(match, null);
}

{
  const staleRecord = {
    kind: "video",
    id: "7610000000000000001",
    ids: ["7610000000000000001"],
    title: "图文榜单上一条视频跳转地址",
    targetUrl: "https://www.douyin.com/video/7610000000000000001",
    imageKeys: []
  };
  const match = core.explainMatchForSnapshot(
    {
      hrefs: [],
      imageUrls: [],
      ids: [],
      text: "图文榜单上一条视频"
    },
    [staleRecord]
  );

  assert.equal(match, null);
}

{
  assert.equal(core.classifyJumpIntent({
    closest(selector) {
      return selector.includes("a[href]")
        ? { href: "https://compass.jinritemai.com/shop/product/detail?id=123" }
        : null;
    }
  }), "ignore");

  [".semi-pagination", ".ant-pagination", "[class*='pagination']"].forEach(token => {
    assert.equal(core.classifyJumpIntent({
      closest(selector) {
        return selector.includes(token) ? {} : null;
      }
    }), "ignore");
  });

  ["[class*='float']"].forEach(token => {
    assert.equal(core.classifyJumpIntent({
      closest(selector) {
        if (selector.includes(token)) return {};
        if (selector.includes("img,video,picture")) return {};
        return null;
      }
    }), "ignore");
  });

  ["product", "goods", "commodity"].forEach(className => {
    assert.equal(core.classifyJumpIntent({
      closest(selector) {
        if (selector.includes("[class*='" + className + "']")) return {};
        if (selector.includes("img,video,picture")) return {};
        return null;
      }
    }), "content");
  });

  assert.equal(core.classifyJumpIntent({
    closest(selector) {
      return selector.includes("tr") ? {} : null;
    },
    innerText: "￥2.5万-￥5万",
    textContent: "￥2.5万-￥5万"
  }), "none");

  [
    "img,video,picture",
    "[class*='title']",
    "[data-clipboard-text]"
  ].forEach(token => {
    assert.equal(core.classifyJumpIntent({
      closest(selector) {
        return selector.includes(token) ? {} : null;
      }
    }), "content");
  });

  assert.equal(core.classifyJumpIntent({
    closest() {
      return null;
    },
    innerText: "#五黑露甚紫米饼 五黑露甚紫米饼",
    textContent: "#五黑露甚紫米饼 五黑露甚紫米饼"
  }), "content");

  assert.equal(core.classifyJumpIntent({
    closest(selector) {
      return selector.includes("a[href]")
        ? { href: "https://www.douyin.com/note/7310000000000000003" }
        : null;
    }
  }), "content");
}

{
  const match = core.findBestRecordForSnapshot(
    {
      hrefs: [],
      imageUrls: [],
      ids: ["7644607026655509169"],
      text: "点击复制图文 ID \"7644607026655509169\""
    },
    []
  );

  assert.equal(match, null);
}

{
  const copyControl = {
    innerText: "",
    textContent: "",
    getAttribute(name) {
      return name === "title" ? "点击复制 ID" : null;
    },
    closest(selector) {
      return selector.includes("img,video,picture") ? this : null;
    }
  };

  assert.equal(core.classifyJumpIntent(copyControl), "ignore");
}

{
  const records = core.extractRecordsFromResponse(
    "/compass_api/shop/content/image_text_direct_trade/board_list",
    realShapeGraphicPayload
  );
  const match = core.findBestRecordForSnapshot(
    {
      hrefs: [],
      imageUrls: [],
      ids: [],
      text: "排名 1 #玛朵缇狸红野樱 不愧是男神收割... Noctis 1452960277 成交金额"
    },
    records
  );

  assert.equal(match && match.targetUrl, "https://www.douyin.com/note/7344444444444444444");
}

{
  const directUserHref = core.explainMatchForSnapshot(
    {
      hrefs: ["https://www.douyin.com/user/MS4wLjABAAAA123"],
      imageUrls: [],
      ids: [],
      text: "作者主页"
    },
    []
  );

  assert.equal(core.isDouyinContentUrl("https://www.douyin.com/user/MS4wLjABAAAA123"), false);
  assert.equal(core.isDouyinContentUrl("https://www.douyin.com/note/7311111111111111111"), true);
  assert.equal(directUserHref, null);
}

{
  const records = core.extractRecordsFromResponse(
    "/compass_api/content/rank/image_text_direct_trade",
    {
      data: {
        list: [{
          item_id: "7311111111111111111",
          title: "链接与记录 ID 不一致",
          share_url: "https://www.douyin.com/note/7322222222222222222"
        }]
      }
    }
  );

  assert.equal(records.length, 1);
  assert.equal(records[0].targetUrl, "https://www.douyin.com/note/7311111111111111111");
}

{
  const match = core.explainMatchForSnapshot(
    {
      hrefs: [],
      imageUrls: [],
      ids: [],
      text: "普通文本只带有标题的一小段内容"
    },
    [{
      kind: "graphic",
      id: "7311111111111111111",
      ids: ["7311111111111111111"],
      title: "一小段内容不能成为作品身份",
      targetUrl: "https://www.douyin.com/note/7311111111111111111",
      imageKeys: []
    }]
  );

  assert.equal(match, null);
}

{
  const records = core.extractRecordsFromResponse(
    "/compass_api/shop/video/artc_video/rank",
    {
      data: {
        GetArtcVideoRank: [{
          item_id: "7344444444444444444",
          arct_video: "图文榜单作品",
          cell_type: "article"
        }]
      }
    }
  );

  assert.equal(records[0].targetUrl, "https://www.douyin.com/note/7344444444444444444");
}

const productGraphicPayload = {
  data: {
    rank_list: [{
      content_info: {
        item_type: "photo",
        item_base_info: {
          item_id: "7665985628362263739",
          item_title: "即食板栗仁",
          item_cover: "https://p6-compass-sign.byteimg.com/work.webp"
        }
      },
      product_info: {
        product_id: "3815426820988338493",
        product_image: "https://p3-aio.ecombdimg.com/chestnut.webp"
      }
    }]
  }
};

{
  const records = core.extractRecordsFromResponse(
    "/compass_api/shop/content/image_text_direct_trade/board_list",
    productGraphicPayload
  );

  assert.equal(records.length, 1);
  assert.deepEqual(records[0].products, [{
    id: "3815426820988338493",
    targetUrl: "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338493&origin_type=buyin_profile_other",
    imageKeys: ["https://p3-aio.ecombdimg.com/chestnut.webp"]
  }]);
}

{
  ["12345678901", "1234567890123456789012345"].forEach(productId => {
    const records = core.extractRecordsFromResponse(
      "/compass_api/shop/content/image_text_direct_trade/board_list",
      {
        data: {
          rank_list: [{
            content_info: {
              item_type: "photo",
              item_base_info: {
                item_id: "7665985628362263739",
                item_title: "商品 ID 长度校验",
                item_cover: "https://p6-compass-sign.byteimg.com/work.webp"
              }
            },
            product_info: {
              product_id: productId,
              product_image: "https://p3-aio.ecombdimg.com/invalid.webp"
            }
          }]
        }
      }
    );

    assert.deepEqual(records[0].products, []);
  });

  const contentIdOnly = core.extractRecordsFromResponse(
    "/compass_api/shop/content/image_text_direct_trade/board_list",
    {
      data: {
        rank_list: [{
          content_info: {
            item_type: "photo",
            item_base_info: {
              item_id: "7665985628362263739",
              item_title: "作品 ID 不能当商品 ID",
              item_cover: "https://p6-compass-sign.byteimg.com/work.webp"
            }
          },
          product_info: {
            product_image: "https://p3-aio.ecombdimg.com/missing-id.webp"
          }
        }]
      }
    }
  );

  assert.deepEqual(contentIdOnly[0].products, []);
}

{
  const [record] = core.extractRecordsFromResponse(
    "/compass_api/shop/content/image_text_direct_trade/board_list",
    productGraphicPayload
  );
  const snapshot = {
    hrefs: [],
    imageUrls: ["https://p6-compass-sign.byteimg.com/work.webp?from=dom"],
    ids: [],
    text: "排名 1 即食板栗仁 成交金额"
  };
  const match = core.explainProductMatchForSnapshot(
    "https://p3-aio.ecombdimg.com/chestnut.webp?from=dom",
    snapshot,
    [record]
  );

  assert.equal(match.reason, "content_product_image");
  assert.equal(match.product.id, "3815426820988338493");

  const duplicateSameTarget = core.explainProductMatchForSnapshot(
    "https://p3-aio.ecombdimg.com/chestnut.webp",
    { hrefs: [], imageUrls: [], ids: [], text: "无内容匹配" },
    [record, Object.assign({}, record, { id: "7665985628362263740", title: "另一作品" })]
  );
  assert.equal(duplicateSameTarget.product.id, "3815426820988338493");

  const conflictingRecord = Object.assign({}, record, {
    id: "7665985628362263741",
    title: "冲突商品",
    targetUrl: "https://www.douyin.com/note/7665985628362263741",
    products: [{
      id: "3815426820988338494",
      targetUrl: "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338494&origin_type=buyin_profile_other",
      imageKeys: ["https://p3-aio.ecombdimg.com/chestnut.webp"]
    }]
  });
  const ambiguous = core.explainProductMatchForSnapshot(
    "https://p3-aio.ecombdimg.com/chestnut.webp",
    { hrefs: [], imageUrls: [], ids: [], text: "无内容匹配" },
    [record, conflictingRecord]
  );
  assert.equal(ambiguous.reason, "product_match_ambiguous");
  assert.equal(ambiguous.product, null);

  const mismatchedImage = core.explainProductMatchForSnapshot(
    "https://p3-aio.ecombdimg.com/other.webp",
    snapshot,
    [record]
  );
  assert.equal(mismatchedImage.reason, "product_image_mismatch");
  assert.equal(mismatchedImage.product, null);
}

{
  const records = core.extractRecordsFromResponse(
    "/compass_api/shop/video/artc_video/rank",
    {
      data: {
        GetArtcVideoRank: [{
          arct_video: {
            item_title: "即食板栗仁",
            item_cover: "https://p6-compass-sign.byteimg.com/live-work.webp"
          },
          bind_product_ids: ["3815426820988338493"],
          bind_products: [{
            product_id: "3815426820988338493",
            product_image: "https://p3-aio.ecombdimg.com/live-chestnut.webp",
            detail_h5_url: "https://example.invalid/untrusted"
          }]
        }]
      }
    }
  );

  assert.equal(records.length, 1, "a real artc_video row must survive without a content work ID");
  assert.equal(records[0].targetUrl, "");
  assert.equal(records[0].title, "即食板栗仁");
  assert.deepEqual(records[0].products, [{
    id: "3815426820988338493",
    targetUrl: "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3815426820988338493&origin_type=buyin_profile_other",
    imageKeys: ["https://p3-aio.ecombdimg.com/live-chestnut.webp"]
  }]);

  const match = core.explainProductMatchForSnapshot(
    "https://p3-aio.ecombdimg.com/live-chestnut.webp?from=dom",
    {
      hrefs: [],
      imageUrls: ["https://p3-aio.ecombdimg.com/live-chestnut.webp?from=dom"],
      ids: [],
      text: "即食板栗仁"
    },
    records
  );
  assert.equal(match.reason, "unique_product_image");
  assert.equal(match.product.id, "3815426820988338493");
}

{
  const payload = {
    data: {
      list: [{
        rank: 7,
        author_id: "998877665544332211",
        author_name: "测试达人",
        item_id: "7999999999999999999",
        item_title: "父对象不能成为视频",
        video_list: [{
          item_id: "7111111111111111111",
          item_title: "第一条视频",
          item_cover: "https://p3-sign.douyinpic.com/talent-one.webp?x-expires=1"
        }, {
          item_id: "7222222222222222222",
          item_title: "第二条视频",
          item_cover: "https://p3-sign.douyinpic.com/talent-two.webp?x-expires=2"
        }, {
          item_id: "73333333333",
          item_title: "非法 ID 视频",
          item_cover: "https://p3-sign.douyinpic.com/talent-invalid.webp"
        }]
      }]
    }
  };
  const rows = core.extractTalentVideoRowsFromResponse(
    "/compass_api/shop/mall/market/author_rank",
    payload
  );

  assert.equal(rows.length, 1);
  assert.equal(rows[0].authorId, "998877665544332211");
  assert.equal(rows[0].authorName, "测试达人");
  assert.equal(rows[0].rank, 7);
  assert.deepEqual(rows[0].videos, [{
    index: 0,
    id: "7111111111111111111",
    title: "第一条视频",
    targetUrl: "https://www.douyin.com/video/7111111111111111111",
    imageKeys: ["https://p3-sign.douyinpic.com/talent-one.webp"]
  }, {
    index: 1,
    id: "7222222222222222222",
    title: "第二条视频",
    targetUrl: "https://www.douyin.com/video/7222222222222222222",
    imageKeys: ["https://p3-sign.douyinpic.com/talent-two.webp"]
  }]);
  assert.equal(rows[0].videos[0].imageKeys.includes("https://p3-sign.douyinpic.com/talent-two.webp"), false);
  assert.deepEqual(
    core.extractTalentVideoRowsFromResponse("/compass_api/shop/video/video_rank", payload),
    []
  );
  assert.equal(
    core.extractTalentVideoRowsFromResponse(
      "/compass_api/shop/mall/market/common_rank",
      payload
    )[0].videos[1].id,
    "7222222222222222222",
    "the live common_rank alias must preserve the same per-video parsing"
  );
  assert.deepEqual(
    core.extractTalentVideoRowsFromResponse(
      "/compass_api/shop/mall/market/common_rank",
      { data: { list: [{ rank: 1, item_id: "7111111111111111111" }] } }
    ),
    [],
    "common_rank without a talent video list must not be promoted"
  );
}

{
  const videos = Array.from({ length: 20 }, (_, index) => ({
    item_id: "8" + String(index + 1).padStart(18, "0"),
    item_title: index === 4 || index === 5 ? "重复标题" : "视频 " + (index + 1),
    item_cover: index === 4 || index === 5
      ? "https://p6-compass-sign.byteimg.com/shared-cover.webp?token=" + index
      : "https://p6-compass-sign.byteimg.com/cover-" + (index + 1) + ".webp"
  }));
  videos[10].item_id = "invalid";
  const rows = core.extractTalentVideoRowsFromResponse(
    "https://compass.jinritemai.com/compass_api/shop/mall/market/author_rank?page_no=1",
    {
      data: {
        rank_list: [{
          rank_no: 3,
          author_info: {
            author_id: "887766554433221100",
            nickname: "嵌套达人"
          },
          video_list: videos
        }]
      }
    }
  );

  assert.equal(rows.length, 1);
  assert.equal(rows[0].videos.length, 19);
  assert.equal(rows[0].videos[10].index, 11, "dropping an invalid video must not shift later DOM positions");
  assert.equal(rows[0].videos[4].id, "8000000000000000005");
  assert.equal(rows[0].videos[5].id, "8000000000000000006");
  assert.deepEqual(rows[0].videos[4].imageKeys, ["https://p6-compass-sign.byteimg.com/shared-cover.webp"]);
  assert.deepEqual(rows[0].videos[5].imageKeys, ["https://p6-compass-sign.byteimg.com/shared-cover.webp"]);
}

{
  const [row] = core.extractTalentVideoRowsFromResponse(
    "/compass_api/shop/mall/market/author_rank",
    {
      data: {
        list: [{
          rank: 1,
          author_name: "字段隔离达人",
          video_list: [{
            product_info: {
              item_id: "3999999999999999999",
              product_image: "https://p3-aio.ecombdimg.com/product.webp"
            },
            item_base_info: {
              item_id: "7666666666666666666",
              item_title: "真实视频",
              item_cover: "https://p6-compass-sign.byteimg.com/real-video.webp"
            }
          }]
        }]
      }
    }
  );

  assert.equal(row.videos[0].id, "7666666666666666666", "a nested product item_id must never become the video ID");
  assert.equal(row.videos[0].title, "真实视频");
  assert.deepEqual(row.videos[0].imageKeys, ["https://p6-compass-sign.byteimg.com/real-video.webp"]);
}

{
  const rows = core.extractTalentVideoRowsFromResponse(
    "/compass_api/shop/mall/market/author_rank",
    {
      data: {
        list: [{
          rank: 1,
          author_name: "数字 ID 达人",
          video_list: [{
            item_id: 7666666666666666666,
            item_title: "已丢失精度的视频",
            item_cover: "https://p6-compass-sign.byteimg.com/rounded.webp"
          }]
        }]
      }
    }
  );

  assert.deepEqual(rows, [], "numeric long IDs must be rejected because JSON has already lost precision");
}

{
  const sourceUrl = "https://compass.jinritemai.com/compass_api/graphic/lander/interface/18598";
  const payload = {
    data: {
      rpc_data: {
        data: [
          baiyingGraphicRow(),
          baiyingGraphicRow({
            id: "7669720462696356281",
            title: "",
            cover: "https://p9-compass-sign.byteimg.com/baiying-empty-title.webp?x-signature=2",
            authorName: "空标题达人",
            publishTime: "2026/08/03 16:32:33"
          })
        ],
        page_result: { page_no: 1, page_size: 10, total: 100 }
      }
    }
  };
  const records = core.extractBaiyingGraphicRecordsFromResponse(sourceUrl, payload);

  assert.equal(records.length, 2);
  assert.deepEqual(records[0], {
    kind: "graphic",
    id: "7649281197138406011",
    ids: ["7649281197138406011"],
    title: "百应图文作品",
    authorName: "百应达人",
    publishTime: "2026/06/09 14:37:45",
    targetUrl: "https://www.douyin.com/note/7649281197138406011",
    candidateUrls: [],
    targetDecision: { reason: "baiying_graphic_id" },
    imageKeys: ["https://p6-compass-sign.byteimg.com/baiying-work.webp"],
    products: [],
    sourceUrl
  });
  assert.equal(records[0].ids.includes("3820939314917933334"), false, "product IDs must stay outside the work record");
  assert.equal(records[1].title, "", "an empty API title must not discard an otherwise identifiable row");
  assert.deepEqual(
    core.extractBaiyingGraphicRecordsFromResponse("/compass_api/graphic/lander/interface/18572", payload),
    [],
    "only the observed ranking-list interface may produce Baiying graphic records"
  );
}

{
  const sourceUrl = "/compass_api/graphic/lander/interface/18598";
  const records = core.extractBaiyingGraphicRecordsFromResponse(sourceUrl, {
    data: {
      rpc_data: {
        data: [
          baiyingGraphicRow({ id: 7649281197138406011 }),
          baiyingGraphicRow({ id: "short" })
        ]
      }
    }
  });
  assert.deepEqual(records, [], "numeric or malformed graphic IDs must be rejected instead of rounded or guessed");
}

{
  const sourceUrl = "/compass_api/graphic/lander/interface/18598";
  const first = baiyingGraphicRow({ title: "重复标题", cover: "https://p6-compass-sign.byteimg.com/one.webp" });
  const second = baiyingGraphicRow({
    id: "7669720462696356281",
    title: "重复标题",
    cover: "https://p6-compass-sign.byteimg.com/two.webp",
    authorName: "另一个达人",
    publishTime: "2026/08/03 16:32:33"
  });
  const records = core.extractBaiyingGraphicRecordsFromResponse(sourceUrl, {
    data: { rpc_data: { data: [first, second] } }
  });

  const coverMatch = core.explainBaiyingGraphicMatchForSnapshot({
    imageUrls: ["https://p9-compass-sign.byteimg.com/two.webp?from=dom"],
    text: "重复标题 另一个达人 发布时间:2026/08/03 16:32:33"
  }, records);
  assert.equal(coverMatch.reason, "baiying_graphic_cover");
  assert.equal(coverMatch.record.id, "7669720462696356281");

  const ambiguousTitle = core.explainBaiyingGraphicMatchForSnapshot({ imageUrls: [], text: "重复标题" }, records);
  assert.equal(ambiguousTitle.reason, "baiying_graphic_ambiguous");
  assert.equal(ambiguousTitle.record, null);
}

{
  const sourceUrl = "/compass_api/graphic/lander/interface/18598";
  const records = core.extractBaiyingGraphicRecordsFromResponse(sourceUrl, {
    data: {
      rpc_data: {
        data: [
          baiyingGraphicRow({ title: "图文作品甲", cover: "https://p6-compass-sign.byteimg.com/work-a.webp" }),
          baiyingGraphicRow({
            id: "7669720462696356281",
            title: "图文作品乙",
            cover: "https://p6-compass-sign.byteimg.com/work-b.webp",
            authorName: "达人乙"
          })
        ]
      }
    }
  });
  const conflict = core.explainBaiyingGraphicMatchForSnapshot({
    imageUrls: ["https://p9-compass-sign.byteimg.com/work-a.webp"],
    text: "图文作品乙 达人乙"
  }, records);

  assert.equal(conflict.reason, "baiying_graphic_conflict");
  assert.equal(conflict.record, null, "conflicting row evidence must fail closed even when the cover is unique");
}

{
  const sourceUrl = "/compass_api/shop/product/compete_product_detail/flow_source/flow_more?product_id=3834848173516521959";
  const repeatedTitle = "防晒啊出游军训都要涂#植物妈妈";
  const payload = {
    data: {
      list: [{
        item_id: "7672436816733162758",
        item_title: repeatedTitle,
        item_cover: "https://p6-compass-sign.byteimg.com/tos-cn-v-c9e10a/work-one~tplv-origin.image?x-expires=1",
        author_name: "琪琪优选-碧岗",
        publish_time: "08/06 15:14",
        product_id: "3834848173516521959"
      }, {
        item_id: "7673428318649126185",
        item_title: repeatedTitle,
        item_cover: "https://p3-compass-sign.byteimg.com/tos-cn-v-c9e10a/work-two~tplv-origin.image?x-expires=2",
        author_name: "琪琪优选-碧岗",
        publish_time: "08/07 01:19",
        product_id: "3834848173516521959"
      }]
    }
  };

  const records = core.extractCompetitorVideoRecordsFromResponse(sourceUrl, payload);
  assert.equal(records.length, 2, "the exact competitor-video endpoint must yield one record per video row");
  assert.equal(records[0].id, "7672436816733162758");
  assert.equal(records[1].id, "7673428318649126185");
  assert.equal(records[0].ids.includes("3834848173516521959"), false, "the parent product ID must not become a video ID");

  const match = core.explainCompetitorVideoMatchForSnapshot(
    "https://p9-compass-sign.byteimg.com/tos-cn-v-c9e10a/work-two~tplv-r3822kbksp-image.image?from=dom",
    { imageUrls: [], text: repeatedTitle + " 琪琪优选-碧岗 发布时间 08/07 01:19" },
    records
  );
  assert.equal(match.reason, "competitor_video_cover");
  assert.equal(match.record.id, "7673428318649126185", "a duplicate title must resolve by the clicked row's transformed cover");

  const contentFieldRecords = core.extractCompetitorVideoRecordsFromResponse(sourceUrl, {
    data: {
      list: [{
        content_info: {
          content_id: "7675555555555555555",
          content_title: "真实接口内容字段视频",
          item_cover: "https://p6-compass-sign.byteimg.com/content-field-video.webp"
        },
        product_id: "3834848173516521959"
      }]
    }
  });
  assert.equal(contentFieldRecords.length, 1, "content_id/content_title must be accepted on the exact video endpoint");
  assert.equal(contentFieldRecords[0].targetUrl, "https://www.douyin.com/video/7675555555555555555");

  assert.deepEqual(
    core.extractCompetitorVideoRecordsFromResponse("/compass_api/shop/product/compete_product_detail/core_index", payload),
    [],
    "other competitor-detail responses must not enter the video cache"
  );

  const sharedCoverRecords = core.extractCompetitorVideoRecordsFromResponse(sourceUrl, {
    data: {
      list: [{
        item_id: "7672436816733162758",
        item_title: repeatedTitle,
        item_cover: "https://p6-compass-sign.byteimg.com/shared-work.webp"
      }, {
        item_id: "7673428318649126185",
        item_title: repeatedTitle,
        item_cover: "https://p9-compass-sign.byteimg.com/shared-work.webp"
      }, {
        item_id: 7679999999999999999,
        item_title: "已经丢失精度的视频 ID",
        item_cover: "https://p6-compass-sign.byteimg.com/rounded.webp"
      }]
    }
  });
  assert.equal(sharedCoverRecords.length, 2, "numeric long IDs must be rejected instead of rounded");
  const ambiguous = core.explainCompetitorVideoMatchForSnapshot(
    "https://p3-compass-sign.byteimg.com/shared-work.webp?from=dom",
    { imageUrls: [], text: repeatedTitle },
    sharedCoverRecords
  );
  assert.equal(ambiguous.reason, "competitor_video_ambiguous");
  assert.equal(ambiguous.record, null, "the matcher must fail closed when cover and title identify multiple videos");
}

{
  // Real Data Compass v2026-11 schema: flow_more clears video_id and uses video_ref
  const sourceUrl = "/compass_api/shop/product/compete_product_detail/flow_source/flow_more?product_id=3853389940381581404";
  const payload = {
    data: [{
      base_info: {
        video_base_info: {
          author_info: { author_nick_name: "小小101的私服穿搭" },
          publish_time: 1794534606,
          video_id: "",
          video_image: "https://p9-compass-sign.byteimg.com/tos-cn-p-0015/owQA2FqlmB8c~tplv-r3822kbksp-image.image?x-expires=1",
          video_ref: "k1.9zxsECFtUAbw_BNk-EihYdIZHwwmFhGCvuMfg-qXERymJfkjVg",
          video_title: "小小家的王炸爆款排骨羽绒服"
        }
      }
    }]
  };
  const records = core.extractCompetitorVideoRecordsFromResponse(sourceUrl, payload);
  assert.equal(records.length, 1, "flow_more video_ref-only row must be extracted");
  assert.equal(records[0].videoRef, "k1.9zxsECFtUAbw_BNk-EihYdIZHwwmFhGCvuMfg-qXERymJfkjVg");
  assert.equal(records[0].authorName, "小小101的私服穿搭");
  assert.equal(records[0].targetUrl, "");

  const match = core.explainCompetitorVideoMatchForSnapshot(
    "https://p3-compass-sign.byteimg.com/tos-cn-p-0015/owQA2FqlmB8c~tplv-origin.image?from=dom",
    { imageUrls: [], text: "小小家的王炸爆款排骨羽绒服 小小101的私服穿搭" },
    records
  );
  assert.equal(match.reason, "competitor_video_cover");
  assert.equal(match.record.videoRef, "k1.9zxsECFtUAbw_BNk-EihYdIZHwwmFhGCvuMfg-qXERymJfkjVg");
}

{
  // Real Data Compass v2026-11 schema: bring_good_flow_hot_v2 uses video_ref without video_id
  const sourceUrl = "/compass_api/shop/video/video_rank/bring_good_flow_hot_v2";
  const payload = {
    data: {
      module_data: {
        video_bring_goods_rank: {
          compass_general_table_value: {
            data: [{
              cell_info: {
                product_list: {
                  product_list: [{
                    product_id: "3841217055974097302",
                    product_image: "https://p9-aio.ecombdimg.com/obj/ecom-shop-material/prod-a.jpeg"
                  }]
                },
                video: {
                  video: {
                    video_cover: "https://p3-compass-sign.byteimg.com/tos-cn-v-c9e10a/owaByNsriBB5~tplv-r3822kbksp-image.image?x-expires=1",
                    video_ref: "k1.Pzl5NaL9mT8SnvjDEUEcALQ09PIK4MRp8AaHFkEmlLVFoSlurQ",
                    video_title: "双控免布线遥控开关 床头加开关"
                  }
                }
              }
            }, {
              cell_info: {
                product_list: {
                  product_list: [{
                    product_id: "3841217055974097399",
                    product_image: "https://p9-aio.ecombdimg.com/obj/ecom-shop-material/prod-b.jpeg"
                  }]
                },
                video: {
                  video: {
                    video_cover: "https://p6-compass-sign.byteimg.com/tos-cn-v-c9e10a/secondRowCover~tplv-r3822kbksp-image.image?x-expires=1",
                    video_ref: "k1.SecondRowRef1234567890abcdefghijk",
                    video_title: "第二行公开视频标题测试"
                  }
                }
              }
            }]
          }
        }
      }
    }
  };
  const records = core.extractRecordsFromResponse(sourceUrl, payload);
  assert.equal(records.length, 2, "multi-row video_ref container must emit one clean record per row");
  assert.equal(records[0].kind, "video");
  assert.equal(records[0].videoRef, "k1.Pzl5NaL9mT8SnvjDEUEcALQ09PIK4MRp8AaHFkEmlLVFoSlurQ");
  assert.equal(records[0].products.length, 1, "row 0 must not absorb products from row 1 via container wrapper");
  assert.equal(records[1].videoRef, "k1.SecondRowRef1234567890abcdefghijk");
  assert.equal(records[1].products.length, 1);

  const match = core.explainMatchForSnapshot(
    {
      hrefs: [],
      imageUrls: ["https://p9-compass-sign.byteimg.com/tos-cn-v-c9e10a/secondRowCover~tplv-other.image?from=dom"],
      text: "第二行公开视频标题测试"
    },
    records
  );
  assert.equal(match && match.reason, "image");
  assert.equal(match && match.record && match.record.videoRef, "k1.SecondRowRef1234567890abcdefghijk");
}

{
  // Same author avatar + same product image + same title must still match uniquely by video_cover
  const sourceUrl = "/compass_api/shop/video/video_rank/bring_good_flow_hot_v2";
  const sharedAvatar = "https://p11.douyinpic.com/aweme/100x100/aweme-avatar/mosaic-legacy_3796.jpeg";
  const sharedProductImg = "https://p3-aio.ecombdimg.com/obj/ecom-shop-material/shared-prod.jpeg";
  const sharedTitle = "双控免布线遥控开关 床头加开关";
  const payload = {
    data: {
      list: [{
        cell_info: {
          product_list: { product_list: [{ product_id: "3846368411680637428", product_image: sharedProductImg }] },
          video: {
            video: {
              author: { cover_url: sharedAvatar },
              video_cover: "https://p3-compass-sign.byteimg.com/tos-cn-v/cover-row-a~tplv-origin.image",
              video_ref: "k1.RowAVideoRef1234567890abcdefghij",
              video_title: sharedTitle
            }
          }
        }
      }, {
        cell_info: {
          product_list: { product_list: [{ product_id: "3846368411680637428", product_image: sharedProductImg }] },
          video: {
            video: {
              author: { cover_url: sharedAvatar },
              video_cover: "https://p3-compass-sign.byteimg.com/tos-cn-v/cover-row-b~tplv-origin.image",
              video_ref: "k1.RowBVideoRef1234567890abcdefghij",
              video_title: sharedTitle
            }
          }
        }
      }]
    }
  };
  const records = core.extractRecordsFromResponse(sourceUrl, payload);
  assert.equal(records.length, 2);

  const matchA = core.explainMatchForSnapshot(
    {
      hrefs: [],
      imageUrls: [
        "https://p6-compass-sign.byteimg.com/tos-cn-v/cover-row-a~tplv-r3822kbksp-image.image",
        sharedAvatar,
        sharedProductImg
      ],
      text: sharedTitle
    },
    records
  );
  assert.equal(matchA && matchA.reason, "image");
  assert.equal(
    matchA && matchA.record && matchA.record.videoRef,
    "k1.RowAVideoRef1234567890abcdefghij",
    "shared avatar and shared product image must not cause ambiguity when video covers differ"
  );
}

{
  // Product ranking rows must never fabricate bogus douyin.com/note/<product_id> URLs
  const productPayload = {
    data: {
      data_result: [{
        product_info: {
          id: "3853389940381581404",
          name: "【蜜柚】2026新款90白鸭绒排骨连帽羽绒服",
          image_url: "https://p9-aio.ecombdimg.com/obj/ecom-shop-material/prod.jpeg",
          price_bin: "¥199",
          product_detail_h5_url: "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=3853389940381581404"
        }
      }]
    }
  };
  assert.deepEqual(
    core.extractRecordsFromResponse("/compass_api/shop/product/product_rank/video_bring_good", productPayload),
    [],
    "product_rank product rows must not become bogus Douyin content records"
  );
  assert.deepEqual(
    core.extractRecordsFromResponse("/compass_api/shop/product/product_rank/market_hot_sale", productPayload),
    [],
    "market_hot_sale product rows must not become bogus Douyin content records"
  );
}

console.log("core tests passed");
