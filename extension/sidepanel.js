document.addEventListener('DOMContentLoaded', () => {
    // ─── Element References ───────────────────────────────
    const jsonBtn    = document.getElementById('btn-json');
    const aiBtn      = document.getElementById('btn-ai');
    const panelJson  = document.getElementById('panel-json');
    const panelAi    = document.getElementById('panel-ai');
    const jsonData   = document.getElementById('json-data');
    const examUrl    = document.getElementById('exam-url');
    const fetchBtn   = document.getElementById('fetch-btn');
    const copyJson   = document.getElementById('copy-json');
    const apiKey     = document.getElementById('api-key');
    const modelName  = document.getElementById('model-name');
    const toggleKey  = document.getElementById('toggle-key');
    const startBtn   = document.getElementById('start-btn');
    const stopBtn    = document.getElementById('stop-btn');
    const statusDot  = document.getElementById('status-dot');
    const statusCard = document.getElementById('status');
    const statusText = document.getElementById('status-text');
    const progressWrap  = document.getElementById('progress-wrap');
    const progressBar   = document.getElementById('progress-bar');
    const progressLabel = document.getElementById('progress-label');
    const logArea    = document.getElementById('log-area');
    const clearLog   = document.getElementById('clear-log');

    let currentMode = 'json';

    // ─── Persist / Restore Settings ──────────────────────
    chrome.storage.local.get(['mode', 'jsonData', 'apiKey', 'modelName', 'examUrl'], (res) => {
        if (res.mode)      setMode(res.mode);
        if (res.jsonData)  jsonData.value  = res.jsonData;
        if (res.apiKey)    apiKey.value    = res.apiKey;
        if (res.modelName) modelName.value = res.modelName;
        if (res.examUrl)   examUrl.value   = res.examUrl;
    });

    jsonData.addEventListener('input',   () => chrome.storage.local.set({ jsonData: jsonData.value }));
    apiKey.addEventListener('input',     () => chrome.storage.local.set({ apiKey: apiKey.value }));
    modelName.addEventListener('input',  () => chrome.storage.local.set({ modelName: modelName.value }));
    examUrl.addEventListener('input',    () => chrome.storage.local.set({ examUrl: examUrl.value }));

    // ─── Mode Toggle ──────────────────────────────────────
    function setMode(mode) {
        currentMode = mode;
        const isJson = mode === 'json';
        jsonBtn.classList.toggle('active', isJson);
        aiBtn.classList.toggle('active', !isJson);
        panelJson.classList.toggle('active', isJson);
        panelAi.classList.toggle('active', !isJson);
        chrome.storage.local.set({ mode });
    }

    jsonBtn.addEventListener('click', () => setMode('json'));
    aiBtn.addEventListener('click',   () => setMode('ai'));

    // ─── Show/Hide API Key ────────────────────────────────
    toggleKey.addEventListener('click', () => {
        const isHidden = apiKey.type === 'password';
        apiKey.type = isHidden ? 'text' : 'password';
    });

    // ─── Log Utility ─────────────────────────────────────
    function addLog(msg, type = 'default') {
        const empty = logArea.querySelector('.log-empty');
        if (empty) empty.remove();

        const now = new Date();
        const time = now.toTimeString().slice(0, 8);

        const entry = document.createElement('div');
        entry.className = 'log-entry';
        entry.innerHTML = `
            <span class="log-time">${time}</span>
            <span class="log-msg ${type}">${msg}</span>
        `;
        logArea.appendChild(entry);
        logArea.scrollTop = logArea.scrollHeight;
    }

    clearLog.addEventListener('click', () => {
        logArea.innerHTML = '<div class="log-empty">No activity yet</div>';
    });

    // ─── Copy JSON ────────────────────────────────────────
    copyJson.addEventListener('click', () => {
        if (!jsonData.value.trim()) return;
        navigator.clipboard.writeText(jsonData.value).then(() => {
            copyJson.classList.add('copied');
            setTimeout(() => copyJson.classList.remove('copied'), 1500);
        });
    });

    // ─── Fetch Answers ────────────────────────────────────
    fetchBtn.addEventListener('click', async () => {
        const urlRaw = examUrl.value.trim();
        if (!urlRaw) {
            setStatus('Enter an exam URL first.', 'error');
            addLog('No URL provided', 'err');
            return;
        }

        // Extract exam slug/path from the URL
        // Supports: https://chorcha.net/exam/Thy0e_7th_ or with ?teacher=...
        let apiUrl;
        try {
            const parsed = new URL(urlRaw);
            // Build API URL: mujib.chorcha.net + same path + original query
            apiUrl = `https://mujib.chorcha.net${parsed.pathname}${parsed.search}`;
        } catch(e) {
            setStatus('Invalid URL format.', 'error');
            addLog('Invalid URL: ' + urlRaw, 'err');
            return;
        }

        fetchBtn.disabled = true;
        fetchBtn.classList.add('loading');
        setStatus('Fetching answers from API...', 'running');
        addLog('Fetching: ' + apiUrl, 'info');

        try {
            // Ask the active tab's content script to fetch (it has cookie access)
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

            if (!tab || !tab.url.includes('chorcha.net')) {
                throw new Error('Open a chorcha.net tab first so cookies are available.');
            }

            const response = await chrome.tabs.sendMessage(tab.id, {
                action: 'FETCH_EXAM_ANSWERS',
                apiUrl: apiUrl
            });

            if (response.status === 'error') {
                throw new Error(response.message);
            }

            // response.answers = { "1": "C", "2": "A", ... }
            const answers = response.answers;
            const count   = Object.keys(answers).length;

            if (count === 0) {
                throw new Error('No answers found in the API response.');
            }

            // Build the clean serial JSON format: [{"1":"C"},{"2":"B"},...]
            const serialJson = JSON.stringify(
                Object.entries(answers).map(([k, v]) => ({ [k]: v })),
                null, 2
            );

            jsonData.value = serialJson;
            chrome.storage.local.set({ jsonData: serialJson });

            setStatus(`Fetched ${count} answers successfully.`, 'success');
            addLog(`Loaded ${count} answers into JSON field`, 'ok');

        } catch(e) {
            setStatus('Fetch failed: ' + e.message, 'error');
            addLog('Fetch error: ' + e.message, 'err');
        } finally {
            fetchBtn.disabled = false;
            fetchBtn.classList.remove('loading');
        }
    });

    // ─── Status Helpers ───────────────────────────────────
    const ICONS = {
        spinner: `<svg class="status-icon spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>`,
        check:   `<svg class="status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20,6 9,17 4,12"/></svg>`,
        x:       `<svg class="status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
        warn:    `<svg class="status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
        info:    `<svg class="status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`
    };

    function setStatus(msg, state = '') {
        const icon = state === 'running' ? ICONS.spinner
                   : state === 'success' ? ICONS.check
                   : state === 'error'   ? ICONS.x
                   : state === 'warning' ? ICONS.warn
                   : ICONS.info;

        statusCard.className = `status-card ${state}`;
        statusCard.innerHTML = `${icon}<span id="status-text">${msg}</span>`;

        statusDot.className = `status-dot ${state || 'idle'}`;
    }

    function setProgress(done, total) {
        if (total <= 0) {
            progressWrap.classList.add('hidden');
            return;
        }
        progressWrap.classList.remove('hidden');
        const pct = Math.round((done / total) * 100);
        progressBar.style.width = pct + '%';
        progressLabel.textContent = `${done} / ${total}`;
    }

    // ─── Start Automation ─────────────────────────────────
    startBtn.addEventListener('click', async () => {
        startBtn.disabled = true;
        stopBtn.disabled  = false;
        startBtn.innerHTML = `<svg class="status-icon spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg><span>Running...</span>`;

        setStatus('Connecting to tab...', 'running');
        addLog('Automation started', 'info');

        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

            if (!tab || !tab.url.includes('chorcha.net')) {
                throw new Error('Please navigate to a chorcha.net quiz page first.');
            }

            const config = {
                mode:      currentMode,
                jsonData:  jsonData.value,
                apiKey:    apiKey.value,
                modelName: modelName.value
            };

            setStatus('Automation running... Please wait.', 'running');
            addLog(`Mode: ${currentMode.toUpperCase()} | Tab: ${tab.title.slice(0, 35)}...`, 'info');

            // Listen for progress updates from content script
            const progressListener = (msg) => {
                if (msg.action === 'PROGRESS_UPDATE') {
                    setProgress(msg.done, msg.total);
                    addLog(`Answered Q${msg.done} of ${msg.total}`, 'ok');
                } else if (msg.action === 'RECHECK_START') {
                    setStatus('Re-checking missed questions...', 'running');
                    addLog(`Re-checking ${msg.count} missed question(s)`, 'warn');
                } else if (msg.action === 'LOG') {
                    addLog(msg.text, msg.level || 'default');
                }
            };
            chrome.runtime.onMessage.addListener(progressListener);

            const response = await chrome.tabs.sendMessage(tab.id, {
                action: 'START_AUTOMATION',
                config: config
            });

            chrome.runtime.onMessage.removeListener(progressListener);

            if (response && response.status === 'stopped') {
                setStatus('Automation stopped by user.', 'warning');
                addLog('Stopped by user', 'warn');
            } else if (response && response.status === 'error') {
                throw new Error(response.message);
            } else {
                const answered = response && response.answered != null ? response.answered : '?';
                const total    = response && response.total != null ? response.total : '?';
                setStatus(`Done! Answered ${answered} of ${total} questions.`, 'success');
                addLog(`Completed: ${answered}/${total} answered`, 'ok');
                if (response && response.skipped > 0) {
                    addLog(`${response.skipped} question(s) could not be answered`, 'warn');
                }
            }
        } catch (error) {
            setStatus('Error: ' + error.message, 'error');
            addLog('Error: ' + error.message, 'err');
        } finally {
            startBtn.disabled = false;
            stopBtn.disabled  = true;
            startBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="5,3 19,12 5,21"/></svg><span>Start Automation</span>`;
            progressWrap.classList.add('hidden');
        }
    });

    // ─── Stop Automation ──────────────────────────────────
    stopBtn.addEventListener('click', async () => {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab) {
                await chrome.tabs.sendMessage(tab.id, { action: 'STOP_AUTOMATION' });
                addLog('Stop signal sent', 'warn');
                setStatus('Stopping...', 'warning');
            }
        } catch (e) {
            addLog('Could not send stop signal: ' + e.message, 'err');
        }
        stopBtn.disabled = true;
    });
});
