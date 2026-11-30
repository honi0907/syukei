/* 得点発表・ランキング表示の調整（設定ウィンドウ用） */
(function () {
    const socket = io();
    let localFontsLoaded = false;

    function buildDefaultFontList() {
        const fontSelect = document.getElementById('fontSelect');
        if (!fontSelect) return;
        fontSelect.innerHTML = `
            <optgroup label="システムフォント">
                <option value="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif">システム標準</option>
                <option value="'Arial', sans-serif">Arial</option>
                <option value="'Times New Roman', serif">Times New Roman</option>
                <option value="'Courier New', monospace">Courier New</option>
                <option value="'Georgia', serif">Georgia</option>
                <option value="'Verdana', sans-serif">Verdana</option>
                <option value="'Trebuchet MS', sans-serif">Trebuchet MS</option>
                <option value="'Impact', sans-serif">Impact</option>
                <option value="'Comic Sans MS', cursive">Comic Sans MS</option>
            </optgroup>
            <optgroup label="日本語フォント">
                <option value="'Hiragino Sans', 'Hiragino Kaku Gothic ProN', sans-serif">ヒラギノ角ゴ</option>
                <option value="'Yu Gothic', YuGothic, sans-serif">游ゴシック</option>
                <option value="'Meiryo', sans-serif">メイリオ</option>
                <option value="'MS PGothic', sans-serif">MS Pゴシック</option>
                <option value="'MS Gothic', monospace">MSゴシック</option>
                <option value="'Yu Mincho', 'YuMincho', serif">游明朝</option>
                <option value="'MS PMincho', serif">MS P明朝</option>
                <option value="'HGS創英角ｺﾞｼｯｸUB', sans-serif">創英角ゴシック</option>
            </optgroup>
            <optgroup label="デジタル・未来系">
                <option value="'Orbitron', sans-serif">Orbitron (デフォルト)</option>
                <option value="'Rajdhani', sans-serif">Rajdhani</option>
                <option value="'Michroma', sans-serif">Michroma</option>
                <option value="'Audiowide', cursive">Audiowide</option>
                <option value="'Electrolize', sans-serif">Electrolize</option>
                <option value="'Quantico', sans-serif">Quantico</option>
                <option value="'Chakra Petch', sans-serif">Chakra Petch</option>
                <option value="'Turret Road', cursive">Turret Road</option>
                <option value="'Sarpanch', sans-serif">Sarpanch</option>
                <option value="'Iceland', cursive">Iceland</option>
            </optgroup>
        `;
    }

    async function loadLocalFonts() {
        const btn = document.getElementById('loadLocalFontsBtn');
        if (!btn) return;

        if (!('queryLocalFonts' in window)) {
            btn.textContent = '❌ 非対応ブラウザ';
            btn.disabled = true;
            alert('このブラウザはLocal Font Access APIに対応していません。\nChrome/Edge 103以降をお使いください。');
            return;
        }

        try {
            btn.textContent = '読み込み中...';
            btn.disabled = true;

            const availableFonts = await window.queryLocalFonts();

            if (availableFonts.length === 0) {
                alert('フォントが見つかりませんでした。');
                btn.textContent = '💻 PCのフォントを読み込む';
                btn.disabled = false;
                return;
            }

            const fontFamilies = [...new Set(availableFonts.map((font) => font.family))].sort();
            const fontSelect = document.getElementById('fontSelect');
            const localGroup = document.createElement('optgroup');
            localGroup.label = '💻 ローカルフォント (' + fontFamilies.length + '種類)';

            fontFamilies.forEach((family) => {
                const option = document.createElement('option');
                option.value = `'${family}', sans-serif`;
                option.textContent = family;
                localGroup.appendChild(option);
            });

            fontSelect.insertBefore(localGroup, fontSelect.firstChild);

            btn.textContent = '✅ ' + fontFamilies.length + '個のフォントを読み込みました';
            localFontsLoaded = true;
        } catch (error) {
            console.error('フォント読み込みエラー:', error);
            if (error.name === 'NotAllowedError') {
                alert('フォントへのアクセスが拒否されました。');
            } else {
                alert('フォント読み込み中にエラーが発生しました: ' + error.message);
            }
            btn.textContent = '💻 PCのフォントを読み込む';
            btn.disabled = false;
        }
    }

    function changeFont() {
        const fontSelect = document.getElementById('fontSelect');
        const selectedFont = fontSelect.value;
        const preview = document.getElementById('fontPreview');
        if (preview) preview.style.fontFamily = selectedFont;
        localStorage.setItem('ranking_fontFamily', selectedFont);
        socket.emit('change-font', selectedFont);
    }

    function updateDigitSize(value) {
        document.getElementById('digitSizeValue').textContent = value;
        localStorage.setItem('ranking_digitSize', value);
        socket.emit('update-digit-size', { size: value });
    }

    function updateDigitGap(value) {
        document.getElementById('digitGapValue').textContent = value;
        localStorage.setItem('ranking_digitGap', value);
        socket.emit('update-digit-gap', { gap: value });
    }

    function updateRollFadeTop(value) {
        document.getElementById('rollFadeTopValue').textContent = value;
        localStorage.setItem('ranking_rollFadeTop', value);
        socket.emit('update-roll-fade-top', { percent: value });
    }

    function updateCompanyNameSize(value) {
        document.getElementById('companyNameSizeValue').textContent = value;
        localStorage.setItem('ranking_companyNameSize', value);
        socket.emit('update-company-name-size', { size: value });
    }

    function updateCompanyNamePosition(value) {
        document.getElementById('companyNamePositionValue').textContent = value;
        localStorage.setItem('ranking_companyNamePosition', value);
        socket.emit('update-company-name-position', { position: value });
    }

    function updateBottomBandPosition(value) {
        document.getElementById('bottomBandOffsetValue').textContent = value;
        localStorage.setItem('ranking_bottomBandOffset', value);
        socket.emit('update-bottom-band-position', { offset: value });
    }

    function updateScorePosition() {
        const top = document.getElementById('scoreTop').value;
        const left = document.getElementById('scoreLeft').value;
        document.getElementById('scoreTopValue').textContent = top;
        document.getElementById('scoreLeftValue').textContent = left;
        localStorage.setItem('ranking_scoreTop', top);
        localStorage.setItem('ranking_scoreLeft', left);
        socket.emit('update-score-position', { top, left });
    }

    function updateStopTiming() {
        const digit1 = parseFloat(document.getElementById('digit1StopTime').value) || 0;
        const digit2 = parseFloat(document.getElementById('digit2StopTime').value) || 2;
        const bandReveal = parseFloat(document.getElementById('bandRevealDelay').value);
        const bandRevealSec = Number.isFinite(bandReveal) ? bandReveal : 1.3;
        localStorage.setItem('ranking_digit1StopTime', digit1);
        localStorage.setItem('ranking_digit2StopTime', digit2);
        localStorage.setItem('ranking_bandRevealDelay', bandRevealSec);
        socket.emit('update-stop-timing', {
            digit1: digit1 * 1000,
            digit2: digit2 * 1000,
            bandReveal: bandRevealSec * 1000
        });
    }

    function updatePerfectEffect() {
        const effect = document.getElementById('perfectEffect').value;
        localStorage.setItem('ranking_perfectEffect', effect);
        socket.emit('update-perfect-effect', { effect });
    }

    function updateDigitGradientColors() {
        const color1 = document.getElementById('digitGradientColor1').value;
        const color2 = document.getElementById('digitGradientColor2').value;
        const color3 = document.getElementById('digitGradientColor3').value;
        localStorage.setItem('ranking_digitGradientColor1', color1);
        localStorage.setItem('ranking_digitGradientColor2', color2);
        localStorage.setItem('ranking_digitGradientColor3', color3);
        socket.emit('update-digit-gradient-colors', { color1, color2, color3 });
    }

    function updateDigitShadowBlur(value) {
        document.getElementById('digitShadowBlurValue').textContent = value;
        localStorage.setItem('ranking_digitShadowBlur', value);
        socket.emit('update-digit-shadow-blur', { blur: parseInt(value, 10) });
    }

    function updateDigitShadowOpacity(value) {
        document.getElementById('digitShadowOpacityValue').textContent = value;
        localStorage.setItem('ranking_digitShadowOpacity', value);
        socket.emit('update-digit-shadow-opacity', { opacity: parseInt(value, 10) });
    }

    function updateCompanyGradientColors() {
        const color1 = document.getElementById('companyGradientColor1').value;
        const color2 = document.getElementById('companyGradientColor2').value;
        const color3 = document.getElementById('companyGradientColor3').value;
        localStorage.setItem('ranking_companyGradientColor1', color1);
        localStorage.setItem('ranking_companyGradientColor2', color2);
        localStorage.setItem('ranking_companyGradientColor3', color3);
        socket.emit('update-company-gradient-colors', { color1, color2, color3 });
    }

    function updateCompanyShadowBlur(value) {
        document.getElementById('companyShadowBlurValue').textContent = value;
        localStorage.setItem('ranking_companyShadowBlur', value);
        socket.emit('update-company-shadow-blur', { blur: parseInt(value, 10) });
    }

    function updateCompanyShadowOpacity(value) {
        document.getElementById('companyShadowOpacityValue').textContent = value;
        localStorage.setItem('ranking_companyShadowOpacity', value);
        socket.emit('update-company-shadow-opacity', { opacity: parseInt(value, 10) });
    }

    /** @type {Record<string, string>} JSON display キー → localStorage キー */
    const DISPLAY_LOCAL_KEYS = {
        digitSize: 'ranking_digitSize',
        digitGap: 'ranking_digitGap',
        rollFadeTop: 'ranking_rollFadeTop',
        scoreTop: 'ranking_scoreTop',
        scoreLeft: 'ranking_scoreLeft',
        companyNameSize: 'ranking_companyNameSize',
        companyNamePosition: 'ranking_companyNamePosition',
        bottomBandOffset: 'ranking_bottomBandOffset',
        digit1StopTime: 'ranking_digit1StopTime',
        digit2StopTime: 'ranking_digit2StopTime',
        bandRevealDelay: 'ranking_bandRevealDelay',
        perfectEffect: 'ranking_perfectEffect',
        digitGradientColor1: 'ranking_digitGradientColor1',
        digitGradientColor2: 'ranking_digitGradientColor2',
        digitGradientColor3: 'ranking_digitGradientColor3',
        digitShadowBlur: 'ranking_digitShadowBlur',
        digitShadowOpacity: 'ranking_digitShadowOpacity',
        companyGradientColor1: 'ranking_companyGradientColor1',
        companyGradientColor2: 'ranking_companyGradientColor2',
        companyGradientColor3: 'ranking_companyGradientColor3',
        companyShadowBlur: 'ranking_companyShadowBlur',
        companyShadowOpacity: 'ranking_companyShadowOpacity',
        fontFamily: 'ranking_fontFamily'
    };

    function collectDisplaySettings() {
        /** @type {Record<string, string>} */
        const out = {};
        for (const [key, lsKey] of Object.entries(DISPLAY_LOCAL_KEYS)) {
            const value = localStorage.getItem(lsKey);
            if (value !== null) {
                out[key] = value;
            }
        }
        return out;
    }

    function applyDisplaySettings(display) {
        if (!display || typeof display !== 'object') {
            return;
        }
        for (const [key, lsKey] of Object.entries(DISPLAY_LOCAL_KEYS)) {
            if (display[key] !== undefined && display[key] !== null) {
                localStorage.setItem(lsKey, String(display[key]));
            }
        }
        restoreRankingSettings();
        pushStoredSettingsToServer();
    }

    window.collectDisplaySettings = collectDisplaySettings;
    window.applyDisplaySettings = applyDisplaySettings;

    function restoreRankingSettings() {
        const digitSize = localStorage.getItem('ranking_digitSize') || '18';
        document.getElementById('digitSize').value = digitSize;
        document.getElementById('digitSizeValue').textContent = digitSize;

        const digitGap = localStorage.getItem('ranking_digitGap') || '15';
        document.getElementById('digitGap').value = digitGap;
        document.getElementById('digitGapValue').textContent = digitGap;

        const rollFadeTop = localStorage.getItem('ranking_rollFadeTop') || '12';
        document.getElementById('rollFadeTop').value = rollFadeTop;
        document.getElementById('rollFadeTopValue').textContent = rollFadeTop;

        const companyNameSize = localStorage.getItem('ranking_companyNameSize') || '5';
        document.getElementById('companyNameSize').value = companyNameSize;
        document.getElementById('companyNameSizeValue').textContent = companyNameSize;

        const companyNamePosition = localStorage.getItem('ranking_companyNamePosition') || '20';
        document.getElementById('companyNamePosition').value = companyNamePosition;
        document.getElementById('companyNamePositionValue').textContent = companyNamePosition;

        const bottomBandOffset = localStorage.getItem('ranking_bottomBandOffset') ?? '-10';
        document.getElementById('bottomBandOffset').value = bottomBandOffset;
        document.getElementById('bottomBandOffsetValue').textContent = bottomBandOffset;

        const scoreTop = localStorage.getItem('ranking_scoreTop') || '50';
        const scoreLeft = localStorage.getItem('ranking_scoreLeft') || '50';
        document.getElementById('scoreTop').value = scoreTop;
        document.getElementById('scoreLeft').value = scoreLeft;
        document.getElementById('scoreTopValue').textContent = scoreTop;
        document.getElementById('scoreLeftValue').textContent = scoreLeft;

        const digit1StopTime = localStorage.getItem('ranking_digit1StopTime') || '11';
        const digit2StopTime = localStorage.getItem('ranking_digit2StopTime') || '13';
        const bandRevealDelay = localStorage.getItem('ranking_bandRevealDelay') || '1.3';
        document.getElementById('digit1StopTime').value = digit1StopTime;
        document.getElementById('digit2StopTime').value = digit2StopTime;
        document.getElementById('bandRevealDelay').value = bandRevealDelay;

        const perfectEffect = localStorage.getItem('ranking_perfectEffect') || 'none';
        document.getElementById('perfectEffect').value = perfectEffect;

        document.getElementById('digitGradientColor1').value =
            localStorage.getItem('ranking_digitGradientColor1') || '#A8D5F7';
        document.getElementById('digitGradientColor2').value =
            localStorage.getItem('ranking_digitGradientColor2') || '#4A90D9';
        document.getElementById('digitGradientColor3').value =
            localStorage.getItem('ranking_digitGradientColor3') || '#0A2A47';

        const digitShadowBlur = localStorage.getItem('ranking_digitShadowBlur') || '15';
        const digitShadowOpacity = localStorage.getItem('ranking_digitShadowOpacity') || '30';
        document.getElementById('digitShadowBlur').value = digitShadowBlur;
        document.getElementById('digitShadowOpacity').value = digitShadowOpacity;
        document.getElementById('digitShadowBlurValue').textContent = digitShadowBlur;
        document.getElementById('digitShadowOpacityValue').textContent = digitShadowOpacity;

        document.getElementById('companyGradientColor1').value =
            localStorage.getItem('ranking_companyGradientColor1') || '#A8D5F7';
        document.getElementById('companyGradientColor2').value =
            localStorage.getItem('ranking_companyGradientColor2') || '#4A90D9';
        document.getElementById('companyGradientColor3').value =
            localStorage.getItem('ranking_companyGradientColor3') || '#0A2A47';

        const companyShadowBlur = localStorage.getItem('ranking_companyShadowBlur') || '15';
        const companyShadowOpacity = localStorage.getItem('ranking_companyShadowOpacity') || '30';
        document.getElementById('companyShadowBlur').value = companyShadowBlur;
        document.getElementById('companyShadowOpacity').value = companyShadowOpacity;
        document.getElementById('companyShadowBlurValue').textContent = companyShadowBlur;
        document.getElementById('companyShadowOpacityValue').textContent = companyShadowOpacity;

        const savedFont = localStorage.getItem('ranking_fontFamily');
        if (savedFont) {
            const fontSelect = document.getElementById('fontSelect');
            const option = [...fontSelect.options].find((o) => o.value === savedFont);
            if (option) fontSelect.value = savedFont;
            const preview = document.getElementById('fontPreview');
            if (preview) preview.style.fontFamily = savedFont;
        }
    }

    function pushStoredSettingsToServer() {
        const digitSize = localStorage.getItem('ranking_digitSize');
        if (digitSize) socket.emit('update-digit-size', { size: digitSize });

        const digitGap = localStorage.getItem('ranking_digitGap');
        if (digitGap) socket.emit('update-digit-gap', { gap: digitGap });

        const rollFadeTop = localStorage.getItem('ranking_rollFadeTop');
        if (rollFadeTop) socket.emit('update-roll-fade-top', { percent: rollFadeTop });

        const companyNameSize = localStorage.getItem('ranking_companyNameSize');
        if (companyNameSize) {
            socket.emit('update-company-name-size', { size: companyNameSize });
        }

        const companyNamePosition = localStorage.getItem('ranking_companyNamePosition');
        if (companyNamePosition) {
            socket.emit('update-company-name-position', { position: companyNamePosition });
        }

        const bottomBandOffset = localStorage.getItem('ranking_bottomBandOffset');
        if (bottomBandOffset !== null) {
            socket.emit('update-bottom-band-position', { offset: bottomBandOffset });
        }

        const scoreTop = localStorage.getItem('ranking_scoreTop');
        const scoreLeft = localStorage.getItem('ranking_scoreLeft');
        if (scoreTop && scoreLeft) socket.emit('update-score-position', { top: scoreTop, left: scoreLeft });

        const digit1StopTime = localStorage.getItem('ranking_digit1StopTime');
        const digit2StopTime = localStorage.getItem('ranking_digit2StopTime');
        if (digit1StopTime && digit2StopTime) {
            const bandRevealDelay = localStorage.getItem('ranking_bandRevealDelay') || '1.3';
            socket.emit('update-stop-timing', {
                digit1: parseFloat(digit1StopTime) * 1000,
                digit2: parseFloat(digit2StopTime) * 1000,
                bandReveal: parseFloat(bandRevealDelay) * 1000
            });
        }

        const perfectEffect = localStorage.getItem('ranking_perfectEffect');
        if (perfectEffect) socket.emit('update-perfect-effect', { effect: perfectEffect });

        const digitGradientColor1 = localStorage.getItem('ranking_digitGradientColor1');
        const digitGradientColor2 = localStorage.getItem('ranking_digitGradientColor2');
        const digitGradientColor3 = localStorage.getItem('ranking_digitGradientColor3');
        if (digitGradientColor1 && digitGradientColor2 && digitGradientColor3) {
            socket.emit('update-digit-gradient-colors', {
                color1: digitGradientColor1,
                color2: digitGradientColor2,
                color3: digitGradientColor3
            });
        }

        const digitShadowBlur = localStorage.getItem('ranking_digitShadowBlur');
        if (digitShadowBlur) socket.emit('update-digit-shadow-blur', { blur: parseInt(digitShadowBlur, 10) });

        const digitShadowOpacity = localStorage.getItem('ranking_digitShadowOpacity');
        if (digitShadowOpacity) {
            socket.emit('update-digit-shadow-opacity', { opacity: parseInt(digitShadowOpacity, 10) });
        }

        const companyGradientColor1 = localStorage.getItem('ranking_companyGradientColor1');
        const companyGradientColor2 = localStorage.getItem('ranking_companyGradientColor2');
        const companyGradientColor3 = localStorage.getItem('ranking_companyGradientColor3');
        if (companyGradientColor1 && companyGradientColor2 && companyGradientColor3) {
            socket.emit('update-company-gradient-colors', {
                color1: companyGradientColor1,
                color2: companyGradientColor2,
                color3: companyGradientColor3
            });
        }

        const companyShadowBlur = localStorage.getItem('ranking_companyShadowBlur');
        if (companyShadowBlur) {
            socket.emit('update-company-shadow-blur', { blur: parseInt(companyShadowBlur, 10) });
        }

        const companyShadowOpacity = localStorage.getItem('ranking_companyShadowOpacity');
        if (companyShadowOpacity) {
            socket.emit('update-company-shadow-opacity', { opacity: parseInt(companyShadowOpacity, 10) });
        }

        const savedFont = localStorage.getItem('ranking_fontFamily');
        if (savedFont) socket.emit('change-font', savedFont);
    }

    function showLayoutSection(sectionId) {
        const treeItems = document.querySelectorAll('.settings-layout-tree-item');
        const sections = document.querySelectorAll('.settings-layout-section');
        treeItems.forEach((item) => {
            const active = item.dataset.layoutSection === sectionId;
            item.classList.toggle('active', active);
        });
        sections.forEach((section) => {
            const active = section.id === `layout-section-${sectionId}`;
            section.classList.toggle('active', active);
            section.hidden = !active;
        });
        localStorage.setItem('ranking_layoutSection', sectionId);
    }

    function initLayoutTree() {
        const tree = document.querySelector('.settings-layout-tree');
        if (!tree) {
            return;
        }
        const saved = localStorage.getItem('ranking_layoutSection') || 'score';
        showLayoutSection(saved);
        tree.addEventListener('click', (event) => {
            const item = event.target.closest('.settings-layout-tree-item');
            if (!item) {
                return;
            }
            showLayoutSection(item.dataset.layoutSection);
        });
    }

    function initSettingsNav() {
        const navItems = document.querySelectorAll('.settings-nav-item');
        const panels = document.querySelectorAll('.settings-panel');

        navItems.forEach((item) => {
            item.addEventListener('click', () => {
                const target = item.dataset.panel;
                navItems.forEach((n) => n.classList.remove('active'));
                panels.forEach((p) => p.classList.remove('active'));
                item.classList.add('active');
                const panel = document.getElementById('panel-' + target);
                if (panel) panel.classList.add('active');
            });
        });
    }

    function bindControls() {
        window.updateDigitSize = updateDigitSize;
        window.updateDigitGap = updateDigitGap;
        window.updateRollFadeTop = updateRollFadeTop;
        window.updateCompanyNameSize = updateCompanyNameSize;
        window.updateCompanyNamePosition = updateCompanyNamePosition;
        window.updateBottomBandPosition = updateBottomBandPosition;
        window.updateScorePosition = updateScorePosition;
        window.updateStopTiming = updateStopTiming;
        window.updatePerfectEffect = updatePerfectEffect;
        window.updateDigitGradientColors = updateDigitGradientColors;
        window.updateDigitShadowBlur = updateDigitShadowBlur;
        window.updateDigitShadowOpacity = updateDigitShadowOpacity;
        window.updateCompanyGradientColors = updateCompanyGradientColors;
        window.updateCompanyShadowBlur = updateCompanyShadowBlur;
        window.updateCompanyShadowOpacity = updateCompanyShadowOpacity;
        window.changeFont = changeFont;

        const loadBtn = document.getElementById('loadLocalFontsBtn');
        if (loadBtn) loadBtn.addEventListener('click', loadLocalFonts);
    }

    function init() {
        buildDefaultFontList();
        bindControls();
        restoreRankingSettings();
        initSettingsNav();
        initLayoutTree();

        socket.on('connect', () => {
            setTimeout(pushStoredSettingsToServer, 300);
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
