/* 全セット Excel からの点数読込 */
(function () {
    const input = document.getElementById('importScoresXlsxInput');
    const statusEl = document.getElementById('importScoresXlsxStatus');

    function setStatus(message, kind) {
        if (!statusEl) {
            return;
        }
        statusEl.textContent = message;
        statusEl.className = 'settings-load-status' + (kind ? ` ${kind}` : '');
    }

    input?.addEventListener('change', async () => {
        const file = input.files?.[0];
        if (!file) {
            return;
        }
        setStatus('読み込み中…', 'info');
        try {
            const buffer = await file.arrayBuffer();
            const res = await fetch('/api/scores-matrix/import-xlsx', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                },
                body: buffer
            });
            const data = await res.json();
            if (!res.ok || !data.ok) {
                throw new Error(data.error || '読み込みに失敗しました');
            }
            const details = [
                `${data.applied} 件を反映`,
                data.skippedSets ? `セット不一致 ${data.skippedSets}` : '',
                data.skippedColumns ? `列不一致 ${data.skippedColumns}` : '',
                data.skippedTeams ? `チーム不一致 ${data.skippedTeams}` : ''
            ].filter(Boolean);
            setStatus(`点数を反映しました（${details.join('・')}）`, 'success');
        } catch (error) {
            setStatus(error.message || 'Excelの読み込みに失敗しました', 'error');
        }
        input.value = '';
    });
})();