// views/admin/js/offline-db.js

const DB_NAME = 'EdulogOfflineDB';
const DB_VERSION = 2; // ✅ Incremented to 2 to force recreation with the correct keyPath
const STORE_NAME = 'pendingScans';

let db;

// 1. Initialize the Database
const initDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
      console.error('IndexedDB error:', event.target.error);
      reject(event.target.error);
    };

    request.onsuccess = (event) => {
      db = event.target.result;
      console.log('✅ IndexedDB initialized successfully.');
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = event.target.result;
      
      // Delete old store if it exists (from version 1) to prevent keyPath conflicts
      if (database.objectStoreNames.contains(STORE_NAME)) {
        database.deleteObjectStore(STORE_NAME);
      }
      
      // ✅ Use dotted keyPath to point directly to payload.offlineId
      database.createObjectStore(STORE_NAME, { keyPath: 'payload.offlineId' });
    };
  });
};

// 2. Enqueue a Scan (Save to Offline DB)
window.OfflineQueue = {
  enqueue: async (scanData) => {
    if (!db) await initDB();
    
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      // Add a timestamp so we know when it was scanned
      const record = {
        ...scanData,
        queuedAt: new Date().toISOString()
      };

      const request = store.put(record);

      request.onsuccess = () => {
        console.log('💾 Scan saved offline:', record.payload.qrToken || record.payload.studentId);
        resolve();
      };

      request.onerror = (event) => {
        console.error('Failed to save scan offline:', event.target.error);
        reject(event.target.error);
      };
    });
  },

  // 3. Get All Pending Scans
  getAll: async () => {
    if (!db) await initDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = (event) => reject(event.target.error);
    });
  },

  // 4. Clear a Specific Scan (After successful sync)
  remove: async (offlineId) => {
    if (!db) await initDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      // ✅ IndexedDB automatically uses the keyPath to find the record to delete
      const request = store.delete(offlineId);

      request.onsuccess = () => resolve();
      request.onerror = (event) => reject(event.target.error);
    });
  },

  // 5. Clear All Scans
  clearAll: async () => {
    if (!db) await initDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.clear();

      request.onsuccess = () => resolve();
      request.onerror = (event) => reject(event.target.error);
    });
  }
};

// Initialize DB as soon as the script loads
initDB();