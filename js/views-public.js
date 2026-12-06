/* Public pages: home, explore, details, how it works, plans, about, auth. */
(function (SM) {
  const U = SM.ui, { esc, money } = U, V = SM.views, $ = U.$ || (sel => document.querySelector(sel));
  const STEPS = [['Create Profile', 'Share your academics, goals and preferences.'], ['Discover Scholarships', 'Filter scholarships by degree, region, country and funding.'], ['Check Eligibility', 'See estimated match scores and mandatory checks.'], ['Prepare Application', 'Work through documents with prep tools.']];
  const stepsHtml = () => `<div class="grid k">${STEPS.map((s, i) => `<div class="card step"><b>${i + 1}</b><h3>${s[0]}</h3><p class="small muted">${s[1]}</p></div>`).join('')}</div>`;

  const planCards = () => {
    const role = SM.auth.role(), current = role === 'student' ? SM.membership.plan().key : '';
    const bullets = i => SM.membership.FEATURES.map(f => `<li><b>${f[0]}:</b> ${f[i]}</li>`).join('');
    return `<div class="grid three">${Object.values(SM.membership.PLANS).map((p, i) => `<div class="card plan ${p.key === 'plus' ? 'hot' : ''}">
      <div class="row between"><h3>${p.name}</h3>${p.tag ? `<span class="badge sp">${p.tag}</span>` : ''}</div>
      <div><span class="price">${money(p.price)}</span>${p.price ? '<span class="muted">/mo</span>' : ''}</div><ul>${bullets(i + 1)}</ul>
      ${current === p.key ? '<span class="badge ok">Your current plan</span>' : ''}
      ${!p.price && role === 'student' ? (current === 'free' ? '' : `<p class="small muted">Keep exploring with the essentials. You can upgrade again whenever you are ready.</p><button class="btn alt" data-action="go-free">Continue with Free</button>`) : ''}
      ${p.price ? (role === 'student' ? `<a class="btn" href="#/checkout/${p.key}">${current === p.key ? 'Extend' : 'Choose'} ${p.name}</a>` : role === 'public' ? `<a class="btn" href="#/signup">Sign up to choose ${p.name}</a>` : '') : (role === 'public' ? '<a class="btn alt" href="#/signup">Start free</a>' : '')}
    </div>`).join('')}</div>`;
  };
  V.planCards = planCards;

  /* Home slider: drop real photos into assets/slides/ and list them here. */
  const SLIDES = [
    ['graduation', '', 'Scholarships that cover tuition, living costs and flights.'],
    ['globe', '', 'Asia, Europe, North America and Oceania in one place.'],
    ['campus', '', 'Compare leading universities and their funding.'],
    ['research', '', 'Doctoral and Master\'s opportunities for curious minds.'],
    ['library', '', 'Checklists, roadmaps and document feedback.'],
    ['city', '', 'Connect with consultancies who know your path.']
  ];
  const slider = () => `<div class="slider" data-slider aria-roledescription="carousel" aria-label="Study abroad highlights">
    <div class="slides">${SLIDES.map((x, i) => `<figure class="slide" data-i="${i}" aria-label="${i + 1} of ${SLIDES.length}"><img src="assets/slides/${x[0]}.jpg" alt="${esc(x[1])}" draggable="false" ${i > 1 ? 'loading="lazy"' : ''}>
      <figcaption><b>${esc(x[1])}</b><span>${esc(x[2])}</span></figcaption></figure>`).join('')}</div>
    <button class="sl-btn prev" data-action="slide-prev" aria-label="Previous slide">‹</button><button class="sl-btn next" data-action="slide-next" aria-label="Next slide">›</button>
    <div class="dots">${SLIDES.map((x, i) => `<button data-action="slide-go" data-i="${i}" aria-label="Go to slide ${i + 1}"></button>`).join('')}</div></div>`;

  /* Auto-advancing slider: centre slide in full, neighbours partly visible. */
  V.initSlider = () => {
    const root = document.querySelector('[data-slider]');
    if (!root) return;
    const slides = [...root.querySelectorAll('.slide')], dots = [...root.querySelectorAll('.dots button')], n = slides.length;
    let cur = 0, timer = null, hover = false;
    const place = () => {
      slides.forEach((el, i) => {
        let d = ((i - cur) % n + n) % n; if (d > n / 2) d -= n;
        el.dataset.pos = d === 0 ? 'c' : d === -1 ? 'l' : d === 1 ? 'r' : d < 0 ? 'hl' : 'hr';
        el.setAttribute('aria-hidden', d === 0 ? 'false' : 'true');
      });
      dots.forEach((b, i) => b.setAttribute('aria-current', i === cur ? 'true' : 'false'));
    };
    const go = i => { cur = (i + n) % n; place(); };
    const start = () => { stop(); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) timer = setInterval(() => { if (!document.contains(root)) return stop(); if (!hover) go(cur + 1); }, 1500); };
    const stop = () => { clearInterval(timer); timer = null; };
    root._go = go; root._restart = start;
    root.addEventListener('mouseenter', () => hover = true); root.addEventListener('mouseleave', () => hover = false);
    root.addEventListener('focusin', () => hover = true); root.addEventListener('focusout', () => hover = false);
    let x0 = null;
    root.addEventListener('pointerdown', e => { x0 = e.clientX; });
    root.addEventListener('pointerup', e => { if (x0 != null && Math.abs(e.clientX - x0) > 40) { go(cur + (e.clientX < x0 ? 1 : -1)); start(); } x0 = null; });
    slides.forEach((el, i) => el.addEventListener('click', () => { if (i !== cur) { go(i); start(); } }));
    place(); start();
  };
  SM.actions['slide-prev'] = el => { const r = el.closest('[data-slider]'); r._go(Number(r.querySelector('.slide[data-pos=c]').dataset.i) - 1); r._restart(); };
  SM.actions['slide-next'] = el => { const r = el.closest('[data-slider]'); r._go(Number(r.querySelector('.slide[data-pos=c]').dataset.i) + 1); r._restart(); };
  SM.actions['slide-go'] = el => { const r = el.closest('[data-slider]'); r._go(Number(el.dataset.i)); r._restart(); };

  const DEGREE_BLURB = { "Bachelor's": 'Undergraduate funding for school leavers.', "Master's": 'Postgraduate awards for graduates and professionals.', PhD: 'Doctoral fellowships and funded research roles.' };
  V.home = () => {
    const partners = SM.store.get('agencies', []).filter(a => a.verification === 'Approved');
    const featured = ['s02', 's16', 's24'].map(SM.students.scholarship);
    const student = SM.auth.role() === 'student';
    return `<section class="hero">
      <span class="badge">Discover Opportunities. Match Your Potential. Shape Your Future.</span>
      <h1 style="margin-top:16px">Find the Right Scholarship. Build Your Future.</h1>
      <p>Scholarship discovery and eligibility estimates for students in Bangladesh planning a Bachelor's, Master's or PhD abroad.</p>
      <div class="row"><a class="btn" href="#/${student ? 'dashboard' : 'signup'}">Get Started</a><a class="btn alt" href="#/explore">Explore Scholarships</a></div>
      <ul class="trust"><li>Unlimited scholarship discovery</li><li>Personalised eligibility insights</li><li>Trusted consultancy network</li></ul>
    </section>
    <section class="section"><h2>Choose your degree level</h2><div class="grid three">${SM.DEGREES.map(d => `<div class="card"><h3>${d} Scholarships</h3><p class="muted">${DEGREE_BLURB[d]}</p><button class="btn sm" data-action="browse" data-degree="${esc(d)}">Browse ${d}</button></div>`).join('')}</div></section>
    <section class="section"><h2>How It Works</h2>${stepsHtml()}</section>
    <section class="section"><h2>Study abroad, made clearer</h2>${slider()}</section>
    <section class="section"><h2>Featured Scholarships</h2><div class="grid">${featured.map(U.scholarshipCardClassic).join('')}</div></section>
    <section class="section"><h2>Popular Study Destinations</h2><div class="row">${['Japan', 'South Korea', 'China', 'United Kingdom', 'Germany', 'USA', 'Canada', 'Australia'].map(c => `<button class="btn alt" data-action="browse" data-country="${c}">${c}</button>`).join('')}</div></section>
    <section class="section"><h2>Why ScholarMatch AI</h2><div class="grid three">
      <div class="card"><h3>Honest eligibility</h3><p class="small">Mandatory nationality, age, CGPA, degree and work checks are shown separately from the score.</p></div>
      <div class="card"><h3>Built for Bangladesh</h3><p class="small">Local pricing in ৳ and familiar payment options: bKash, Nagad, Rocket and card.</p></div>
      <div class="card"><h3>Privacy first</h3><p class="small">Ad matching happens in your browser. Agencies do not see your profile.</p></div></div></section>
    <section class="section"><div class="card cta"><div><h2>Go further with ScholarMatch Membership</h2><p class="muted" style="margin:0">Unlock every match score, side-by-side comparison, an AI advisor and a personalised application roadmap.</p></div>
      <a class="btn" href="#/${student ? 'membership' : 'plans'}">View Membership</a></div></section>
    <section class="section"><h2>Featured Consultancy Partners</h2><p class="small muted">Sample partner agencies shown for demonstration. Paid placements are not endorsements.</p><div class="grid three">${partners.map(a => `<div class="card"><div class="row">${U.logo({}, a.name)}<div><b>${esc(a.name)}</b><br>${U.verified(a)}</div></div><p class="small muted" style="margin-top:10px">${esc(a.services.join(' · '))}</p></div>`).join('')}</div></section>`;
  };

  V.how = () => `<h1>How It Works</h1>${stepsHtml()}<section class="section card"><h2>How the score is calculated</h2><div class="table-wrap"><table><tr><th>Category</th><th>Weight</th></tr>${Object.entries(SM.scoring.WEIGHTS).map(([k, w]) => `<tr><td>${SM.scoring.LABELS[k]}</td><td>${w}%</td></tr>`).join('')}</table></div>
    <p style="margin-top:12px">75–100% is a Strong Match, 50–74% a Potential Match and below 50% a Low Match. Mandatory checks are separate: a high score never overrides a failed requirement. All results are estimates.</p></section>`;
  V.plans = () => `<h1>Membership Plans</h1><p class="muted">Student memberships, priced in Bangladeshi Taka.</p>${planCards()}`;
  V.about = () => `<h1>About ScholarMatch AI</h1><div class="card"><p>ScholarMatch AI is a prototype for discovering international scholarships, estimating eligibility and finding education consultancies, aimed at students in Bangladesh.</p><p>The AI Advisor is a simulated, rule-based assistant. It does not call an external AI service.</p><p>We never guarantee admission, funding or the quality of any agency's service.</p><button class="btn bad sm" data-action="reset">Reset all demo data</button></div>`;

  /* ---------- Explore ---------- */
  SM.filters = { degree: [], region: [], country: [], funding: [] };
  function filtered() {
    const f = SM.filters;
    let list = SM.students.scholarships().filter(s =>
      (!f.degree.length || f.degree.some(d => s.levels.includes(d))) && (!f.region.length || f.region.includes(s.region)) &&
      (!f.country.length || SM.countryTags(s).some(c => f.country.includes(c))) && (!f.funding.length || f.funding.includes(s.fundingType)));
    return list;
  }
  /* Students on a plan with limited match scores see the locked ones blurred at the end, like Match Results. */
  const resultsHtml = () => {
    const l = filtered(), isLocked = s => { const r = SM.auth.role() === 'student' && SM.membership.resultFor(s.id); return !!r && r.locked; };
    const shut = l.filter(isLocked), open = shut.length ? l.filter(s => !isLocked(s)) : l;
    return `<p class="muted" aria-live="polite">${l.length} scholarship(s)</p>${open.length || !shut.length ? `<div class="grid">${open.map(U.scholarshipCard).join('') || '<p>No scholarships match these filters.</p>'}</div>` : ''}${U.lockZone(shut)}`;
  };
  V.updateExplore = form => {
    const d = new FormData(form), f = SM.filters;
    ['degree', 'region', 'country', 'funding'].forEach(k => f[k] = d.getAll(k));
    /* Country list follows the chosen regions; countries outside them are dropped from the selection. */
    const list = SM.countriesFor(f.region, true), wrap = U.$('#country-wrap');
    f.country = f.country.filter(c => list.includes(c));
    if (wrap.dataset.list !== list.join('|')) { wrap.dataset.list = list.join('|'); wrap.innerHTML = U.group('Country', 'country', list, f.country); }
    U.$('#ex-out').innerHTML = resultsHtml();
  };
  V.explore = () => {
    const f = SM.filters, student = SM.auth.role() === 'student';
    return `<h1>${student ? 'Find Scholarships' : 'Explore Scholarships'}</h1><div class="split">
      <form class="card" data-explore>
        ${U.group('Degree level', 'degree', SM.DEGREES, f.degree)}
        ${U.group('Region', 'region', SM.REGIONS, f.region)}
        <div id="country-wrap" data-list="${esc(SM.countriesFor(f.region, true).join('|'))}">${U.group('Country', 'country', SM.countriesFor(f.region, true), f.country)}</div>
        ${U.group('Funding type', 'funding', [['Full', 'Full'], ['Partial', 'Partial']], f.funding)}
        <button type="button" class="btn sm alt" data-action="clear-filters">Clear filters</button>
      </form><div id="ex-out">${resultsHtml()}</div></div>`;
  };

  V.details = id => {
    const s = SM.students.scholarship(id);
    if (!s) return '<h1>Scholarship not found</h1><a href="#/explore">Back to Explore</a>';
    SM.students.view(id);
    const role = SM.auth.role(), saved = SM.students.saved().includes(id);
    const row = (l, v) => `<tr><th scope="row">${l}</th><td>${esc(v)}</td></tr>`;
    return `<a href="#/explore">← Back to scholarships</a>
      <div class="dark" style="margin:14px 0"><span class="badge sp">${esc(s.fundingCoverage)}</span><h1 style="margin-top:10px">${esc(s.name)}</h1><div>${esc(s.country)} · ${esc(s.region)} · ${esc(s.levels.join(' / '))}</div></div>
      <div class="row" style="margin-bottom:16px">
        <button class="btn alt" data-action="save" data-id="${id}">${saved ? '★ Saved' : '☆ Save Scholarship'}</button>
        <button class="btn" data-action="check" data-id="${id}">Check My Eligibility</button>
        <button class="btn gold" data-action="ask-about" data-id="${id}">Ask AI Advisor</button>
        ${role === 'student' ? `<a class="btn alt" href="#/prep/${id}">Application Prep</a>` : ''}
      </div>
      <div class="card">${U.scoreBlock(s)}<h2>Overview</h2><p>${esc(s.description)}</p><div class="table-wrap"><table>
        ${row('Funding coverage', s.fundingCoverage)}${row('Funding type', s.fundingType)}${row('Academic requirements', s.academicRequirements)}${row('Minimum CGPA', s.minCgpa.toFixed(1) + ' / 4.0 (or equivalent)')}${row('Nationality requirements', s.nationalityRequirements)}
        ${row('Age requirements', s.ageRequirements)}${row('Work experience', s.workExperienceRequirements)}${row('English proficiency', s.englishRequirements)}${row('Required documents', s.requiredDocuments)}${row('Important conditions', s.importantConditions)}${SM.students.deadline(id) ? row('Application deadline (2027 intake)', U.dayOnly(SM.students.deadline(id))) : ''}${row('Typical deadline', s.deadline)}
      </table></div><p class="small muted" style="margin:12px 0 0">Requirements are indicative. Always confirm current rules, CGPA cut-offs and deadlines on the official provider page before applying.</p></div>
      ${U.adStrip(2)}`;
  };

  /* ---------- Auth ---------- */
  /* Sliding two-panel layout. Replace the file at assets/auth/auth.gif (or change AUTH_GIF) to swap the animation. */
  const AUTH_GIF = 'assets/auth/auth.gif';

  const loginPane = () => `<h1>Welcome back</h1><p class="muted">Log in to continue your scholarship journey.</p>
    <form data-form="login">${U.field('Email', 'email', '', 'email', 'required autocomplete="username"')}${U.field('Password', 'password', '', 'password', 'required autocomplete="current-password"')}
      <button class="btn" style="width:100%">Login</button>
      <p class="small muted" style="margin:14px 0 0">Demo access: student@demo.com or agency@demo.com, password demo123.</p></form>
    <p class="center" style="margin:14px 0 0">New here? <a href="#/signup">Sign up</a></p>`;

  const signupPane = type => {
    const agency = type === 'agency';
    return `<h1>Create account</h1>
      <div class="row" style="margin-bottom:10px"><a class="btn sm ${agency ? 'alt' : ''}" href="#/signup">Student</a><a class="btn sm ${agency ? '' : 'alt'}" href="#/signup/agency">Education Agency</a></div>
      <p class="small muted">Prototype only: data stays in this browser. Do not use a real password.</p>
      ${agency ? `<form data-form="reg-agency">${U.field('Agency Name', 'name', '')}${U.field('Business Email', 'email', '', 'email')}${U.field('Password', 'password', '', 'password', 'autocomplete="new-password"')}
        ${U.field('Contact Person', 'contactPerson', '')}${U.field('Phone Number', 'phone', '', 'tel')}${U.field('Office Address', 'address', '')}${U.field('Website / Facebook Page', 'website', '')}
        ${U.group('Services Offered', 'services', SM.market.SERVICES, [])}${U.field('Business Registration Info (optional)', 'regInfo', '')}<button class="btn">Create agency account</button></form>`
      : `<form data-form="reg-student"><p><span class="badge">Account Type: Student</span></p>${U.field('Full Name', 'name', '', 'text', 'autocomplete="name"')}${U.field('Email', 'email', '', 'email')}
        ${U.field('Password', 'password', '', 'password', 'autocomplete="new-password"')}${U.field('Confirm Password', 'confirm', '', 'password', 'autocomplete="new-password"')}<button class="btn">Create student account</button></form>`}
      <p class="center" style="margin:14px 0 0">Already registered? <a href="#/login">Log in</a></p>`;
  };

  const authShell = (mode, type) => `<div class="auth" data-mode="${mode}" data-type="${type || 'student'}">
    <div class="auth-tabs" role="tablist" aria-label="Account access"><i class="auth-pill" aria-hidden="true"></i>
      <a href="#/login" role="tab" data-tab="login" aria-selected="${mode === 'login'}">Log in</a><a href="#/signup" role="tab" data-tab="signup" aria-selected="${mode === 'signup'}">Sign up</a></div>
    <div class="auth-card card">
      <aside class="auth-media" aria-hidden="true"><div class="auth-art"><img src="${AUTH_GIF}" alt="" draggable="false"></div>
        <div class="auth-copy"><h2 data-copy="login">Your next scholarship starts here</h2><h2 data-copy="signup">Join and get matched</h2>
          <p data-copy="login">Log in to see saved scholarships, match scores and your AI Advisor.</p><p data-copy="signup">Create a free account to discover scholarships that fit your profile.</p></div></aside>
      <section class="auth-pane" data-pane="login" ${mode === 'login' ? '' : 'inert aria-hidden="true"'}>${loginPane()}</section>
      <section class="auth-pane" data-pane="signup" ${mode === 'signup' ? '' : 'inert aria-hidden="true"'}>${signupPane(type)}</section>
    </div></div>`;

  V.login = () => authShell('login');
  V.signup = type => authShell('signup', type);

  /* Called by the router. If the auth shell is already on screen, only switch its mode so the CSS transition can play. */
  V.authSwap = (view, type) => {
    const a = $('.auth');
    if (!a) return false;
    const mode = view === 'signup' ? 'signup' : 'login', t = type === 'agency' ? 'agency' : 'student';
    if (mode === 'signup' && (a.dataset.type !== t || !a.querySelector('[data-pane=signup] form'))) {
      a.querySelector('[data-pane=signup]').innerHTML = signupPane(t);
      a.dataset.type = t;
    }
    a.dataset.mode = mode;
    a.querySelectorAll('[data-tab]').forEach(l => l.setAttribute('aria-selected', l.dataset.tab === mode));
    a.querySelectorAll('.auth-pane').forEach(p => {
      const on = p.dataset.pane === mode;
      p.toggleAttribute('inert', !on);
      if (on) p.removeAttribute('aria-hidden'); else p.setAttribute('aria-hidden', 'true');
    });
    return true;
  };

  const fail = e => U.toast(e.message, 'error');
  SM.forms.login = (f, d) => { try { const role = SM.auth.login(d.get('email'), d.get('password')); U.toast('Logged in successfully.'); SM.go(SM.HOME[role]); } catch (e) { fail(e); } };
  SM.forms['reg-student'] = (f, d) => { try { SM.auth.registerStudent(Object.fromEntries(d)); U.toast('Account created. Now complete your profile.'); SM.go('profile'); } catch (e) { fail(e); } };
  SM.forms['reg-agency'] = (f, d) => { try { SM.auth.registerAgency(Object.assign(Object.fromEntries(d), { services: d.getAll('services') })); U.toast('Agency registered. Verification is pending admin approval.'); SM.go('agency/plans'); } catch (e) { fail(e); } };
})(window.SM);
