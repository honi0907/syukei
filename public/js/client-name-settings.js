/* 子機表示名（ID1〜ID10）のファイル読込 */
(function () {
    const socket = io();
    const SET_COUNT = 6;

    const pathInput = document.getElementById('clientNameFilePath');
    const browseBtn = document.getElementById('browseClientNameFileBtn');
    const reloadBtn = document.getElementById('reloadClientNameFileBtn');
    const fileInput = document.getElementById('clientNameFileInput');
    const previewList = document.getElementById('clientNamePreviewList');
    const statusEl = document.getElementById('clientNameLoadStatus');
    const previewLabel = document.getElementById('clientNamePreviewLabel');
    let currentSet = 1;
    let clientNamesBySet = null;

    function getSetStartLines() {
        const lines = [];
        for (let i = 1; i <= SET_COUNT; i += 1) {
            const input = document.getElementById(`clientSetStartLine${i}`);
            const n = Number.parseInt(input?.value || '1', 10);
            lines.push(Number.isFinite(n) && n >= 1 ? n : 1);
        }
        return lines;
    }

    function setSetStartLineInputs(setStartLines) {
        if (!Array.isArray(setStartLines)) {
            return;
        }
        for (let i = 0; i < SET_COUNT; i += 1) {
            const input = document.getElementById(`clientSetStartLine${i + 1}`);
            if (input && setStartLines[i]) {
                input.value = String(setStartLines[i]);
            }
        }
    }

    function setStatus(message, kind) {
        if (!statusEl) {
            return;
        }
        statusEl.textContent = message;
        statusEl.className = 'settings-load-status' + (kind ? ` ${kind}` : '');
    }

    function formatLineHint(lineCount, setIndex) {
        const start = getSetStartLines()[setIndex - 1] || 1;
        const end = start + 9;
        if (lineCount > 0) {
            return `ファイルは ${lineCount} 行。セット${setIndex}は ${start} 行目〜（ID1〜ID10 → おおむね ${start}〜${end} 行目）`;
        }
        return `セット${setIndex}の開始行: ${start}（ID1〜ID10 は ${start}〜${end} 行目付近）`;
    }

    function renderPreview(names, startLine, setIndex) {
        if (!previewList || !Array.isArray(names)) {
            return;
        }
        const setNum = setIndex ?? currentSet;
        if (previewLabel) {
            previewLabel.textContent = `プレビュー（セット${setNum}・${startLine}行目＝ID1。最大10台）`;
        }
        previewList.innerHTML = names
            .map((name, index) => {
                const id = `ID${index + 1}`;
                const fileLine = startLine + index;
                const label = name || id;
                return `<li><span class="client-name-preview-id">行${fileLine}・${id}</span> ${label}</li>`;
            })
            .join('');
    }

    function previewForCurrentSet() {
        const lines = getSetStartLines();
        const names =
            (clientNamesBySet && clientNamesBySet[currentSet - 1]) ||
            (Array.isArray(clientNamesBySet?.[0]) ? clientNamesBySet[0] : null);
        if (names) {
            renderPreview(names, lines[currentSet - 1] || 1, currentSet);
        }
    }

    async function refreshFromServer() {
        try {
            const res = await fetch('/api/client-names', { cache: 'no-store' });
            if (!res.ok) {
                throw new Error('取得に失敗しました');
            }
            const data = await res.json();
            if (pathInput) {
                pathInput.value = data.path || '';
            }
            if (Array.isArray(data.setStartLines)) {
                setSetStartLineInputs(data.setStartLines);
            } else if (data.startLine) {
                setSetStartLineInputs(Array.from({ length: SET_COUNT }, () => data.startLine));
            }
            if (Array.isArray(data.clientNamesBySet)) {
                clientNamesBySet = data.clientNamesBySet;
            } else if (Array.isArray(data.names)) {
                clientNamesBySet = [data.names];
            }
            if (typeof data.currentSet === 'number') {
                currentSet = data.currentSet;
            }
            previewForCurrentSet();
            if (typeof data.sourceLineCount === 'number' && data.sourceLineCount > 0) {
                setStatus(formatLineHint(data.sourceLineCount, currentSet), 'success');
            }
        } catch (error) {
            setStatus(error.message || 'サーバーから読み込めませんでした', 'error');
        }
    }

    async function applyLoad(body) {
        setStatus('読み込み中...', 'info');
        try {
            const res = await fetch('/api/client-names/load', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...body,
                    setStartLines: body.setStartLines ?? getSetStartLines()
                })
            });
            const data = await res.json();
            if (!res.ok || !data.ok) {
                throw new Error(data.error || '読み込みに失敗しました');
            }
            if (pathInput && data.path) {
                pathInput.value = data.path;
            }
            if (Array.isArray(data.setStartLines)) {
                setSetStartLineInputs(data.setStartLines);
            }
            if (Array.isArray(data.clientNamesBySet)) {
                clientNamesBySet = data.clientNamesBySet;
            } else if (Array.isArray(data.names)) {
                clientNamesBySet = [data.names];
            }
            if (typeof data.currentSet === 'number') {
                currentSet = data.currentSet;
            }
            previewForCurrentSet();
            const lines = typeof data.sourceLineCount === 'number' ? data.sourceLineCount : 0;
            setStatus(
                lines > 0
                    ? `読み込み完了（${formatLineHint(lines, currentSet)}）`
                    : '読み込み完了',
                'success'
            );
        } catch (error) {
            setStatus(error.message || '読み込みに失敗しました', 'error');
        }
    }

    browseBtn?.addEventListener('click', async () => {
        if (window.syukeiSettings?.pickTextFile) {
            const picked = await window.syukeiSettings.pickTextFile();
            if (picked?.path) {
                if (pathInput) {
                    pathInput.value = picked.path;
                }
                await applyLoad({ path: picked.path });
            }
            return;
        }
        fileInput?.click();
    });

    reloadBtn?.addEventListener('click', async () => {
        const path = pathInput?.value?.trim();
        if (path) {
            await applyLoad({ path });
        } else {
            await applyLoad({});
        }
    });

    for (let i = 1; i <= SET_COUNT; i += 1) {
        document.getElementById(`clientSetStartLine${i}`)?.addEventListener('change', () => {
            const path = pathInput?.value?.trim();
            if (path) {
                applyLoad({ path, setStartLines: getSetStartLines() });
            } else {
                applyLoad({ setStartLines: getSetStartLines() });
            }
        });
    }

    fileInput?.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        if (!file) {
            return;
        }
        try {
            const content = await file.text();
            if (pathInput) {
                pathInput.value = file.name;
            }
            await applyLoad({ content, setStartLines: getSetStartLines() });
        } catch (error) {
            setStatus(error.message || 'ファイルを読めませんでした', 'error');
        }
        fileInput.value = '';
    });

    socket.on('client-display-names', (data) => {
        if (data.path && pathInput) {
            pathInput.value = data.path;
        }
        if (Array.isArray(data.clientSetStartLines)) {
            setSetStartLineInputs(data.clientSetStartLines);
        } else if (Array.isArray(data.setStartLines)) {
            setSetStartLineInputs(data.setStartLines);
        } else if (data.startLine) {
            setSetStartLineInputs(Array.from({ length: SET_COUNT }, () => data.startLine));
        }
        if (Array.isArray(data.clientNamesBySet)) {
            clientNamesBySet = data.clientNamesBySet;
        } else if (Array.isArray(data.names)) {
            clientNamesBySet = [data.names];
        }
        if (typeof data.currentSet === 'number') {
            currentSet = data.currentSet;
        }
        previewForCurrentSet();
    });

    socket.on('team-names', (data) => {
        if (typeof data.currentSet === 'number') {
            currentSet = data.currentSet;
            previewForCurrentSet();
        }
    });

    refreshFromServer();
    socket.emit('request-client-display-names');
})();