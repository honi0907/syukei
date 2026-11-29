const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const startServerBtn = document.getElementById('startServerBtn');
const stopServerBtn = document.getElementById('stopServerBtn');
const addressSection = document.getElementById('addressSection');
const addressServerHint = document.getElementById('addressServerHint');
const openParentBtn = document.getElementById('openParentBtn');
const openScoreBtn = document.getElementById('openScoreBtn');
const openScoreFullscreenBtn = document.getElementById('openScoreFullscreenBtn');
const serverStartProgress = document.getElementById('serverStartProgress');
const serverStartProgressBar = document.getElementById('serverStartProgressBar');
const serverStartProgressText = document.getElementById('serverStartProgressText');

let serverStartProgressDelay = null;
let serverStartProgressTimer = null;

function hideServerStartProgress() {
    if (serverStartProgressDelay) {
        clearTimeout(serverStartProgressDelay);
        serverStartProgressDelay = null;
    }
    if (serverStartProgressTimer) {
        clearInterval(serverStartProgressTimer);
        serverStartProgressTimer = null;
    }
    if (serverStartProgress) {
        serverStartProgress.hidden = true;
    }
    if (serverStartProgressBar) {
        serverStartProgressBar.style.width = '0%';
    }
    if (serverStartProgressText) {
        serverStartProgressText.textContent = '0%';
    }
}

function finishServerStartProgress() {
    if (serverStartProgressDelay) {
        clearTimeout(serverStartProgressDelay);
        serverStartProgressDelay = null;
    }
    if (serverStartProgressTimer) {
        clearInterval(serverStartProgressTimer);
        serverStartProgressTimer = null;
    }
    if (!serverStartProgress || serverStartProgress.hidden) {
        hideServerStartProgress();
        return;
    }
    if (serverStartProgressBar) {
        serverStartProgressBar.style.width = '100%';
    }
    if (serverStartProgressText) {
        serverStartProgressText.textContent = '100%';
    }
    serverStartProgressDelay = setTimeout(() => {
        serverStartProgressDelay = null;
        hideServerStartProgress();
    }, 280);
}

function startServerStartProgress() {
    hideServerStartProgress();
    if (!serverStartProgress || !serverStartProgressBar || !serverStartProgressText) {
        return;
    }
    serverStartProgressDelay = setTimeout(() => {
        serverStartProgressDelay = null;
        serverStartProgress.hidden = false;
        const startedAt = Date.now();
        const tick = () => {
            const elapsed = Date.now() - startedAt;
            const percent = Math.min(90, Math.round(90 * (1 - Math.exp(-elapsed / 1800))));
            serverStartProgressBar.style.width = `${percent}%`;
            serverStartProgressText.textContent = `${percent}%`;
        };
        tick();
        serverStartProgressTimer = setInterval(tick, 100);
    }, 350);
}

function setUiState(state) {
    statusDot.className = 'launcher-status-dot ' + state;

    if (state === 'stopped') {
        hideServerStartProgress();
        statusText.textContent = 'サーバー停止中';
        startServerBtn.disabled = false;
        startServerBtn.hidden = false;
        stopServerBtn.hidden = true;
        if (addressServerHint) {
            addressServerHint.textContent =
                'サーバーは停止中です。「サーバーを起動」後に下記 URL からアクセスできます。';
        }
        openParentBtn.disabled = false;
        openScoreBtn.disabled = false;
        openScoreFullscreenBtn.disabled = false;
        return;
    }

    if (state === 'starting') {
        startServerStartProgress();
        statusText.textContent = 'サーバー起動中…';
        startServerBtn.disabled = true;
        stopServerBtn.hidden = true;
        if (addressServerHint) {
            addressServerHint.textContent = 'サーバー起動中…';
        }
        openParentBtn.disabled = true;
        openScoreBtn.disabled = true;
        openScoreFullscreenBtn.disabled = true;
        return;
    }

    if (state === 'running') {
        finishServerStartProgress();
        statusText.textContent = 'サーバー稼働中';
        startServerBtn.hidden = true;
        stopServerBtn.hidden = false;
        stopServerBtn.disabled = false;
        if (addressServerHint) {
            addressServerHint.textContent =
                'サーバー稼働中。別端末からは LAN の URL をブラウザで開いてください。子機接続欄は IP または localhost。';
        }
        openParentBtn.disabled = false;
        openScoreBtn.disabled = false;
        openScoreFullscreenBtn.disabled = false;
    }
}

async function fillAddresses() {
    const info = await window.launcherAPI.getNetworkInfo();
    document.getElementById('parentLocalUrl').textContent = info.urls.parentLocal;
    document.getElementById('parentLanUrl').textContent = info.urls.parentLan;
    document.getElementById('clientLocalUrl').textContent = info.urls.clientLocal;
    document.getElementById('clientLanUrl').textContent = info.urls.clientLan;
    document.getElementById('scoresTableLocalUrl').textContent = info.urls.scoresTableLocal;
    document.getElementById('scoresTableLanUrl').textContent = info.urls.scoresTableLan;
    document.getElementById('viewerLocalUrl').textContent = info.urls.viewerLocal;
    document.getElementById('viewerLanUrl').textContent = info.urls.viewerLan;
    const lanOnly = document.getElementById('lanIpLine');
    if (lanOnly && info.lanIp) {
        lanOnly.textContent = info.lanIp;
    }
}

