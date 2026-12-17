// 安裝或更新時註冊選單。只有反白文字時，才會看到這個選項。
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => chrome.contextMenus.create({
    id: 'game', title: 'Analyze with GameLens', contexts: ['selection']
  }))
})

// 每次開新分頁都給一組獨立的代號，避免同時分析兩段文章時互相覆蓋。
// 網址只含代號，原文暫存在瀏覽器記憶體，讀完就移除。
async function openLab(text = '') {
  const key = text ? crypto.randomUUID() : ''
  if (key) await chrome.storage.session.set({[key]: text.slice(0, 4000)})
  try {
    await chrome.tabs.create({url: chrome.runtime.getURL('lab.html') + '#' + key})
  } catch (error) {
    if (key) await chrome.storage.session.remove(key)
    throw error
  }
}
chrome.contextMenus.onClicked.addListener(info => {
  if (info.menuItemId === 'game') openLab(info.selectionText)
})
chrome.action.onClicked.addListener(() => openLab())
