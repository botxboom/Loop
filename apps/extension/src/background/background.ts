const API_BASE = 'http://localhost:8000/api/v1';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'save-to-loop',
    title: 'Save to Loop',
    contexts: ['page', 'selection', 'link', 'image'],
  });

  chrome.contextMenus.create({
    id: 'save-to-loop-page',
    title: 'Save this page',
    contexts: ['page'],
  });

  chrome.contextMenus.create({
    id: 'save-to-loop-selection',
    title: 'Save selected text',
    contexts: ['selection'],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const payload: Record<string, unknown> = {
    content_type: 'link',
    source_url: tab?.url,
    title: tab?.title,
  };

  if (info.selectionText) {
    payload.content_type = 'note';
    payload.raw_text = info.selectionText;
  }

  if (info.linkUrl) {
    payload.source_url = info.linkUrl;
  }

  if (info.mediaType === 'image') {
    payload.content_type = 'screenshot';
    payload.source_url = info.srcUrl;
  }

  try {
    const res = await fetch(`${API_BASE}/memories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'Loop',
        message: 'Saved to your memory!',
      });
    } else {
      const body = await res.json().catch(() => ({}));
      console.error('Save failed:', res.status, body);
    }
  } catch (err) {
    console.error('Failed to save to Loop:', err);
  }
});

chrome.commands.onCommand.addListener((command) => {
  if (command === 'save-page') {
    chrome.tabs.query({ active: true, currentWindow: true }, async ([tab]) => {
      if (!tab?.id || !tab.url) return;

      try {
        const res = await fetch(`${API_BASE}/memories`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content_type: 'bookmark',
            source_url: tab.url,
            title: tab.title,
          }),
        });

        if (res.ok) {
          chrome.tabs.sendMessage(tab.id, {
            type: 'LOOP_SAVED',
            message: 'Page saved to Loop!',
          });
        }
      } catch (err) {
        console.error('Failed to save page:', err);
      }
    });
  }
});
