const assert = require("node:assert/strict");
const core = require("../core.js");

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

console.log("core tests passed");
