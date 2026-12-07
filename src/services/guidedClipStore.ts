const DATABASE = "ankur-guided-challenge";
const STORE = "performance-clips";

function withClips<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      try {
        const transaction = db.transaction(STORE, mode);
        const result = action(transaction.objectStore(STORE));
        transaction.oncomplete = () => {
          db.close();
          resolve(result.result);
        };
        transaction.onabort = () => {
          db.close();
          reject(transaction.error);
        };
      } catch (error) {
        db.close();
        reject(error);
      }
    };
  });
}

export function storeGuidedClip(id: string, clip: Blob) {
  return withClips("readwrite", (store) => store.put(clip, id));
}

export function getGuidedClip(id: string): Promise<Blob | undefined> {
  return withClips("readonly", (store) => store.get(id));
}

export function deleteGuidedClip(id: string) {
  return withClips("readwrite", (store) => store.delete(id));
}

export function clearGuidedClips() {
  return withClips("readwrite", (store) => store.clear());
}