startServerBtn.addEventListener('click', async () => {
    setUiState('starting');
    const result = await window.launcherAPI.startServer();
    if (!result.ok) {
        setUiState('stopped');
        alert(result.error || 'サーバーの起動に失敗しました。');
        return;
    }
    await fillAddresses();
    setUiState('running');
});

stopServerBtn.addEventListener('click', async () => {
    stopServerBtn.disabled = true;
    await window.launcherAPI.stopServer();
    setUiState('stopped');
});

async function tryOpenWindow(openFn) {
    const result = await openFn();
    if (!result?.ok) {
        alert(result?.error || 'サーバーが起動していません。先に「サーバーを起動」を押してください。');
    }
}

openParentBtn.addEventListener('click', () => {
    tryOpenWindow(() => window.launcherAPI.openParent());
});

openScoreBtn.addEventListener('click', () => {
    tryOpenWindow(() => window.launcherAPI.openScoreDisplay());
});

openScoreFullscreenBtn.addEventListener('click', () => {
    tryOpenWindow(() => window.launcherAPI.openScoreDisplayFullscreen());
});

window.launcherAPI.onServerStatus((payload) => {
    if (payload.state === 'running') {
        fillAddresses().then(() => setUiState('running'));
    } else if (payload.state === 'stopped') {
        setUiState('stopped');
    } else if (payload.state === 'error') {
        setUiState('stopped');
        alert(payload.message || 'サーバーが異常終了しました。');
    }
});

const updateStatusEl = document.getElementById('updateStatus');
const installUpdateBtn = document.getElementById('installUpdateBtn');
const updateProgressWrap = document.getElementById('updateProgressWrap');
const updateProgressBar = document.getElementById('updateProgressBar');
const updateProgressText = document.getElementById('updateProgressText');
const checkUpdateBtn = document.getElementById('checkUpdateBtn');
const launcherVersionEl = document.getElementById('launcherVersion');

function setInstallVisible(visible) {
    if (installUpdateBtn) {
        installUpdateBtn.hidden = !visible;
    }
}

function resetProgressUi() {
    if (updateProgressWrap) {
        updateProgressWrap.hidden = true;
    }
    if (updateProgressBar) {
        updateProgressBar.style.width = '0%';
    }
    if (updateProgressText) {
        updateProgressText.textContent = '0%';
    }
}

async function initLauncherVersion() {
    if (!launcherVersionEl || !window.launcherAPI?.getAppVersion) {
        return;
    }
    try {
        const info = await window.launcherAPI.getAppVersion();
        launcherVersionEl.textContent = `${info.name || '集計システム 親機'} v${info.version}`;
    } catch {
        launcherVersionEl.textContent = 'バージョンを取得できませんでした';
    }
}

checkUpdateBtn?.addEventListener('click', async () => {
    if (!window.launcherAPI?.checkForUpdate) {
        updateStatusEl.textContent = 'この環境ではアプリ内更新は利用できません。';
        return;
    }

    checkUpdateBtn.disabled = true;
    setInstallVisible(false);
    resetProgressUi();
    updateStatusEl.textContent = '更新情報を確認しています…';

    try {
        const result = await window.launcherAPI.checkForUpdate();
        if (result.status === 'update-available') {
            updateStatusEl.textContent = `新しいバージョン v${result.latest} があります。`;
            setInstallVisible(true);
        } else if (result.status === 'update-not-available') {
            updateStatusEl.textContent = '現在のバージョンは最新です。';
        } else if (result.status === 'dev') {
            updateStatusEl.textContent = result.message || '開発モードではアプリ内更新は利用できません。';
        } else {
            updateStatusEl.textContent = result.message || '更新情報を取得できませんでした。';
        }
    } catch {
        updateStatusEl.textContent = '更新情報を取得できませんでした。ネットワーク接続を確認してください。';
    } finally {
        checkUpdateBtn.disabled = false;
    }
});

installUpdateBtn?.addEventListener('click', async () => {
    if (!window.launcherAPI?.installUpdate) {
        return;
    }

    installUpdateBtn.disabled = true;
    checkUpdateBtn.disabled = true;
    updateStatusEl.textContent = '更新をダウンロードしています…';
    updateProgressWrap.hidden = false;

    const removeProgressListener = window.launcherAPI.onUpdateProgress?.(({ percent }) => {
        updateProgressBar.style.width = `${percent}%`;
        updateProgressText.textContent = `${percent}%`;
    });

    try {
        const result = await window.launcherAPI.installUpdate();
        if (result?.ok) {
            updateStatusEl.textContent = 'インストールを開始しました。アプリを終了します…';
        } else {
            updateStatusEl.textContent = result?.error || '更新のインストールに失敗しました。';
            installUpdateBtn.disabled = false;
            checkUpdateBtn.disabled = false;
        }
    } catch {
        updateStatusEl.textContent = '更新のインストールに失敗しました。';
        installUpdateBtn.disabled = false;
        checkUpdateBtn.disabled = false;
    } finally {
        removeProgressListener?.();
    }
});

initLauncherVersion();
fillAddresses();
setUiState('stopped');
