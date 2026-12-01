/* 設定スナップショットの JSON エクスポート / インポート */
(function () {
    const exportBtn = document.getElementById('exportSettingsJsonBtn');
    const importInput = document.getElementById('importSettingsJsonInput');
    const importApplyScores = document.getElementById('importSettingsApplyScores');
    const statusEl = document.getElementById('settingsJsonStatus');

    function setStatus(message, kind) {
        if (!statusEl) {
            return;
        }
        statusEl.textContent = message;
        statusEl.className = 'settings-load-status' + (kind ? ` ${kind}` : '');
    }

    function downloadFilename() {
        const d = new Date();
        const stamp = d.toISOString().slice(0, 10);
        return `syukei-settings-${stamp}.json`;
    }

    exportBtn?.addEventListener('click', async () => {
        setStatus('書き出し中…', 'info');
        try {
            const res = await fetch('/api/settings/export', { cache: 'no-store' });
            if (!res.ok) {
                throw new Error('書き出しに失敗しました');
            }
            const data = await res.json();
            if (typeof window.collectDisplaySettings === 'function') {
                data.display = window.collectDisplaySettings();
            }
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = downloadFilename();
            a.click();
            URL.revokeObjectURL(url);
            setStatus('JSONをダウンロードしました', 'success');
        } catch (error) {
            setStatus(error.message || '書き出しに失敗しました', 'error');
        }
    });

    importInput?.addEventListener('change', async () => {
        const file = importInput.files?.[0];
        if (!file) {
            return;
        }
        setStatus('読み込み中…', 'info');
        try {
            const text = await file.text();
            const body = JSON.parse(text);
            const applyScores = importApplyScores?.checked === true;
            const { display, ...serverPayload } = body;
            if (applyScores) {
                serverPayload.applyScores = true;
            }
            const res = await fetch('/api/settings/import', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(serverPayload)
            });
            const data = await res.json();
            if (!res.ok || !data.ok) {
                throw new Error(data.error || '読み込みに失敗しました');
            }
            if (display && typeof window.applyDisplaySettings === 'function') {
                window.applyDisplaySettings(display);
            }
            const parts = ['名前などの設定'];
            if (display) {
                parts.push('点数画面のレイアウト');
            }
            if (applyScores && body.scores) {
                parts.push('確定済みの点数');
            }
            setStatus(`反映しました（${parts.join('・')}）`, 'success');
        } catch (error) {
            setStatus(error.message || 'JSONの読み込みに失敗しました', 'error');
        }
        importInput.value = '';
    });
})();