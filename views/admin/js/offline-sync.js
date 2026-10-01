// Listen for the browser to come back online
window.addEventListener('online', async () => {
    console.log('🌐 Internet connection restored. Checking for offline scans...');
    
    // Check if we have the OfflineQueue available
    if (!window.OfflineQueue) return;

    try {
        const pendingScans = await window.OfflineQueue.getAll();
        
        if (pendingScans.length === 0) {
            console.log('✅ No pending offline scans.');
            return;
        }

        console.log(`🔄 Found ${pendingScans.length} pending scan(s). Syncing to server...`);
        
        let successCount = 0;
        let failCount = 0;

        for (const scan of pendingScans) {
            try {
                // Send the exact same payload to the backend
                const response = await apiRequest(scan.url, {
                    method: scan.method,
                    body: JSON.stringify(scan.payload)
                });

                if (response.ok) {
                    // If successful, remove it from the offline database
                    await window.OfflineQueue.remove(scan.payload.offlineId);
                    successCount++;
                    console.log(`✅ Synced: ${scan.payload.qrToken}`);
                } else {
                    failCount++;
                    console.warn(`⚠️ Failed to sync ${scan.payload.qrToken}:`, response.data?.message);
                }
            } catch (error) {
                failCount++;
                console.error(`❌ Network error syncing ${scan.payload.qrToken}:`, error);
            }
        }

        // Show a visual feedback to the user
        if (successCount > 0) {
            alert(`🎉 Successfully synced ${successCount} offline attendance record(s)!`);
            // Optional: Reload the page or update UI to reflect new data
            // window.location.reload(); 
        }
        
        if (failCount > 0) {
            console.warn(`⚠️ ${failCount} scan(s) failed to sync. They will be retried next time.`);
        }

    } catch (error) {
        console.error('❌ Error during offline sync:', error);
    }
});

// Optional: Also try to sync immediately on page load, just in case 
// the internet came back while the tab was closed.
window.addEventListener('load', () => {
    if (navigator.onLine && window.OfflineQueue) {
        // Trigger the online event manually to check for pending items
        window.dispatchEvent(new Event('online'));
    }
});