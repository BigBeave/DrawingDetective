/* ============================================
   Drawing Detective — Core Application Logic
   ============================================ */

(function () {
    'use strict';

    // ── State ──────────────────────────────────
    const state = {
        files: [],        // Array of { name, results }
        activeIndex: 0,
    };

    // ── DOM Refs ───────────────────────────────
    const $ = (sel) => document.querySelector(sel);
    const dropZone = $('#dropZone');
    const fileInput = $('#fileInput');
    const processingBar = $('#processingBar');
    const processingText = $('#processingText');
    const progressFill = $('#progressFill');
    const resultsContainer = $('#resultsContainer');
    const fileTabs = $('#fileTabs');
    const clearAllBtn = $('#clearAllBtn');
    const exportBtn = $('#exportBtn');
    const copyTextBtn = $('#copyTextBtn');

    // ── Pattern Library ────────────────────────
    const patterns = {
        email: /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/gi,
        phone: /(?:\+?1?\s*[-.]?\s*)?\(?\d{3}\)?[\s.\-]*\d{3}[\s.\-]*\d{4}/g,
        url: /(?:https?:\/\/|www\.)[^\s,;)]+/gi,
        streetAddress: /\d{1,5}\s+(?:[NSEW]\.?\s+)?(?:[A-Z][a-zA-Z']+\s*){1,4}(?:Street|St\.?|Avenue|Ave\.?|Road|Rd\.?|Boulevard|Blvd\.?|Drive|Dr\.?|Lane|Ln\.?|Way|Court|Ct\.?|Place|Pl\.?|Circle|Cir\.?|Trail|Trl\.?|Parkway|Pkwy\.?|Highway|Hwy\.?)\b/gi,
        cityStateZip: /[A-Z][a-zA-Z\s]+,\s*[A-Z]{2}\s+\d{5}(?:-\d{4})?/g,
        zipCode: /\b\d{5}(?:-\d{4})?\b/g,
        cadSoftware: /(?:SOLIDWORKS|SolidWorks|Solid\s*Works|AutoCAD|Auto\s*CAD|CATIA|Autodesk\s+Inventor|Inventor|Creo|PTC\s+Creo|NX|Siemens\s+NX|Fusion\s*360|Solid\s*Edge|Pro\/ENGINEER|ProE|DraftSight|FreeCAD|BricsCAD|Onshape|SketchUp|Rhino|Rhinoceros|MasterCAM|Mastercam)/gi,
        pdfSoftware: /(?:PDF\s*Publisher|Bluebeam|Adobe|Acrobat|PDFCreator|CutePDF|doPDF|PDF-XChange|Foxit|Nitro\s*PDF|PDF\s*Architect)/gi,
        partNumber: /(?:P\/N|PART\s*(?:NO\.?|NUMBER|#|NUM)|PN|DWG\s*(?:NO\.?|NUMBER|#))\s*[:\s]*([A-Z0-9][A-Z0-9\-_.]+)/gi,
        revision: /(?:REV(?:ISION)?\.?\s*[:\s]*([A-Z0-9][A-Z0-9.\-]*))/gi,
        proprietaryNotice: /(?:PROPRIETARY|CONFIDENTIAL|THE\s+INFORMATION\s+CONTAINED|SOLE\s+PROP[EA]RTY|REPRODUCTION\s+[\s\S]{0,60}PROHIBITED|ALL\s+RIGHTS?\s+RESERVED|DO\s+NOT\s+(?:COPY|REPRODUCE|DISTRIBUTE)|TRADE\s+SECRET)/gi,
        companyLegalSuffix: /(?:[A-Z][A-Za-z&\s.']+\s+)?(?:Inc\.?|LLC|LTD\.?|Corp\.?|Co\.?|Company|Corporation|Manufacturing|Industries|Enterprises|Engineering|International|Group|Services|Solutions|Systems|Associates|Partners|Consulting)\b/gi,
        jobNumber: /(?:JOB\s*(?:NO\.?|NUMBER|#))\s*[:\s]*([A-Z0-9][A-Z0-9\-_.]+)/gi,
        material: /(?:MATERIAL|MATL?)\s*[:\s]*([A-Z0-9][A-Z0-9\s\-_.x/]+)/gi,
        tolerance: /(?:TOLERANCE[S]?|TOL)\s*[:\s]*/gi,
        scale: /(?:SCALE)\s*[:\s]*(\d+\s*[:/]\s*\d+|\d+(?:\.\d+)?)/gi,
        datePattern: /\b(?:\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2})\b/g,
        personNameInField: /(?:DESIGNED\s*BY|DRAWN\s*BY|CHECKED\s*BY|APPROVED\s*BY|DESIGNER|ENGINEER|DRAFTER|CHECKER)\s*[:\s]*([A-Z][A-Za-z.\s]+?)(?=\s*(?:DATE|$|\n|\r))/gi,
        titleBlockFields: /(?:CUSTOMER|CLIENT|PROJECT|TITLE|DESCRIPTION|SHEET|PAGE|OF)\s*[:\s#]*/gi,
    };

    // Known CAD software metadata signatures
    const cadSignatures = {
        'SOLIDWORKS': { name: 'SOLIDWORKS', company: 'Dassault Systèmes' },
        'SolidWorks': { name: 'SOLIDWORKS', company: 'Dassault Systèmes' },
        'AutoCAD': { name: 'AutoCAD', company: 'Autodesk' },
        'Autodesk': { name: 'Autodesk Product', company: 'Autodesk' },
        'CATIA': { name: 'CATIA', company: 'Dassault Systèmes' },
        'Inventor': { name: 'Inventor', company: 'Autodesk' },
        'Creo': { name: 'Creo', company: 'PTC' },
        'NX': { name: 'Siemens NX', company: 'Siemens' },
        'Fusion': { name: 'Fusion 360', company: 'Autodesk' },
        'Solid Edge': { name: 'Solid Edge', company: 'Siemens' },
        'Pro/ENGINEER': { name: 'Pro/ENGINEER', company: 'PTC' },
        'DraftSight': { name: 'DraftSight', company: 'Dassault Systèmes' },
        'Bluebeam': { name: 'Bluebeam Revu', company: 'Bluebeam' },
        'Onshape': { name: 'Onshape', company: 'PTC' },
    };

    // ── Event Listeners ────────────────────────
    dropZone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => handleFiles(e.target.files));

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        const files = [...e.dataTransfer.files].filter(f => f.type === 'application/pdf');
        if (files.length) handleFiles(files);
    });

    clearAllBtn.addEventListener('click', () => {
        state.files = [];
        state.activeIndex = 0;
        resultsContainer.style.display = 'none';
        clearAllBtn.style.display = 'none';
        exportBtn.style.display = 'none';
        dropZone.classList.remove('has-results');
    });

    exportBtn.addEventListener('click', exportReport);

    copyTextBtn.addEventListener('click', () => {
        const text = $('#textBody .raw-text-area')?.textContent;
        if (text) {
            navigator.clipboard.writeText(text).then(() => showToast('Text copied to clipboard'));
        }
    });

    // ── File Processing ────────────────────────
    async function handleFiles(fileList) {
        const pdfFiles = [...fileList].filter(f => f.type === 'application/pdf' || f.name.endsWith('.pdf'));
        if (!pdfFiles.length) {
            showToast('Please drop PDF files only');
            return;
        }

        processingBar.style.display = 'block';
        dropZone.classList.add('has-results');
        clearAllBtn.style.display = 'inline-flex';
        exportBtn.style.display = 'inline-flex';

        for (let i = 0; i < pdfFiles.length; i++) {
            const file = pdfFiles[i];
            const pct = Math.round(((i) / pdfFiles.length) * 100);
            progressFill.style.width = pct + '%';
            processingText.textContent = `Analyzing: ${file.name} (${i + 1}/${pdfFiles.length})...`;

            try {
                const results = await analyzePDF(file);
                state.files.push({ name: file.name, results });
            } catch (err) {
                console.error('Error analyzing', file.name, err);
                state.files.push({
                    name: file.name,
                    results: { error: err.message }
                });
            }
        }

        progressFill.style.width = '100%';
        processingText.textContent = 'Analysis complete!';
        setTimeout(() => {
            processingBar.style.display = 'none';
            progressFill.style.width = '0%';
        }, 1200);

        state.activeIndex = state.files.length - pdfFiles.length;
        renderTabs();
        renderResults();
    }

    async function analyzePDF(file) {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

        // 1. Extract metadata
        const metaObj = await pdf.getMetadata();
        const info = metaObj?.info || {};
        const metadata = metaObj?.metadata;

        const metaFields = {};
        // Standard info fields
        const fieldMap = {
            'Title': 'title', 'Author': 'author', 'Subject': 'subject',
            'Keywords': 'keywords', 'Creator': 'creator', 'Producer': 'producer',
            'CreationDate': 'creationDate', 'ModDate': 'modDate',
        };
        for (const [label, key] of Object.entries(fieldMap)) {
            if (info[key]) {
                let val = info[key];
                if (key === 'creationDate' || key === 'modDate') {
                    val = parsePDFDate(val);
                }
                metaFields[label] = val;
            }
        }
        // Custom metadata from XMP
        if (info.Custom) {
            for (const [k, v] of Object.entries(info.Custom)) {
                if (v && typeof v === 'string' && v.trim()) {
                    metaFields['Custom: ' + k] = v;
                }
            }
        }

        // 2. Extract all text from all pages
        let allText = '';
        const pageTexts = [];
        for (let p = 1; p <= pdf.numPages; p++) {
            const page = await pdf.getPage(p);
            const content = await page.getTextContent();
            const pageStr = content.items.map(item => item.str).join(' ');
            pageTexts.push(pageStr);
            allText += pageStr + '\n';
        }

        // 3. Analyze extracted text
        const findings = analyzeText(allText, metaFields);

        return {
            pageCount: pdf.numPages,
            metadata: metaFields,
            rawText: allText.trim(),
            findings,
        };
    }

    function analyzeText(text, metadata) {
        const findings = {
            companies: [],
            addresses: [],
            people: [],
            emails: [],
            phones: [],
            urls: [],
            cadSoftware: [],
            pdfSoftware: [],
            partNumbers: [],
            revisions: [],
            proprietaryNotices: [],
            jobNumbers: [],
            materials: [],
            dates: [],
            customers: [],
            machineNames: [],
        };

        // Deduplicate helper
        const addUnique = (arr, val, ctx) => {
            const clean = val.trim();
            if (!clean) return;
            if (!arr.find(e => e.value.toLowerCase() === clean.toLowerCase())) {
                arr.push({ value: clean, context: ctx || '' });
            }
        };

        // ── Text-based extraction ──

        // Emails
        let m;
        while ((m = patterns.email.exec(text)) !== null) {
            addUnique(findings.emails, m[0], 'Found in drawing text');
        }

        // Phones
        while ((m = patterns.phone.exec(text)) !== null) {
            const phone = m[0].replace(/\s+/g, ' ').trim();
            if (phone.replace(/\D/g, '').length >= 10) {
                addUnique(findings.phones, phone, 'Found in drawing text');
            }
        }

        // URLs
        while ((m = patterns.url.exec(text)) !== null) {
            addUnique(findings.urls, m[0], 'Found in drawing text');
        }

        // Street addresses
        while ((m = patterns.streetAddress.exec(text)) !== null) {
            addUnique(findings.addresses, m[0], 'Street address in drawing');
        }

        // City, State ZIP
        while ((m = patterns.cityStateZip.exec(text)) !== null) {
            addUnique(findings.addresses, m[0], 'City/State/ZIP in drawing');
        }

        // CAD software references in text
        while ((m = patterns.cadSoftware.exec(text)) !== null) {
            addUnique(findings.cadSoftware, m[0], 'Referenced in drawing text');
        }

        // Part numbers
        while ((m = patterns.partNumber.exec(text)) !== null) {
            addUnique(findings.partNumbers, m[1] || m[0], 'Part/drawing number');
        }

        // Revisions
        while ((m = patterns.revision.exec(text)) !== null) {
            addUnique(findings.revisions, m[1] || m[0], 'Revision identifier');
        }

        // Proprietary notices
        while ((m = patterns.proprietaryNotice.exec(text)) !== null) {
            // Get surrounding context
            const start = Math.max(0, m.index - 20);
            const end = Math.min(text.length, m.index + m[0].length + 80);
            const ctx = text.slice(start, end).replace(/\s+/g, ' ').trim();
            addUnique(findings.proprietaryNotices, ctx, 'Legal / proprietary notice');
        }

        // Company names with legal suffixes
        while ((m = patterns.companyLegalSuffix.exec(text)) !== null) {
            const name = m[0].trim();
            // Filter out very short or common false positives
            if (name.length > 4 && !/^(the|and|for|with|from)\b/i.test(name)) {
                addUnique(findings.companies, name, 'Company name found in text');
            }
        }

        // Job numbers
        while ((m = patterns.jobNumber.exec(text)) !== null) {
            addUnique(findings.jobNumbers, m[1] || m[0], 'Job/order number');
        }

        // Materials
        while ((m = patterns.material.exec(text)) !== null) {
            const matVal = (m[1] || m[0]).trim();
            if (matVal.length > 2) {
                addUnique(findings.materials, matVal, 'Material specification');
            }
        }

        // Dates
        while ((m = patterns.datePattern.exec(text)) !== null) {
            addUnique(findings.dates, m[0], 'Date in drawing');
        }

        // People / names from title block fields
        while ((m = patterns.personNameInField.exec(text)) !== null) {
            addUnique(findings.people, m[1].trim(), m[0].split(':')[0]?.trim() || 'Title block');
        }

        // Customer field
        const customerMatch = text.match(/CUSTOMER\s*[:\s]*([A-Za-z0-9][A-Za-z0-9\s&.,\-']+?)(?=\s*(?:JOB|PART|DATE|SHEET|$|\n|\r))/i);
        if (customerMatch && customerMatch[1].trim().length > 1) {
            addUnique(findings.customers, customerMatch[1].trim(), 'Customer field');
        }

        // ── Metadata-based extraction ──

        // Author → person / machine name
        if (metadata.Author) {
            const author = metadata.Author;
            // Check if it contains a machine name pattern (e.g., DESKTOP-XXX\user)
            const machineMatch = author.match(/([A-Z0-9\-]+)\\(.+)/);
            if (machineMatch) {
                addUnique(findings.machineNames, machineMatch[1], 'Computer name from PDF author');
                addUnique(findings.people, machineMatch[2].replace(/\(.*\)/, '').trim(), 'Username from PDF author');
            } else {
                addUnique(findings.people, author, 'PDF Author metadata');
            }
        }

        // Creator → CAD software
        if (metadata.Creator) {
            addUnique(findings.cadSoftware, metadata.Creator, 'PDF Creator metadata (software used)');
            // Try to match known CAD signatures
            for (const [sig, info] of Object.entries(cadSignatures)) {
                if (metadata.Creator.includes(sig)) {
                    addUnique(findings.cadSoftware, `${info.name} (${info.company})`, 'Identified from Creator field');
                    break;
                }
            }
        }

        // Producer → PDF software
        if (metadata.Producer) {
            addUnique(findings.pdfSoftware, metadata.Producer, 'PDF Producer metadata');
            for (const [sig, info] of Object.entries(cadSignatures)) {
                if (metadata.Producer.includes(sig)) {
                    addUnique(findings.pdfSoftware, `${info.name} PDF Publisher`, 'Identified from Producer field');
                    break;
                }
            }
        }

        // Title can sometimes reveal info
        if (metadata.Title && metadata.Title.length > 1) {
            // Could be a part number or drawing name
            addUnique(findings.partNumbers, metadata.Title, 'PDF Title metadata');
        }

        return findings;
    }

    // ── Rendering ──────────────────────────────
    function renderTabs() {
        fileTabs.innerHTML = '';
        if (state.files.length <= 1) {
            fileTabs.style.display = 'none';
            return;
        }
        fileTabs.style.display = 'flex';

        state.files.forEach((file, idx) => {
            const tab = document.createElement('button');
            tab.className = 'file-tab' + (idx === state.activeIndex ? ' active' : '');
            const findingsCount = file.results.findings
                ? Object.values(file.results.findings).reduce((sum, arr) => sum + arr.length, 0)
                : 0;
            tab.innerHTML = `
                <svg class="tab-icon" viewBox="0 0 16 16" fill="currentColor"><path d="M4 0h5.293A1 1 0 0 1 10 .293L13.707 4a1 1 0 0 1 .293.707V14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2z"/></svg>
                <span>${file.name}</span>
                <span class="tab-findings">${findingsCount}</span>
            `;
            tab.onclick = () => {
                state.activeIndex = idx;
                renderTabs();
                renderResults();
            };
            fileTabs.appendChild(tab);
        });
    }

    function renderResults() {
        const file = state.files[state.activeIndex];
        if (!file) return;

        resultsContainer.style.display = 'block';
        const r = file.results;

        if (r.error) {
            $('#verdictBody').innerHTML = `<p style="color:var(--accent-red)">Error: ${escapeHtml(r.error)}</p>`;
            return;
        }

        const f = r.findings;

        // ── Verdict Card ──
        renderVerdict(f, r.metadata);

        // ── Source Card ──
        renderSource(f, r.metadata);

        // ── Metadata Card ──
        renderMetadata(r.metadata, r.pageCount);

        // ── People Card ──
        renderListCard('peopleBody', 'peopleCount', f.people, f.emails, f.phones, f.machineNames);

        // ── Address Card ──
        renderAddresses(f.addresses);

        // ── Software Card ──
        renderSoftware(f.cadSoftware, f.pdfSoftware);

        // ── Proprietary Card ──
        renderProprietary(f.proprietaryNotices);

        // ── Raw Text Card ──
        renderRawText(r.rawText, f);
    }

    function renderVerdict(findings, metadata) {
        const body = $('#verdictBody');
        const clues = [];
        let confidence = 0;
        let verdictTitle = 'Insufficient Data';
        let verdictDesc = 'Not enough information was extracted to determine the source.';

        // Build confidence score
        const hasCompany = findings.companies.length > 0 || findings.proprietaryNotices.length > 0;
        const hasAddress = findings.addresses.length > 0;
        const hasPerson = findings.people.length > 0;
        const hasContact = findings.emails.length > 0 || findings.phones.length > 0 || findings.urls.length > 0;
        const hasSoftware = findings.cadSoftware.length > 0;
        const hasProprietary = findings.proprietaryNotices.length > 0;
        const hasMachine = findings.machineNames.length > 0;
        const hasAuthor = !!metadata.Author;

        if (hasCompany) { confidence += 30; clues.push({ text: 'Company name found', color: 'green' }); }
        if (hasAddress) { confidence += 20; clues.push({ text: 'Physical address found', color: 'green' }); }
        if (hasPerson) { confidence += 15; clues.push({ text: 'Person/author identified', color: 'green' }); }
        if (hasContact) { confidence += 15; clues.push({ text: 'Contact info found', color: 'green' }); }
        if (hasSoftware) { confidence += 10; clues.push({ text: 'CAD software identified', color: 'blue' }); }
        if (hasProprietary) { confidence += 10; clues.push({ text: 'Proprietary notice found', color: 'amber' }); }
        if (hasMachine) { confidence += 5; clues.push({ text: 'Machine/computer name found', color: 'blue' }); }
        if (hasAuthor) { confidence += 5; clues.push({ text: 'PDF author metadata present', color: 'blue' }); }

        confidence = Math.min(100, confidence);

        if (confidence >= 60) {
            verdictTitle = 'Source Identified — High Confidence';
            verdictDesc = 'Multiple data points confirm the likely origin of this drawing. Check the Source card below for details.';
        } else if (confidence >= 35) {
            verdictTitle = 'Partial Source Identified';
            verdictDesc = 'Some identifying information was found but may not be conclusive. Cross-reference the findings below.';
        } else if (confidence > 0) {
            verdictTitle = 'Minimal Data Found';
            verdictDesc = 'Very little identifying information was extracted. The drawing may have been scrubbed or is a clean copy.';
        }

        const confClass = confidence >= 60 ? 'confidence-high' : confidence >= 35 ? 'confidence-medium' : 'confidence-low';

        body.innerHTML = `
            <div class="verdict-summary">
                <div class="verdict-confidence ${confClass}">
                    ${confidence}%
                    <span class="label">conf.</span>
                </div>
                <div class="verdict-text">
                    <h4>${verdictTitle}</h4>
                    <p>${verdictDesc}</p>
                </div>
            </div>
            <div class="verdict-clues">
                ${clues.map(c => `<span class="clue-tag"><span class="dot dot-${c.color}"></span>${c.text}</span>`).join('')}
            </div>
        `;
    }

    function renderSource(findings, metadata) {
        const body = $('#sourceBody');
        const items = [];

        // Primary company
        const companies = findings.companies;
        const proprietaryCompanies = [];
        findings.proprietaryNotices.forEach(n => {
            const match = n.value.match(/(?:PROP[EA]RTY\s+OF|©|COPYRIGHT)\s+(.+?)(?:\.|,|ALL|ANY)/i);
            if (match) proprietaryCompanies.push(match[1].trim());
        });

        const allCompanies = [...new Set([...companies.map(c => c.value), ...proprietaryCompanies])];
        if (allCompanies.length) {
            items.push({ label: '🏭 Likely Manufacturer / OEM', value: allCompanies[0], color: 'amber', sub: allCompanies.length > 1 ? `Also found: ${allCompanies.slice(1).join(', ')}` : '' });
        }

        // Address
        if (findings.addresses.length) {
            const fullAddr = findings.addresses.map(a => a.value).join(', ');
            items.push({ label: '📍 Location', value: fullAddr, color: 'green' });
        }

        // Primary contact person
        if (findings.people.length) {
            items.push({ label: '👤 Key Person', value: findings.people[0].value, color: 'purple', sub: findings.people[0].context });
        }

        // Contact info
        const contactParts = [];
        if (findings.emails.length) contactParts.push(findings.emails[0].value);
        if (findings.phones.length) contactParts.push(findings.phones[0].value);
        if (findings.urls.length) contactParts.push(findings.urls[0].value);
        if (contactParts.length) {
            items.push({ label: '📞 Contact Info', value: contactParts.join(' • '), color: 'blue' });
        }

        // Software trail
        if (findings.cadSoftware.length) {
            items.push({ label: '🖥️ Created With', value: findings.cadSoftware[0].value, color: 'blue', sub: findings.cadSoftware[0].context });
        }

        // Machine name
        if (findings.machineNames.length) {
            items.push({ label: '💻 Origin Computer', value: findings.machineNames[0].value, color: 'purple' });
        }

        // Customer
        if (findings.customers.length) {
            items.push({ label: '🤝 Customer / Client', value: findings.customers[0].value, color: 'amber' });
        }

        if (items.length === 0) {
            body.innerHTML = '<div class="empty-state">No source information could be identified.</div>';
            return;
        }

        body.innerHTML = `
            <div class="source-grid">
                ${items.map(item => `
                    <div class="source-item">
                        <div class="si-label">${item.label}</div>
                        <div class="si-value ${item.color}">${escapeHtml(item.value)}</div>
                        ${item.sub ? `<div class="si-sub">${escapeHtml(item.sub)}</div>` : ''}
                    </div>
                `).join('')}
            </div>
        `;
    }

    function renderMetadata(metadata, pageCount) {
        const body = $('#metadataBody');
        const count = $('#metadataCount');
        const entries = Object.entries(metadata);
        count.textContent = entries.length;

        if (entries.length === 0) {
            body.innerHTML = '<div class="empty-state">No metadata found in PDF</div>';
            return;
        }

        body.innerHTML = `
            <div class="data-row">
                <span class="data-label">Pages</span>
                <span class="data-value">${pageCount}</span>
            </div>
            ${entries.map(([key, val]) => `
                <div class="data-row">
                    <span class="data-label">${escapeHtml(key)}</span>
                    <span class="data-value ${isHighlightField(key) ? 'highlight' : ''} ${isMonoField(key) ? 'mono' : ''}">${escapeHtml(String(val))}</span>
                </div>
            `).join('')}
        `;
    }

    function renderListCard(bodyId, countId, people, emails, phones, machines) {
        const body = $(`#${bodyId}`);
        const count = $(`#${countId}`);
        const allItems = [
            ...people.map(p => ({ ...p, type: 'Person' })),
            ...emails.map(e => ({ ...e, type: 'Email' })),
            ...phones.map(p => ({ ...p, type: 'Phone' })),
            ...(machines || []).map(m => ({ ...m, type: 'Computer' })),
        ];
        count.textContent = allItems.length;

        if (!allItems.length) {
            body.innerHTML = '<div class="empty-state">No people or contact info found</div>';
            return;
        }

        body.innerHTML = allItems.map(item => `
            <div class="finding-item">
                <div class="finding-label">${item.type}</div>
                <div class="finding-value">${escapeHtml(item.value)}</div>
                ${item.context ? `<div class="finding-context">${escapeHtml(item.context)}</div>` : ''}
            </div>
        `).join('');
    }

    function renderAddresses(addresses) {
        const body = $('#addressBody');
        const count = $('#addressCount');
        count.textContent = addresses.length;

        if (!addresses.length) {
            body.innerHTML = '<div class="empty-state">No addresses found</div>';
            return;
        }

        body.innerHTML = addresses.map(addr => `
            <div class="finding-item">
                <div class="finding-label">${addr.context || 'Address'}</div>
                <div class="finding-value">${escapeHtml(addr.value)}</div>
            </div>
        `).join('');
    }

    function renderSoftware(cad, pdf) {
        const body = $('#softwareBody');
        const count = $('#softwareCount');
        const all = [
            ...cad.map(s => ({ ...s, type: 'CAD Software' })),
            ...pdf.map(s => ({ ...s, type: 'PDF Software' })),
        ];
        count.textContent = all.length;

        if (!all.length) {
            body.innerHTML = '<div class="empty-state">No software identified</div>';
            return;
        }

        body.innerHTML = all.map(item => `
            <div class="finding-item">
                <div class="finding-label">${item.type}</div>
                <div class="finding-value">${escapeHtml(item.value)}</div>
                ${item.context ? `<div class="finding-context">${escapeHtml(item.context)}</div>` : ''}
            </div>
        `).join('');
    }

    function renderProprietary(notices) {
        const body = $('#proprietaryBody');
        const count = $('#proprietaryCount');
        count.textContent = notices.length;

        if (!notices.length) {
            body.innerHTML = '<div class="empty-state">No proprietary notices found</div>';
            return;
        }

        body.innerHTML = notices.map(n => `
            <div class="finding-item">
                <div class="finding-label">Legal Notice</div>
                <div class="finding-value">${escapeHtml(n.value)}</div>
            </div>
        `).join('');
    }

    function renderRawText(text, findings) {
        const body = $('#textBody');
        if (!text) {
            body.innerHTML = '<div class="empty-state">No text could be extracted from this PDF</div>';
            return;
        }

        // Highlight key findings in the text
        let highlighted = escapeHtml(text);

        // We'll highlight companies, addresses, and people
        const highlights = [
            { items: findings.companies, cls: 'hl-company' },
            { items: findings.addresses, cls: 'hl-address' },
            { items: findings.people, cls: 'hl-person' },
            { items: findings.cadSoftware, cls: 'hl-software' },
        ];

        for (const { items, cls } of highlights) {
            for (const item of items) {
                const escaped = escapeHtml(item.value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const re = new RegExp(`(${escaped})`, 'gi');
                highlighted = highlighted.replace(re, `<span class="${cls}">$1</span>`);
            }
        }

        body.innerHTML = `<div class="raw-text-area">${highlighted}</div>`;
    }

    // ── Export ──────────────────────────────────
    function exportReport() {
        const file = state.files[state.activeIndex];
        if (!file) return;

        const r = file.results;
        const f = r.findings;
        let report = `DRAWING DETECTIVE REPORT\n`;
        report += `${'='.repeat(50)}\n`;
        report += `File: ${file.name}\n`;
        report += `Generated: ${new Date().toLocaleString()}\n`;
        report += `Pages: ${r.pageCount}\n\n`;

        report += `── PDF METADATA ──\n`;
        for (const [k, v] of Object.entries(r.metadata)) {
            report += `  ${k}: ${v}\n`;
        }

        report += `\n── COMPANIES IDENTIFIED ──\n`;
        f.companies.forEach(c => { report += `  • ${c.value} (${c.context})\n`; });

        report += `\n── ADDRESSES ──\n`;
        f.addresses.forEach(a => { report += `  • ${a.value}\n`; });

        report += `\n── PEOPLE & CONTACTS ──\n`;
        f.people.forEach(p => { report += `  • ${p.value} (${p.context})\n`; });
        f.emails.forEach(e => { report += `  • Email: ${e.value}\n`; });
        f.phones.forEach(p => { report += `  • Phone: ${p.value}\n`; });

        report += `\n── SOFTWARE ──\n`;
        f.cadSoftware.forEach(s => { report += `  • ${s.value} (${s.context})\n`; });
        f.pdfSoftware.forEach(s => { report += `  • ${s.value}\n`; });

        report += `\n── MACHINE NAMES ──\n`;
        f.machineNames.forEach(m => { report += `  • ${m.value}\n`; });

        report += `\n── PROPRIETARY NOTICES ──\n`;
        f.proprietaryNotices.forEach(n => { report += `  • ${n.value}\n`; });

        report += `\n── PART / JOB NUMBERS ──\n`;
        f.partNumbers.forEach(p => { report += `  • ${p.value} (${p.context})\n`; });
        f.jobNumbers.forEach(j => { report += `  • Job: ${j.value}\n`; });

        report += `\n── RAW EXTRACTED TEXT ──\n`;
        report += r.rawText + '\n';

        const blob = new Blob([report], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `DrawingDetective_${file.name.replace('.pdf', '')}_Report.txt`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Report exported!');
    }

    // ── Utilities ──────────────────────────────
    function parsePDFDate(dateStr) {
        if (!dateStr) return dateStr;
        // PDF date format: D:YYYYMMDDHHmmSSOHH'mm'
        const match = dateStr.match(/D:(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?(\d{2})?([+-Z])?(\d{2})?'?(\d{2})?/);
        if (match) {
            const [, y, mo, d, h, mi, s, tz, tzH, tzM] = match;
            let str = `${y}-${mo}-${d}`;
            if (h) str += ` ${h}:${mi || '00'}:${s || '00'}`;
            if (tz) str += ` ${tz === 'Z' ? 'UTC' : `${tz}${tzH || '00'}:${tzM || '00'}`}`;
            return str;
        }
        return dateStr;
    }

    function isHighlightField(key) {
        return ['Author', 'Creator', 'Producer', 'Title'].includes(key);
    }

    function isMonoField(key) {
        return ['CreationDate', 'ModDate'].includes(key) || key.startsWith('Custom:');
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function showToast(msg) {
        const existing = document.querySelector('.toast');
        if (existing) existing.remove();
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" fill="var(--accent-green)"><path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z"/></svg> ${msg}`;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    }

})();
