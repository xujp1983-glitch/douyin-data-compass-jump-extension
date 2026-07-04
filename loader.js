(function () {
  if (window.__doudianJumpLoaderInstalled) {
    return;
  }

  window.__doudianJumpLoaderInstalled = true;

  const files = ["core.js", "xhr.js"];
  let fallbackStarted = false;

  function getInjectionRoot() {
    return document.documentElement || document.head || document.body;
  }

  function injectNext(index) {
    if (index >= files.length) {
      return;
    }

    const root = getInjectionRoot();
    if (!root) {
      setTimeout(function () {
        injectNext(index);
      }, 10);
      return;
    }

    const script = document.createElement("script");
    script.src = chrome.runtime.getURL(files[index]);
    script.async = false;

    script.onload = function () {
      script.remove();
      injectNext(index + 1);
    };

    script.onerror = function () {
      script.remove();
      console.error("[创新跳转插件] 页面脚本注入失败:", files[index]);
    };

    console.log("[创新跳转插件] 通过 fallback 注入页面脚本:", files[index]);
    root.appendChild(script);
  }

  function injectWithBackground() {
    if (!chrome.runtime || !chrome.runtime.sendMessage) {
      return false;
    }

    chrome.runtime.sendMessage(
      {
        action: "doudianInjectMainWorld",
        files
      },
      function (response) {
        if (chrome.runtime.lastError || !response || !response.success) {
          console.warn(
            "[创新跳转插件] MAIN world 注入失败，切换 fallback:",
            (chrome.runtime.lastError && chrome.runtime.lastError.message) || (response && response.error) || "no-response"
          );
          if (!fallbackStarted) {
            fallbackStarted = true;
            injectNext(0);
          }
          return;
        }

        console.log("[创新跳转插件] MAIN world 注入成功");
      }
    );

    return true;
  }

  if (!injectWithBackground()) {
    fallbackStarted = true;
    injectNext(0);
  }
})();
