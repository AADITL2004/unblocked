// Clicking the toolbar button gives access to the current tab only (activeTab).
chrome.action.onClicked.addListener(tab => {
  chrome.sidePanel.open({ windowId: tab.windowId });
  // If the panel is already open, ask it to check the new page.
  chrome.runtime.sendMessage({ type: 'scan' }).catch(() => {});
});
