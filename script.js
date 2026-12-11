// === RÉGLAGE GLOBAL : Indiquez ici le nombre total de pages de votre site ===
const NOMBRE_TOTAL_PAGES = 7;

document.addEventListener('DOMContentLoaded', () => {
    if (window.VOCAL_APP_LOADED) return;
    window.VOCAL_APP_LOADED = true;
    
     // Injection automatique du style de la barre de progression dans la modale
    const progressStyle = document.createElement('style');
    progressStyle.textContent = `
        .modal-progress-wrap { width: 100%; height: 4px; background: rgba(255, 255, 255, 0.15); overflow: hidden; }
        .modal-progress-bar { width: 0%; height: 100%; background: #38bdf8; transition: width 0.15s ease-out; }
    `;
    document.head.appendChild(progressStyle);

    const pageNum = parseInt(document.body.dataset.pageNum || '1', 10);
    const savedTotal = parseInt(localStorage.getItem('global_total_pages') || '1', 10);
    const totalPages = Math.max(NOMBRE_TOTAL_PAGES, parseInt(document.body.dataset.totalPages || '1', 10), savedTotal);
    const isPublished = document.body.dataset.mode === 'published';
    const pageKey = 'page' + pageNum;
    const embeddedData = window.EXPORTED_DATA || null;
    
    // Gestion du complément de titre (thème de la page)
    const themeInput = document.getElementById('pageThemeInput');
    let allThemes = JSON.parse(localStorage.getItem('all_page_themes') || '{}');
    if (window.EXPORTED_ALL_THEMES) {
        allThemes = { ...allThemes, ...window.EXPORTED_ALL_THEMES };
    }

    if (themeInput) {
        const savedTheme = isPublished
            ? (window.EXPORTED_THEME || "")
            : (localStorage.getItem(`${pageKey}_theme`) ?? (window.EXPORTED_THEME || ""));
        themeInput.value = savedTheme;
        allThemes[pageNum] = savedTheme;

        if (isPublished) {
            themeInput.readOnly = true;
            themeInput.disabled = true;
        } else {
            themeInput.addEventListener('input', () => {
                localStorage.setItem(`${pageKey}_theme`, themeInput.value);
                allThemes[pageNum] = themeInput.value;
                localStorage.setItem('all_page_themes', JSON.stringify(allThemes));
                updatePageSelector();
            });
        }
    }

    document.getElementById('mainTitle').textContent = `Plateforme de Présentation Vocale — Page ${pageNum}`;
    document.getElementById('pageIndicator').textContent = `Page ${pageNum} sur ${totalPages}`;

    // Menu déroulant de navigation
    function updatePageSelector() {
        const selector = document.getElementById('pageSelector');
        selector.innerHTML = '';
        for (let p = 1; p <= totalPages; p++) {
            const opt = document.createElement('option');
            opt.value = p === 1 ? 'index.html' : `page${p}.html`;
            
            // Récupère le thème depuis la mémoire de la page p ou depuis les données exportées
            const pageTheme = (
                localStorage.getItem(`page${p}_theme`) || 
                allThemes[p] || 
                (p === pageNum && themeInput ? themeInput.value : '')
            ).trim();
            
            opt.textContent = pageTheme ? `📄 Page ${p} — ${pageTheme}` : `📄 Aller à la Page ${p}`;
            opt.title = pageTheme ? `Thème de la page ${p} : ${pageTheme}` : `Accéder à la page ${p}`;
            
            if (p === pageNum) opt.selected = true;
            selector.appendChild(opt);
        }
    }

    updatePageSelector();
    document.getElementById('pageSelector').addEventListener('change', (e) => { window.location.href = e.target.value; });

    // Nettoyage absolu de toute carte existante sur la page
    document.querySelectorAll('.card').forEach(el => el.remove());
    const grid = document.getElementById('cardsGrid');
    grid.innerHTML = '';

    for (let i = 0; i < 9; i++) {
        const sSub = isPublished
            ? (embeddedData && embeddedData[i] ? embeddedData[i].sub : `${i + 1}. Rubrique ${i + 1}`)
            : (localStorage.getItem(`${pageKey}_sub_${i}`) ?? (embeddedData && embeddedData[i] ? embeddedData[i].sub : `${i + 1}. Rubrique ${i + 1}`));

        const sTxt = isPublished
            ? (embeddedData && embeddedData[i] ? embeddedData[i].txt : "")
            : (localStorage.getItem(`${pageKey}_txt_${i}`) ?? (embeddedData && embeddedData[i] ? embeddedData[i].txt : "Saisissez votre texte ici..."));

        const sImg = isPublished
            ? (embeddedData && embeddedData[i] ? embeddedData[i].img : "")
            : (localStorage.getItem(`${pageKey}_img_${i}`) ?? (embeddedData && embeddedData[i] ? embeddedData[i].img : ""));

        const card = document.createElement('article');
        card.className = 'card';
        card.innerHTML = `
            <div class="dropzone ${sImg ? 'has-img' : ''}" tabindex="${isPublished ? '-1' : '0'}">
                <img src="${sImg}" alt="Illustration">
                <button type="button" class="del-btn admin-only">✕ Supprimer</button>
                <div class="ph-text admin-only">
                    <strong>🖼️ Coller une image (Ctrl + V)</strong>
                    <span>Cliquez ici pour coller, glissez un fichier ou double-cliquez</span>
                </div>
                <div class="pub-empty">📷 Emplacement photo</div>
                <input type="file" accept="image/*" style="display:none">
            </div>
            <div class="card-body">
                <input type="text" class="subtitle" value="${sSub.replace(/"/g, '&quot;')}" ${isPublished ? 'readonly disabled' : ''}>
                <textarea class="speech-txt" ${isPublished ? 'readonly disabled' : ''}>${sTxt}</textarea>
                <button type="button" class="btn-readmore">📖 Lire la suite...</button>
                <div class="actions">
                    <button type="button" class="btn-speak">🔊 Lire le texte</button>
                    <button type="button" class="btn-stop">⏹️</button>
                </div>
            </div>`;
        grid.appendChild(card);

        const dz = card.querySelector('.dropzone');
        const img = card.querySelector('img');
        const fIn = card.querySelector('input[type="file"]');
        const del = card.querySelector('.del-btn');
        const subIn = card.querySelector('.subtitle');
        const txtIn = card.querySelector('.speech-txt');

        if (isPublished) {
            const getOrCreateModal = () => {
                let modal = document.getElementById('articleModal');
                if (!modal) {
                    document.body.insertAdjacentHTML('beforeend', `
                        <dialog id="articleModal" class="article-modal">
                            <div class="modal-header"><h2 id="modalTitle"></h2><button type="button" id="modalCloseBtn" class="modal-close">✕</button></div>
                            <div class="modal-body"><img id="modalImg" src="" alt=""><div id="modalText" class="modal-text"></div></div>
                            <div class="modal-footer"><button type="button" id="modalSpeakBtn" class="btn-speak" style="max-width:200px;">🔊 Lire le texte</button><button type="button" id="modalStopBtn" class="btn-stop">⏹️</button></div>
                        </dialog>`);
                    modal = document.getElementById('articleModal');
                    document.getElementById('modalCloseBtn').onclick = () => { window.speechSynthesis.cancel(); modal.close(); };
                }
                return modal;
            };

            // 1. Clic sur la photo pour l'agrandir en grand format
            if (dz.classList.contains('has-img') && img.src) {
                img.style.cursor = 'zoom-in';
                img.title = 'Cliquer pour agrandir la photo';
                img.addEventListener('click', () => {
                    const modal = getOrCreateModal();
                    const modalImg = document.getElementById('modalImg');
                    document.getElementById('modalTitle').textContent = subIn.value;
                    document.getElementById('modalText').style.display = 'none';
                    document.querySelector('.modal-footer').style.display = 'none';

                    modalImg.src = img.src;
                    modalImg.style.display = 'block';
                    modalImg.style.maxHeight = '75vh';
                    modal.showModal();
                });
            }

            // 2. Clic sur "Lire la suite" pour afficher l'article complet avec surlignage, barre, pause et vitesse
            const readMoreBtn = card.querySelector('.btn-readmore');
            readMoreBtn.addEventListener('click', () => {
                const modal = getOrCreateModal();
                const modalHeader = modal.querySelector('.modal-header');
                const modalFooter = modal.querySelector('.modal-footer');
                const modalImg = document.getElementById('modalImg');
                const modalText = document.getElementById('modalText');
                const speakBtn = document.getElementById('modalSpeakBtn');
                const stopBtn = document.getElementById('modalStopBtn');
                const fullText = txtIn.value;

                // Barre de progression sous l'en-tête
                let progressBar = document.getElementById('modalProgressBar');
                if (!progressBar) {
                    modalHeader.insertAdjacentHTML('afterend', `
                        <div class="modal-progress-wrap">
                            <div id="modalProgressBar" class="modal-progress-bar"></div>
                        </div>`);
                    progressBar = document.getElementById('modalProgressBar');
                }
                progressBar.style.width = '0%';

                // Création du curseur de vitesse de lecture à gauche du pied de modale
                let speedWrap = document.getElementById('modalSpeedWrap');
                if (!speedWrap) {
                    const savedRate = localStorage.getItem('vocal_speech_rate') || '0.90';
                    speedWrap = document.createElement('div');
                    speedWrap.id = 'modalSpeedWrap';
                    speedWrap.style.cssText = 'display:flex; align-items:center; gap:0.5rem; margin-right:auto; font-size:0.85rem; font-weight:600; color:var(--text);';
                    speedWrap.innerHTML = `
                        <label for="modalSpeedRange">⚡ Vitesse :</label>
                        <input type="range" id="modalSpeedRange" min="0.6" max="1.5" step="0.05" value="${savedRate}" style="width:95px; cursor:pointer; accent-color:var(--blue);">
                        <span id="modalSpeedVal">${parseFloat(savedRate).toFixed(2)}x</span>
                    `;
                    modalFooter.insertBefore(speedWrap, speakBtn);

                    const rangeInput = document.getElementById('modalSpeedRange');
                    const valLabel = document.getElementById('modalSpeedVal');
                    rangeInput.addEventListener('input', () => {
                        valLabel.textContent = parseFloat(rangeInput.value).toFixed(2) + 'x';
                        localStorage.setItem('vocal_speech_rate', rangeInput.value);
                    });
                }
                speedWrap.style.display = 'flex';

                // Création automatique du bouton Pause / Reprendre
                let pauseBtn = document.getElementById('modalPauseBtn');
                if (!pauseBtn) {
                    pauseBtn = document.createElement('button');
                    pauseBtn.type = 'button';
                    pauseBtn.id = 'modalPauseBtn';
                    pauseBtn.className = 'btn-stop';
                    pauseBtn.style.fontWeight = '600';
                    modalFooter.insertBefore(pauseBtn, stopBtn);
                }
                pauseBtn.textContent = '⏸️ Pause';
                pauseBtn.style.display = 'none';

                document.getElementById('modalTitle').textContent = subIn.value;
                modalText.textContent = fullText;
                modalText.style.display = 'block';
                modalFooter.style.display = 'flex';
                modalImg.style.maxHeight = '280px';

                if (dz.classList.contains('has-img') && img.src) {
                    modalImg.src = img.src;
                    modalImg.style.display = 'block';
                } else {
                    modalImg.style.display = 'none';
                }

                const escapeHtml = (str) => str
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;');

                const resetHighlight = (completed = false) => {
                    modalText.textContent = fullText;
                    if (progressBar) progressBar.style.width = completed ? '100%' : '0%';
                    pauseBtn.style.display = 'none';
                    pauseBtn.textContent = '⏸️ Pause';
                };

                // Bouton "Lire le texte" avec application de la vitesse choisie
                speakBtn.onclick = () => {
                    window.speechSynthesis.cancel();
                    if (!fullText.trim()) return;
                    progressBar.style.width = '0%';
                    pauseBtn.textContent = '⏸️ Pause';
                    pauseBtn.style.display = 'inline-block';

                    const u = new SpeechSynthesisUtterance(fullText);
                    u.lang = 'fr-FR';
                    const voices = window.speechSynthesis.getVoices();
                    const maleVoice = voices.find(v =>
                        v.lang.startsWith('fr') && /Henri|Paul|Thomas|Male|Homme|Daniel|Nicolas/i.test(v.name)
                    ) || voices.find(v => v.lang.startsWith('fr'));
                    if (maleVoice) u.voice = maleVoice;
                    u.pitch = 0.85;
                    u.rate = parseFloat(document.getElementById('modalSpeedRange').value) || 0.90;

                    u.onboundary = (event) => {
                        if (event.name === 'word') {
                            const start = event.charIndex;
                            let end = start + (event.charLength || 0);
                            if (!event.charLength) {
                                const match = fullText.slice(start).match(/^[\wÀ-ÿ'-]+/);
                                end = start + (match ? match[0].length : 1);
                            }

                            const percent = Math.min(100, Math.round((end / fullText.length) * 100));
                            progressBar.style.width = percent + '%';

                            const before = escapeHtml(fullText.slice(0, start));
                            const current = escapeHtml(fullText.slice(start, end));
                            const after = escapeHtml(fullText.slice(end));

                            modalText.innerHTML = `${before}<span class="highlight-word" id="activeWord">${current}</span>${after}`;

                            const activeEl = document.getElementById('activeWord');
                            if (activeEl) {
                                activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                            }
                        }
                    };

                    u.onend = () => resetHighlight(true);
                    u.onerror = () => resetHighlight(false);
                    window.speechSynthesis.speak(u);
                };

                // Bouton "Pause / Reprendre"
                pauseBtn.onclick = () => {
                    if (window.speechSynthesis.paused) {
                        window.speechSynthesis.resume();
                        pauseBtn.textContent = '⏸️ Pause';
                    } else if (window.speechSynthesis.speaking) {
                        window.speechSynthesis.pause();
                        pauseBtn.textContent = '▶️ Reprendre';
                    }
                };

                // Bouton "Stop"
                stopBtn.onclick = () => {
                    window.speechSynthesis.cancel();
                    resetHighlight(false);
                };

                modal.showModal();
            });
        } else {
            const loadImg = (file) => {
                if (!file || !file.type.startsWith('image/')) return;
                const r = new FileReader();
                r.onload = (e) => {
                    img.src = e.target.result;
                    dz.classList.add('has-img');
                    try { localStorage.setItem(`${pageKey}_img_${i}`, e.target.result); } catch (err) {}
                };
                r.readAsDataURL(file);
            };
            dz.addEventListener('paste', (e) => {
                const items = (e.clipboardData || e.originalEvent.clipboardData).items;
                for (let it of items) {
                    if (it.type.indexOf('image') === 0) { loadImg(it.getAsFile()); e.preventDefault(); break; }
                }
            });
            dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.style.background = '#bae6fd'; });
            dz.addEventListener('dragleave', () => { dz.style.background = ''; });
            dz.addEventListener('drop', (e) => {
                e.preventDefault(); dz.style.background = '';
                if (e.dataTransfer.files.length) loadImg(e.dataTransfer.files);
            });
            dz.addEventListener('dblclick', () => fIn.click());
            fIn.addEventListener('change', (e) => { if (e.target.files.length) loadImg(e.target.files); });
            del.addEventListener('click', (e) => {
                e.stopPropagation(); img.src = ''; dz.classList.remove('has-img');
                localStorage.setItem(`${pageKey}_img_${i}`, '');
            });
            subIn.addEventListener('input', () => localStorage.setItem(`${pageKey}_sub_${i}`, subIn.value));
            txtIn.addEventListener('input', () => localStorage.setItem(`${pageKey}_txt_${i}`, txtIn.value));
        }

        // Synthèse vocale masculine grave et posée
        card.querySelector('.btn-speak').addEventListener('click', () => {
            window.speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(txtIn.value);
            u.lang = 'fr-FR';
            const voices = window.speechSynthesis.getVoices();
            const maleVoice = voices.find(v =>
                v.lang.startsWith('fr') && /Henri|Paul|Thomas|Male|Homme|Daniel|Nicolas/i.test(v.name)
            ) || voices.find(v => v.lang.startsWith('fr'));
            if (maleVoice) u.voice = maleVoice;
            u.pitch = 0.85;
            u.rate = 0.90;
            window.speechSynthesis.speak(u);
        });
        card.querySelector('.btn-stop').addEventListener('click', () => window.speechSynthesis.cancel());
    }

    // Recherche en direct
    document.getElementById('searchInput').addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase().trim();
        document.querySelectorAll('.card').forEach(c => {
            const match = c.querySelector('.subtitle').value.toLowerCase().includes(q) ||
                          c.querySelector('.speech-txt').value.toLowerCase().includes(q);
            c.classList.toggle('hidden', !match);
        });
    });

    // Génération propre du fichier HTML (sans jamais dupliquer les cartes)
    function buildHtmlFile(targetPageNum, newTotalPages, mode, includeCurrentData) {
        const docClone = document.documentElement.cloneNode(true);
        const bodyClone = docClone.querySelector('body');
        bodyClone.dataset.pageNum = targetPageNum;
        bodyClone.dataset.totalPages = newTotalPages;
        bodyClone.dataset.mode = mode;

        // Vide impérativement la grille et le sélecteur dans le clone
        docClone.querySelector('#cardsGrid').innerHTML = '';
        docClone.querySelector('#pageSelector').innerHTML = '';

        // Supprime tout ancien bloc de données exportées
        docClone.querySelectorAll('#exported-data-script').forEach(el => el.remove());

        if (includeCurrentData) {
            const cards = document.querySelectorAll('#cardsGrid .card');
            const payload = Array.from(cards).slice(0, 9).map(c => ({
                sub: c.querySelector('.subtitle').value,
                txt: c.querySelector('.speech-txt').value,
                img: c.querySelector('.dropzone').classList.contains('has-img') ? c.querySelector('img').src : ''
            }));
            const dataScript = document.createElement('script');
            dataScript.id = 'exported-data-script';
            const currentTheme = document.getElementById('pageThemeInput') ? document.getElementById('pageThemeInput').value : '';
            dataScript.textContent = `window.EXPORTED_THEME = ${JSON.stringify(currentTheme)}; window.EXPORTED_ALL_THEMES = ${JSON.stringify(allThemes)}; window.EXPORTED_DATA = ${JSON.stringify(payload)};`;

            const mainScript = bodyClone.querySelector('script[src="script.js"]');
            bodyClone.insertBefore(dataScript, mainScript);
        }

        const blob = new Blob(["<!DOCTYPE html>\n" + docClone.outerHTML], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = targetPageNum === 1 ? 'index.html' : `page${targetPageNum}.html`;
        a.click();
        URL.revokeObjectURL(url);
    }

    document.getElementById('addPageBtn').addEventListener('click', () => {
        const nextNum = totalPages + 1;
        buildHtmlFile(nextNum, nextNum, 'edit', false);
    });

    document.getElementById('exportBtn').addEventListener('click', () => {
        buildHtmlFile(pageNum, totalPages, 'edit', true);
    });

    document.getElementById('publishBtn').addEventListener('click', () => {
        buildHtmlFile(pageNum, totalPages, 'published', true);
    });
    // Fermeture de la fenêtre modale
    const articleModal = document.getElementById('articleModal');
    if (articleModal) {
        document.getElementById('modalCloseBtn').addEventListener('click', () => {
            window.speechSynthesis.cancel();
            articleModal.close();
        });
        articleModal.addEventListener('click', (e) => {
            if (e.target === articleModal) {
                window.speechSynthesis.cancel();
                articleModal.close();
            }
        });
    }
    
});
