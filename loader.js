(function () {
  if (window.__doudianJumpLoaderInstalled) return;
  window.__doudianJumpLoaderInstalled = true;

  const version = chrome.runtime.getManifest().version;
  const files = ["core.js", "xhr.js"];

  document.addEventListener("keydown", event => {
    if (!event || !event.isTrusted) return;
    if (!event.ctrlKey || !event.altKey || !event.shiftKey || event.code !== "KeyR") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    chrome.runtime.reload();
  }, true);

  function injectNext(index) {
    if (index >= files.length) return;

    const root = document.documentElement || document.head || document.body;
    if (!root) {
      setTimeout(() => injectNext(index), 10);
      return;
    }

    const script = document.createElement("script");
    script.src = chrome.runtime.getURL(files[index]) + "?v=" + encodeURIComponent(version);
    script.async = false;
    script.onload = () => {
      script.remove();
      injectNext(index + 1);
    };
    script.onerror = () => {
      script.remove();
      console.error("[创新跳转插件] 页面脚本注入失败:", files[index]);
    };
    root.appendChild(script);
  }

  injectNext(0);
})();
