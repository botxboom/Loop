chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'GET_PAGE_CONTENT') {
    sendResponse({
      title: document.title,
      url: window.location.href,
      selectedText: window.getSelection()?.toString() || '',
    });
  }

  if (message.type === 'LOOP_SAVED') {
    const toast = document.createElement('div');
    toast.style.cssText = `
      position: fixed; top: 16px; right: 16px; z-index: 99999;
      background: #1a73e8; color: white; padding: 12px 20px;
      border-radius: 8px; font-family: -apple-system, sans-serif;
      font-size: 14px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      animation: slideIn 0.3s ease;
    `;
    toast.textContent = 'Saved to Loop ✓';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  return true;
});
