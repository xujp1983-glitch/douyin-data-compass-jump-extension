chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.action !== "doudianInjectMainWorld") {
    return false;
  }

  const tabId = sender && sender.tab && sender.tab.id;
  if (!tabId || !chrome.scripting || !chrome.scripting.executeScript) {
    sendResponse({ success: false, error: "missing tabId or chrome.scripting" });
    return false;
  }

  chrome.scripting.executeScript(
    {
      target: {
        tabId,
        frameIds: sender.frameId === undefined ? [0] : [sender.frameId]
      },
      files: message.files || ["core.js", "xhr.js"],
      world: "MAIN"
    },
    () => {
      if (chrome.runtime.lastError) {
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
        return;
      }

      sendResponse({ success: true });
    }
  );

  return true;
});
