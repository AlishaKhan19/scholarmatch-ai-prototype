/* Student pages. */
(function (SM) {
  const U = SM.ui, { esc, money, date } = U, V = SM.views;
  const st = SM.students, mem = SM.membership;
  const NATIONS = ['Bangladeshi', 'Indian', 'Pakistani', 'Nepali', 'Sri Lankan', 'Bhutanese', 'Indonesian', 'Malaysian', 'Vietnamese', 'Filipino', 'Chinese', 'South Korean', 'Singaporean', 'American', 'Canadian', 'Australian', 'New Zealander', 'EU citizen', 'Other'];
  const TESTS = ['IELTS', 'TOEFL', 'Duolingo English Test', 'Medium of Instruction (MOI) Certificate', 'No certificate yet'];
  const HSC = 'HSC / A-Levels', ADVANCED = ["Master's", 'PhD'], HSC_NOTE = "Not available when you are applying for a Master's or PhD";
  const SUBJECTS = ['Computer Science', 'Engineering', 'Science', 'Economics', 'Business & Management', 'Public Health', 'Social Sciences', 'Arts & Humanities', 'Law', 'Agriculture', 'Environmental Studies'];

  const completionBar = p => { const c = st.completion(p); return `<div class="row between"><b class="small">Profile Completion (required details)</b><b class="small" id="pc-val">${c}%</b></div><div class="bar" role="progressbar" aria-label="Profile completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${c}"><i id="pc-bar" style="width:${c}%"></i></div>`; };

  const neededText = p => st.missing(p).length ? '<b>Still needed before scores appear:</b> ' + esc(st.missing(p).join(', ')) : 'All details needed for scoring are filled in.';
  function readProfile(form) {
    const d = new FormData(form), p = {};
    ['fullName', 'age', 'dob', 'gender', 'degree', 'education', 'customField', 'institution', 'gpa', 'scale', 'gradYear', 'workYears', 'highlights', 'statement'].forEach(k => p[k] = (d.get(k) || '').toString().trim());
    ['regions', 'countries', 'fields', 'expTypes', 'achievements', 'funding', 'goals', 'englishTests'].forEach(k => p[k] = d.getAll(k));
    p.englishScores = {};
    st.NUMERIC_TESTS.filter(t => p.englishTests.includes(t)).forEach(t => p.englishScores[t] = (d.get('score:' + t) || '').trim());
    return p;
  }
  V.profileChanged = (form, target) => {
    const none = 'No certificate yet';
    if (target && target.name === 'englishTests' && target.checked) /* "No certificate" excludes the others */
      form.querySelectorAll('input[name=englishTests]').forEach(b => { if (b !== target && (target.value === none || b.value === none)) b.checked = false; });
    form.querySelectorAll('[data-score-for]').forEach(box => {
      const on = [...form.querySelectorAll('input[name=englishTests]:checked')].some(b => b.value === box.dataset.scoreFor);
      box.hidden = !on;
      if (!on) box.querySelector('input').value = '';
    });
    if (target && target.name === 'dob') {
      const a = SM.scoring.ageFromDob(target.value), box = form.querySelector('[name=age]');
      if (a != null) {
        box.value = a; box.readOnly = true; box.title = 'Calculated from your date of birth';
      } else {
        box.readOnly = false; box.title = ''; /* no valid date of birth: the student can type their age */
      }
    }
    if (target && target.name === 'regions') V.syncCountries(form);
    if (target && target.name === 'degree') V.syncEducation(form, true);
    const p = readProfile(form), c = st.completion(p);
    U.$('#pc-val').textContent = c + '%'; U.$('#pc-bar').style.width = c + '%';
    st.saveDraft(p);
    U.$('#unsaved').style.visibility = 'visible';
    U.$('#still-needed').innerHTML = neededText(p);
  };

  /* Preferred Countries: every country until a region is chosen, then only the countries of the chosen regions. */
  const countryGroup = (regions, selected) => {
    const list = SM.countriesFor(regions);
    return U.group('Preferred Countries (optional)', 'countries', list, [].concat(selected || []).filter(c => list.includes(c)));
  };
  V.syncCountries = form => {
    const regions = [...form.querySelectorAll('input[name=regions]:checked')].map(b => b.value);
    const keep = [...form.querySelectorAll('input[name=countries]:checked')].map(b => b.value);
    form.querySelector('#country-wrap').innerHTML = countryGroup(regions, keep);
  };
  /* HSC / A-Levels cannot be the current level for a Master's or PhD: grey it out and clear it if it was picked. */
  V.syncEducation = (form, announce) => {
    const degree = (form.querySelector('input[name=degree]:checked') || {}).value, off = ADVANCED.includes(degree);
    const box = form.querySelector(`input[name=education][value="${HSC}"]`);
    if (!box) return;
    const wasPicked = box.checked;
    box.disabled = off; box.parentElement.title = off ? HSC_NOTE : '';
    if (off && wasPicked) { box.checked = false; if (announce) U.toast('HSC / A-Levels is not available for a ' + degree + '. Please choose your current education level.', 'info'); }
  };

  V.profile = () => {
    const u = SM.auth.user(), draft = st.draft(), p = draft || st.profile(), advanced = ADVANCED.includes(p.degree);
    const radio = { type: 'radio' };
    const derivedAge = p.dob ? SM.scoring.ageFromDob(p.dob) : null;
    const ageExtra = 'min="13" max="80"' + (derivedAge != null ? ' readonly title="Calculated from your date of birth"' : '');
    return `<h1>My Profile</h1><form data-form="profile" data-profile class="stack" novalidate>
      <div class="card">${completionBar(p)}<p id="unsaved" class="badge warn" style="margin:10px 0 0;visibility:${draft ? 'visible' : 'hidden'}">Unsaved changes: press “Save profile” to update your scores</p>
      <p class="small" id="still-needed" style="margin:8px 0 0">${neededText(p)}</p><p class="small muted" style="margin:8px 0 0">Fields marked * are required. Everything else is optional and does not change your completion.</p></div>
      <div class="two eq">
      <div class="card"><h2>Personal</h2>${U.field('Full Name (optional)', 'fullName', p.fullName || u.name)}
        ${U.field('Date of Birth (fills in your age automatically)', 'dob', p.dob, 'date')}
        ${U.field('Age (required only if no date of birth)', 'age', derivedAge != null ? derivedAge : p.age, 'number', ageExtra)}
        ${U.group('Gender (optional, only for gender-restricted awards)', 'gender', ['Female', 'Male', 'Prefer not to say'], p.gender, radio)}
        ${U.group('Preferred Study Regions *', 'regions', SM.REGIONS, p.regions)}<div id="country-wrap">${countryGroup(p.regions, p.countries)}</div></div>
      <div class="card"><h2>Academic</h2>${U.group('Desired Degree Level *', 'degree', SM.DEGREES, p.degree, { type: 'radio', cards: true })}
        ${U.group('Current Education Level *', 'education', [HSC, "Undergraduate / Bachelor's", "Master's"], p.education, { type: 'radio', disabled: advanced ? [HSC] : [], disabledTitle: HSC_NOTE })}
        ${U.group('Intended Field / Major *', 'fields', SUBJECTS, p.fields)}${U.field('Other field (optional)', 'customField', p.customField)}
        ${U.field('Current / Previous Institution (optional)', 'institution', p.institution)}
        <div class="grid k">${U.field('GPA / Score *', 'gpa', p.gpa, 'number', 'step="0.01" min="0" max="100"')}${U.select('Grading Scale', 'scale', ['4.0', '5.0', '10.0', 'Percentage'], p.scale)}</div>
        ${U.field('Graduation Year (optional)', 'gradYear', p.gradYear, 'number', 'min="1990" max="2040"')}
        <h2>English Proficiency</h2>${U.group('English Tests * (select all you have)', 'englishTests', TESTS, p.englishTests)}
        ${st.NUMERIC_TESTS.map(t => `<div data-score-for="${t}" ${p.englishTests.includes(t) ? '' : 'hidden'}>${U.field(t + ' score', 'score:' + t, (p.englishScores || {})[t], 'number', 'step="0.5"')}</div>`).join('')}</div>
      <div class="card"><h2>Experience &amp; Achievements</h2>${U.group('Years of Work Experience (optional)', 'workYears', ['None', '< 1 Year', '1–2 Years', '3–5 Years', '5+ Years'], p.workYears, radio)}
        ${U.group('Experience Types (optional)', 'expTypes', ['Full-time Professional Work', 'Research Experience', 'Academic Publications', 'Internships', 'Leadership Roles', 'Volunteer / Community Service'], p.expTypes)}
        ${U.group('Achievements & Activities (optional)', 'achievements', ["Academic Honors/Dean's List", 'National/International Competitions', 'Student Club Leadership', 'Social Impact / Volunteering', 'Extracurricular Activities'], p.achievements)}
        ${U.area('Highlight notes (optional)', 'highlights', p.highlights)}</div>
      <div class="card"><h2>Financial Preferences</h2>${U.group('Funding preferences (optional)', 'funding', ['Fully funded scholarship required', 'Partial scholarship acceptable', 'Can contribute partially to tuition', 'Living stipend required', 'Accommodation support required'], p.funding, { cards: true })}
        <h2>Career &amp; Study Goals</h2>${U.group('Goals and interests (optional)', 'goals', ['Research & Academia', 'Industry Leadership', 'Public Policy & Development', 'Entrepreneurship', 'STEM Innovation'], p.goals)}
        ${U.area('Personal Statement / Study Abroad Motivation (optional)', 'statement', p.statement)}</div></div>
      <button class="btn">Save profile and calculate matches</button></form>`;
  };
  SM.forms.profile = form => {
    try {
      const p = readProfile(form);
      st.saveProfile(p); U.toast('Profile saved.');
      const missing = st.missing(p);
      if (missing.length) { U.toast('Add to get scores: ' + missing.join(', '), 'info'); SM.render(); }
      else { U.toast('Match scores recalculated.'); SM.go('matches'); }
    } catch (e) { U.toast(e.message, 'error'); }
  };

  const needProfile = () => `<div class="card"><h3>Complete your profile to see matches</h3><p>Still missing: ${esc(st.missing(st.profile()).join(', '))}.</p><a class="btn" href="#/profile">Complete My Profile</a></div>`;
  const upsell = () => mem.plan().key === 'premium' ? '' : `<div class="dark row between"><div><h3>${mem.plan().key === 'free' ? 'Unlock every match score' : 'Go ad-free with a personalized roadmap'}</h3><div class="small">${mem.plan().key === 'free' ? 'Plus is ৳299 per month.' : 'Premium is ৳599 per month.'}</div></div><a class="btn gold" href="#/membership">View upgrade options</a></div>`;
  const cards = ids => ids.map(st.scholarship).filter(Boolean).map(U.scholarshipCard).join('');

  V.dashboard = () => {
    const u = SM.auth.user(), r = st.results(), plan = mem.plan();
    const ok = r.filter(x => x.status !== 'Requirements Not Met');
    const section = (title, ids, empty) => `<section class="section"><h2>${title}</h2>${ids.length ? `<div class="grid">${cards(ids)}</div>` : `<p class="muted">${empty}</p>`}</section>`;
    return `<h1>Welcome, ${esc(u.name)}</h1>
      <div class="grid k">${U.kpi('Total Scholarships', st.scholarships().length)}${U.kpi('Analyzed', r.length)}${U.kpi('Strong Matches', ok.filter(x => x.score >= 75).length)}${U.kpi('Potential Matches', ok.filter(x => x.score >= 50 && x.score < 75).length)}${U.kpi('Saved', st.saved().length)}${U.kpi('Current Membership', plan.name)}</div>
      <div class="card section">${completionBar(st.profile())}<p style="margin:12px 0 0"><a class="btn" href="#/profile">Edit profile</a></p></div>
      <div style="margin-top:16px">${upsell()}</div>
      ${r.length ? section('Recommended Scholarships', ok.filter(x => mem.unlockedIds().has(x.id)).slice(0, 3).map(x => x.id), 'No visible result passes the mandatory checks yet.') : `<div class="section">${needProfile()}</div>`}
      ${section('Recently Viewed', st.recent().slice(0, 3), 'Scholarships you open will appear here.')}
      ${section('Saved Scholarships', st.saved().slice(0, 3), 'Nothing saved yet.')}
      <section class="section card"><h2>Explore Education Consultants</h2><p>Browse consultancies by degree, region, country and verification status.</p><a class="btn" href="#/consultants">Open directory</a></section>
      ${U.adStrip(3)}`;
  };

  V.matches = () => {
    const r = st.results();
    if (!r.length) return `<h1>Match Results</h1>${needProfile()}`;
    const free = mem.plan().key === 'free';
    const open = r.filter(x => !mem.resultFor(x.id).locked), shut = r.filter(x => mem.resultFor(x.id).locked);
    return `<h1>Match Results</h1><p class="muted">Estimated compatibility for ${r.length} ${esc(st.profile().degree)} scholarship${r.length === 1 ? '' : 's'}. Entries failing a mandatory requirement are listed last. These are not guarantees.</p>
      ${free ? `<div style="margin-bottom:16px">${upsell()}</div>` : ''}<div class="grid">${cards(open.map(x => x.id))}</div>
      ${U.lockZone(shut.map(x => st.scholarship(x.id)))}${U.adStrip(3)}`;
  };

  /* Sponsored popup: once per session, after scores have rendered on Match Results. */
  V.maybePopup = () => {
    let shown = SM.popupShown;
    try { shown = shown || sessionStorage.getItem('sm1_popupShown') === '1'; } catch (e) {}
    if (shown || !st.results().length || document.querySelector('#modal-root .overlay')) return;
    const ad = SM.market.adsForStudent()[0];
    if (!ad) return;
    SM.popupShown = true;
    try { sessionStorage.setItem('sm1_popupShown', '1'); } catch (e) {}
    const ag = SM.market.agency(ad.agencyId);
    SM.market.track(ad.id, 'impressions');
    U.modal(`<div data-popup>${U.adBody(ad, ag)}<div class="row"><button class="btn" data-action="ad-more" data-id="${ad.id}">Learn More</button><button class="btn alt" data-action="contact" data-agency="${ag.id}" data-ad="${ad.id}">Contact Agency</button></div></div>`, 'Sponsored consultancy');
  };

  /* ---------- Saved & comparison ---------- */
  SM.compare = [];
  V.saved = () => {
    const ids = st.saved(), lim = mem.limits();
    SM.compare = SM.compare.filter(x => ids.includes(x));
    let table = '';
    if (SM.compare.length >= 2 && lim.compare) {
      const items = SM.compare.slice(0, lim.compare).map(st.scholarship);
      const row = (label, fn) => `<tr><th scope="row">${label}</th>${items.map(s => `<td>${fn(s)}</td>`).join('')}</tr>`;
      const t = k => s => esc(s[k]);
      table = `<section class="section"><h2>Side-by-side comparison</h2><div class="table-wrap"><table><tr><th>Criteria</th>${items.map(s => `<th>${esc(s.name)}</th>`).join('')}</tr>
        ${row('Country', t('country'))}${row('Degree', s => esc(s.levels.join(' / ')))}${row('Funding', t('fundingCoverage'))}${row('Minimum CGPA', s => s.minCgpa.toFixed(1) + ' / 4.0')}${row('Academic requirements', t('academicRequirements'))}${row('Work requirements', t('workExperienceRequirements'))}${row('Nationality requirements', t('nationalityRequirements'))}
        ${row('Application deadline', s => st.deadline(s.id) ? U.dayOnly(st.deadline(s.id)) : '—')}
        ${row('Match score', s => { const r = mem.resultFor(s.id); return !r ? (st.isOffDegree(s.id) ? 'Not matched (other degree level)' : 'Profile incomplete') : r.locked ? '🔒 Locked' : r.score + '% · ' + r.classification; })}
        ${row('Mandatory eligibility', s => { const r = mem.resultFor(s.id); return r ? U.statusBadge(r.status) : st.isOffDegree(s.id) ? 'Not matched (other degree level)' : 'Profile incomplete'; })}</table></div></section>`;
    }
    return `<h1>Saved Scholarships</h1><p class="muted">${!lim.saved ? 'Saving scholarships is locked on the Free plan.' : `${ids.length} saved${lim.saved === Infinity ? '' : ' of ' + lim.saved + ' allowed on ' + mem.plan().name}.`} ${lim.compare ? `Tick 2 or more to compare${lim.compare === Infinity ? '' : ' (up to ' + lim.compare + ')'}.` : '<a class="btn sm gold" href="#/membership">🔒 Unlock comparison</a>'}</p>
      ${ids.length ? `<div class="grid">${ids.map(id => { const s = st.scholarship(id); return `<div class="stack"><label class="small"><input type="checkbox" data-compare="${id}" ${SM.compare.includes(id) ? 'checked' : ''}> Compare ${esc(s.name)}</label>${U.scholarshipCard(s)}</div>`; }).join('')}</div>` : '<div class="card">Nothing saved yet. <a href="#/explore">Find scholarships</a></div>'}${table}`;
  };
  V.compareToggle = box => {
    const lim = mem.limits().compare, id = box.dataset.compare;
    if (box.checked) {
      if (!lim) { box.checked = false; return SM.actions.upgrade({ dataset: { reason: 'compare' } }); }
      if (SM.compare.length >= lim) { box.checked = false; return U.toast(`Your plan compares up to ${lim} at a time.`, 'info'); }
      SM.compare.push(id);
    } else SM.compare = SM.compare.filter(x => x !== id);
    SM.render(true);
    const again = document.querySelector(`[data-compare="${id}"]`); if (again) again.focus();
  };

  /* ---------- AI Advisor ---------- */
  V.advisor = id => {
    const s = id && st.scholarship(id), h = SM.advisor.history(), left = SM.advisor.remaining();
    const prompts = (s ? [`Am I eligible for ${s.name}?`, `What documents does ${s.name} need?`] : []).concat(['Which scholarships match my profile?', 'Am I eligible for MEXT?', 'How can I improve my eligibility?', 'Show fully funded options', 'How should I write my SOP?']);
    return `<h1>AI Scholarship Advisor</h1><p class="muted">Simulated, rule-based assistant using your profile and the scholarship database. ${left} message(s) left this month on ${mem.plan().name}.</p>
      ${s ? `<p><span class="badge sp">Context: ${esc(s.name)}</span> <a class="small" href="#/advisor">Clear context</a></p>` : ''}
      <div class="card"><div class="chat" id="chat" aria-live="polite"><div class="msg bot">${s ? `I've loaded ${esc(s.name)}. Ask about eligibility, documents or funding.` : 'Hi! Ask me about matches, a named scholarship, documents or how to improve.'}</div>
        ${h.map(m => `<div class="msg ${m.role === 'user' ? 'user' : 'bot'}">${esc(m.text)}</div>`).join('')}</div>
        <div class="pills" style="margin:12px 0">${prompts.map(p => `<button class="btn sm alt" data-action="prompt" data-text="${esc(p)}" data-id="${s ? s.id : ''}">${esc(p)}</button>`).join('')}</div>
        <form data-form="ask" data-id="${s ? s.id : ''}" class="row"><input type="text" name="q" aria-label="Your question" placeholder="Type your question" maxlength="300" style="flex:1;margin:0;min-width:180px"><button class="btn">Send</button><button type="button" class="btn alt" data-action="clear-chat">Clear</button></form>
        ${left ? '' : '<p style="margin:12px 0 0">You have used your messages. <a href="#/membership">Upgrade for more</a>.</p>'}</div>`;
  };
  V.send = (text, id) => {
    if (!text.trim()) return;
    if (!SM.advisor.ask(text.trim(), id)) return SM.actions.upgrade({ dataset: { reason: 'ai' } });
    SM.render(true);
    const input = U.$('input[name=q]'); if (input) input.focus();
  };
  SM.forms.ask = (form, d) => V.send(d.get('q'), form.dataset.id);

  /* ---------- Application prep ---------- */
  V.prep = id => {
    const level = mem.limits().prep;
    if (!level) return `<h1>Application Prep Tools</h1><div class="card"><p>🔒 Checklists and roadmaps are part of Plus and Premium.</p><a class="btn gold" href="#/membership">See upgrade options</a></div>`;
    const s = st.scholarship(id || st.saved()[0] || 's04'), p = st.profile();
    const done = SM.store.get('checklist', {})[SM.auth.user().id + s.id] || [];
    const docs = (!s.requiredDocuments ? ['Check the official document list'] : s.requiredDocuments.replace(/\.$/, '').split(/,\s*/).map(x => x.charAt(0).toUpperCase() + x.slice(1))).concat(['Passport validity checked', 'English proficiency evidence']);
    const road = ['Read the official call and confirm eligibility', 'Collect transcripts and certificates', 'Request recommendation letters', 'Draft and revise statements', 'Submit before the official deadline'];
    let extra = '';
    if (level === 2) {
      const r = mem.resultFor(s.id);
      const mine = r ? r.checks.filter(c => c.status !== 'met').map(c => `${c.status === 'unmet' ? 'Resolve' : 'Verify'}: ${c.label}`).concat(r.tips) : ['Complete your profile to personalize this roadmap.'];
      const ready = r ? Math.round(done.filter(d => docs.includes(d)).length / docs.length * 60 + r.checks.filter(c => c.status === 'met').length / r.checks.length * 40) : 0;
      extra = `<div class="card"><h2>Personalized roadmap</h2><ol>${mine.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>
        <div class="card"><h2>Application readiness check</h2><div class="score">${ready}%</div><div class="bar"><i style="width:${ready}%"></i></div><p class="small muted">Based on your ticked documents and mandatory checks. It is not an approval prediction.</p></div>
        <form class="card" data-form="review"><h2>SOP / Motivation Letter / CV review</h2>${U.select('Document type', 'type', ['SOP', 'Motivation Letter', 'CV'], 'SOP')}${U.area('Paste your text', 'text', '', 'style="min-height:140px"')}<button class="btn">Review draft</button><div id="review-out" aria-live="polite"></div><p class="small muted">Simulated automated feedback. Your text is not stored or sent anywhere.</p></form>`;
    } else extra = `<div class="card"><h3>Premium extras</h3><p>Personalized roadmap, document review and readiness check.</p><button class="btn gold" data-action="upgrade" data-reason="prep2">Upgrade to Premium</button></div>`;
    return `<h1>Application Prep Tools</h1>${U.select('Scholarship', 'prepPick', st.scholarships().map(x => [x.id, x.name]), s.id, 'data-prep-pick')}
      <div class="two"><div class="card"><h2>Document checklist</h2>${docs.map(d => `<label class="f" style="font-weight:400"><input type="checkbox" data-check="${s.id}" value="${esc(d)}" ${done.includes(d) ? 'checked' : ''}> ${esc(d)}</label>`).join('')}</div>
      <div class="card"><h2>Basic roadmap</h2><ol>${road.map(x => `<li>${x}</li>`).join('')}</ol><p class="small muted">Profile degree: ${esc(p.degree || 'not set')}</p></div>${extra}</div>`;
  };
  V.checkItem = box => {
    const key = SM.auth.require('student').id + box.dataset.check;
    SM.store.update('checklist', {}, m => { const set = new Set(m[key] || []); box.checked ? set.add(box.value) : set.delete(box.value); m[key] = [...set]; });
    if (mem.limits().prep === 2) SM.render(true);
  };
  SM.forms.review = (form, d) => {
    if (mem.limits().prep < 2) return U.toast('Document review is a Premium feature.', 'error');
    const text = d.get('text').trim(), words = text ? text.split(/\s+/).length : 0, type = d.get('type');
    if (words < 20) return U.toast('Paste at least 20 words to review.', 'error');
    const tips = [];
    if (words < 300 && type !== 'CV') tips.push('The draft is short. Add concrete examples, while respecting the official word limit.');
    if (!/\d/.test(text)) tips.push('Add measurable details such as years, results or team size.');
    if (!/(goal|aim|plan|future|career)/i.test(text)) tips.push('State your goals after the programme.');
    if (!/(research|project|experience|volunteer|intern|work)/i.test(text)) tips.push('Show evidence: projects, research, work or service.');
    if (text.split(/[.!?]+/).some(x => x.split(/\s+/).length > 35)) tips.push('Split very long sentences.');
    U.$('#review-out').innerHTML = `<p style="margin-top:12px"><b>${words} words.</b></p><ul>${(tips.length ? tips : ['Basic checks passed. Ask a mentor to review content and tone.']).map(t => `<li>${t}</li>`).join('')}</ul>`;
    U.toast('Review ready.');
  };

  /* ---------- Membership & checkout ---------- */
  V.membership = () => {
    const subs = mem.subs(SM.auth.user().id).slice().reverse();
    return `<h1>Membership</h1><p>Current plan: <b>${mem.plan().name}</b>${mem.activeSub() ? ' · expires ' + date(mem.activeSub().expiry) : ''}</p>${V.planCards()}
      <section class="section"><h2>Subscription history</h2>${subs.length ? `<div class="table-wrap"><table><tr><th>Plan</th><th>Duration</th><th>Amount</th><th>Method</th><th>Status</th><th>Expiry</th></tr>${subs.map(s => `<tr><td>${mem.PLANS[s.plan].name}</td><td>${s.months} mo</td><td>${money(s.amount)}</td><td>${esc(s.method)}</td><td>${U.statusBadge(s.status)}</td><td>${date(s.expiry)}</td></tr>`).join('')}</table></div>` : '<p class="muted">No subscriptions yet.</p>'}</section>
      <p><a class="btn" href="#/prep">Open Application Prep Tools</a></p>`;
  };

  /* Shared by B2C and B2B; the kind decides which service (and revenue ledger) is used. */
  const WALLETS = ['bKash', 'Nagad', 'Rocket'], METHODS = WALLETS.concat('Debit/Credit Card');
  V.checkoutForm = (kind, key, item) => {
    const back = kind === 'b2b' ? '#/agency/plans' : '#/membership';
    return `<div class="checkout"><div class="co-head"><h1>Checkout</h1><p class="muted">Review your order and choose how you would like to pay.</p></div>
    <div id="co-box"><form class="card co-card" data-form="checkout" data-checkout data-kind="${kind}" data-key="${key}" data-price="${item.price}" novalidate>
      <section class="co-plan"><div><span class="badge sp">${kind === 'b2b' ? 'Advertising package' : 'Membership'}</span><h2>${esc(item.name)}</h2><p class="small muted" style="margin:0">${money(item.price)} per month</p></div><a class="small" href="${back}">Change plan</a></section>
      ${U.group('Billing period', 'months', [[1, '1 month'], [3, '3 months'], [6, '6 months'], [12, '12 months']], 1, { type: 'radio', cards: true })}
      ${U.group('Payment method', 'method', METHODS, 'bKash', { type: 'radio', cards: true })}
      <div id="co-wallet" class="co-fields">${U.field('Mobile wallet number', 'wallet', '', 'tel', 'inputmode="numeric" maxlength="11" placeholder="01XXXXXXXXX" autocomplete="tel-national"')}
        <p class="small muted" style="margin:-4px 0 0">You will approve the payment in your <span data-wallet-name>bKash</span> app.</p></div>
      <div id="co-card" class="co-fields" hidden>${U.field('Name on card', 'cardName', '', 'text', 'autocomplete="cc-name" placeholder="Full name"')}
        ${U.field('Card number', 'cardNumber', '', 'text', 'inputmode="numeric" autocomplete="cc-number" maxlength="23" placeholder="1234 5678 9012 3456"')}
        <div class="co-two">${U.field('Expiry', 'cardExpiry', '', 'text', 'inputmode="numeric" autocomplete="cc-exp" maxlength="5" placeholder="MM/YY"')}${U.field('CVC', 'cardCvc', '', 'text', 'inputmode="numeric" autocomplete="cc-csc" maxlength="4" placeholder="123"')}</div></div>
      <div class="co-summary"><div class="row between"><span class="muted">${esc(item.name)} × <span id="co-months">1 month</span></span><span id="co-sub">${money(item.price)}</span></div>
        <div class="row between co-total"><b>Total due today</b><b id="co-total">${money(item.price)}</b></div></div>
      <p id="co-error" class="co-error" role="alert" hidden></p>
      <button class="btn co-pay" id="co-pay">🔒 Pay <span id="co-pay-amt">${money(item.price)}</span></button>
      <p class="small muted center" style="margin:12px 0 0">Your card details are never stored. By paying you agree to the membership terms.</p>
    </form></div><div id="co-result" aria-live="polite"></div></div>`;
  };
  V.checkout = key => mem.PLANS[key] && mem.PLANS[key].price ? V.checkoutForm('b2c', key, mem.PLANS[key]) : V.membership();

  /* Keeps the summary and visible payment fields in step with the choices. */
  V.checkoutUpdate = form => {
    const fd = new FormData(form), months = Number(fd.get('months')) || 1, method = fd.get('method'), total = U.money(form.dataset.price * months);
    U.$('#co-months').textContent = months === 1 ? '1 month' : months + ' months';
    ['#co-sub', '#co-total', '#co-pay-amt'].forEach(sel => U.$(sel).textContent = total);
    const card = method === 'Debit/Credit Card';
    U.$('#co-card').hidden = !card; U.$('#co-wallet').hidden = card;
    U.$('[data-wallet-name]').textContent = card ? '' : method;
  };
  /* Formats card number and expiry while typing. */
  V.checkoutInput = (form, t) => {
    if (t.name === 'cardNumber') t.value = t.value.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim();
    else if (t.name === 'cardExpiry') { const v = t.value.replace(/\D/g, '').slice(0, 4); t.value = v.length > 2 ? v.slice(0, 2) + '/' + v.slice(2) : v; }
    else if (t.name === 'cardCvc' || t.name === 'wallet') t.value = t.value.replace(/\D/g, '');
    if (t.name === 'months' || t.name === 'method') V.checkoutUpdate(form);
  };
  const luhn = num => num.split('').reverse().reduce((a, c, i) => { let n = +c; if (i % 2) { n *= 2; if (n > 9) n -= 9; } return a + n; }, 0) % 10 === 0;
  const checkoutProblem = d => {
    if (d.get('method') !== 'Debit/Credit Card') return /^01\d{9}$/.test(d.get('wallet') || '') ? '' : 'Enter your 11-digit mobile wallet number, for example 01712345678.';
    const num = (d.get('cardNumber') || '').replace(/\s/g, ''), exp = (d.get('cardExpiry') || '').match(/^(\d{2})\/(\d{2})$/), cvc = d.get('cardCvc') || '';
    if (!(d.get('cardName') || '').trim()) return 'Enter the name on the card.';
    if (!/^\d{13,19}$/.test(num) || !luhn(num)) return 'Check the card number.';
    if (!exp || +exp[1] < 1 || +exp[1] > 12) return 'Enter the expiry date as MM/YY.';
    const now = new Date(), y = 2000 + +exp[2];
    if (y < now.getFullYear() || (y === now.getFullYear() && +exp[1] < now.getMonth() + 1)) return 'This card has expired.';
    return /^\d{3,4}$/.test(cvc) ? '' : 'Enter the 3 or 4 digit security code.';
  };
  SM.forms.checkout = (form, d) => {
    const { kind, key } = form.dataset, err = U.$('#co-error'), btn = U.$('#co-pay');
    const problem = checkoutProblem(d);
    err.hidden = !problem; err.textContent = problem;
    if (problem) return;
    const args = { months: Number(d.get('months')), method: d.get('method'), success: true };
    btn.disabled = true; btn.textContent = 'Processing payment…';
    setTimeout(() => {
      if (!document.contains(form)) return;
      try {
        const sub = kind === 'b2b' ? SM.market.checkout(Object.assign({ pkg: key }, args)) : mem.checkout(Object.assign({ plan: key }, args));
        const name = kind === 'b2b' ? SM.market.PACKAGES[key].name : mem.PLANS[key].name;
        U.toast('Payment successful.');
        SM.renderNav();
        U.$('#co-box').hidden = true;
        U.$('#co-result').innerHTML = `<div class="card co-card co-done"><div class="co-tick" aria-hidden="true">✓</div><h2>Payment successful</h2><p class="muted">Thank you. Your ${kind === 'b2b' ? 'package' : 'membership'} is now active.</p>
          <dl class="co-receipt"><div><dt>Plan</dt><dd>${esc(name)} × ${sub.months} mo</dd></div><div><dt>Amount paid</dt><dd>${money(sub.amount)}</dd></div><div><dt>Method</dt><dd>${esc(sub.method)}</dd></div>
          <div><dt>Valid until</dt><dd>${date(sub.expiry)}</dd></div><div><dt>Receipt no.</dt><dd>${esc(sub.id)}</dd></div></dl>
          <a class="btn" href="#/${kind === 'b2b' ? 'agency' : 'matches'}">Continue</a></div>`;
      } catch (e) { btn.disabled = false; btn.innerHTML = '🔒 Pay ' + U.$('#co-total').textContent; err.hidden = false; err.textContent = e.message; }
    }, 900);
  };

  /* ---------- Consultant directory ---------- */
  SM.dir = { degree: [], region: [], country: [], status: [] };
  function directory() {
    const f = SM.dir, live = SM.market.liveAds(), adFree = mem.limits().adFree;
    const list = SM.store.get('agencies', []).filter(a => a.verification !== 'Rejected').map(a => {
      const ads = live.filter(x => x.agencyId === a.id);
      const uniq = k => [...new Set(ads.flatMap(x => x[k]))];
      const pkg = SM.market.pkg(a.id);
      return { a, ads, degrees: uniq('degrees'), regions: ads.some(x => !x.regions.length) ? SM.REGIONS : uniq('regions'), countries: uniq('countries'), rank: pkg ? pkg.rank : 0 };
    }).filter(x => (!f.degree.length || f.degree.some(v => x.degrees.includes(v))) && (!f.region.length || f.region.some(v => x.regions.includes(v))) &&
      (!f.country.length || f.country.some(v => x.countries.includes(v))) && (!f.status.length || f.status.includes(x.a.verification)))
      .sort((a, b) => adFree ? a.a.name.localeCompare(b.a.name) : b.rank - a.rank);
    return `<p class="muted">${list.length} consultant(s)</p><div class="grid">${list.map(x => `<article class="card">
      <div class="row">${U.logo({}, x.a.name)}<div><b>${esc(x.a.name)}</b><br>${U.verified(x.a)} ${x.rank === 3 && !adFree ? '<span class="badge sp">Sponsored · Featured</span>' : ''}</div></div>
      <p class="small" style="margin-top:10px"><b>Services:</b> ${esc(x.a.services.join(', '))}<br><b>Degrees:</b> ${esc(x.degrees.join(', ') || 'No active listing')}<br><b>Destinations:</b> ${esc(x.countries.join(', ') || '—')}<br><b>Office:</b> ${esc(x.a.address)}</p>
      <button class="btn sm" data-action="contact" data-agency="${x.a.id}">Contact Agency</button></article>`).join('') || '<p>No consultants match these filters.</p>'}</div>`;
  }
  V.updateDirectory = form => { const d = new FormData(form); Object.keys(SM.dir).forEach(k => SM.dir[k] = d.getAll(k)); U.$('#dir-out').innerHTML = directory(); };
  V.consultants = () => `<h1>Explore Education Consultants</h1><p class="muted">Listings are advertisements, not endorsements. A badge does not guarantee service quality.</p><div class="split"><form class="card" data-directory>
      ${U.group('Degree Level', 'degree', SM.DEGREES, SM.dir.degree)}${U.group('Region', 'region', SM.REGIONS, SM.dir.region)}${U.group('Country', 'country', SM.ALL_COUNTRY_FILTERS, SM.dir.country)}
      ${U.group('Verification Status', 'status', [['Approved', 'Verified Partner'], ['Pending', 'Pending Verification']], SM.dir.status)}</form><div id="dir-out">${directory()}</div></div>`;
})(window.SM);
