export type StorageArea = 'local' | 'sync'

// Reference chrome.storage.* literally (no dynamic property access) so that
// the Chrome Web Store review can statically detect use of the "storage" permission.
const getStorageArea = (
  storageArea: StorageArea
): chrome.storage.LocalStorageArea | chrome.storage.SyncStorageArea =>
  storageArea === 'sync' ? chrome.storage.sync : chrome.storage.local

export class BrowserStorage<T> {
  storageArea: chrome.storage.LocalStorageArea | chrome.storage.SyncStorageArea

  constructor(storageArea: StorageArea) {
    this.storageArea = getStorageArea(storageArea)
  }

  get = async (key: string): Promise<T> => {
    return new Promise((resolve) => {
      this.storageArea.get(key, (item) => resolve(item[key]))
    })
  }

  set = async (key: string, value: T): Promise<void> => {
    return new Promise((_, reject) => {
      this.storageArea.set({ [key]: value }, () => {
        const { lastError } = chrome.runtime
        if (lastError) return reject(lastError)
      })
    })
  }
}
