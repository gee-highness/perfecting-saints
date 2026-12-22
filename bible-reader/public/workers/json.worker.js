// A simple formatter for bytes.
const formatBytes = (bytes, decimals = 2) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

// The reader is served under /bible/ inside the church app (public worker scripts are not rewritten by Vite).
const BASE = '/bible/';

self.onmessage = async (event) => {
    const { versionId, versionMeta } = event.data;
    console.log(`[Worker] Received message to download version: ${versionId}`);
    const url = `${BASE}bibles/${versionId}.json`;

    try {
        console.log(`[Worker] Posting initial progress for ${versionMeta.name}`);
        postMessage({ type: 'progress', payload: { progress: 0, message: `Preparing to download ${versionMeta.name}...` } });

        console.log(`[Worker] Fetching URL: ${url}`);
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        if (!response.body) {
            throw new Error("Response body is null");
        }

        const contentLength = response.headers.get('Content-Length');
        const totalSize = contentLength ? parseInt(contentLength, 10) : 0;
        let receivedLength = 0;
        console.log(`[Worker] Total download size: ${formatBytes(totalSize)}`);

        const reader = response.body.getReader();
        const chunks = [];
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            receivedLength += value.length;
            if (totalSize > 0) {
                const percent = Math.round((receivedLength / totalSize) * 100);
                const downloadProgress = 0 + (percent * 0.5); // Download is first 50%
                postMessage({
                    type: 'progress',
                    payload: {
                        progress: downloadProgress,
                        message: `Downloading ${versionMeta.name} (${formatBytes(receivedLength)} / ${formatBytes(totalSize)})`
                    }
                });
            } else {
                 postMessage({
                    type: 'progress',
                    payload: {
                        message: `Downloading ${versionMeta.name} (${formatBytes(receivedLength)})`
                    }
                });
            }
        }
        console.log(`[Worker] Download finished. Total received: ${formatBytes(receivedLength)}`);

        postMessage({ type: 'progress', payload: { progress: 50, message: `Download complete. Processing data...` } });
        
        const blob = new Blob(chunks);
        const versionDataText = await blob.text();
        console.log('[Worker] Parsing JSON data...');
        const versionData = JSON.parse(versionDataText);
        console.log('[Worker] JSON parsed successfully.');
        
        postMessage({ type: 'complete', payload: { versionData } });
        console.log('[Worker] "complete" message posted to main thread.');

    } catch (e) {
        console.error(`[Worker] An error occurred for ${versionMeta.name}:`, e);
        postMessage({ type: 'error', payload: `Worker error for ${versionMeta.name}: ${e.message}` });
    }
};
