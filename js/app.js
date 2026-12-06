/* Router with role guards, navigation, and delegated event handling. */
(function (SM) {
  const U = SM.ui, V = SM.views, { esc, $ } = U;
  SM.store.seed();
  SM.HOME = { student: 'dashboard', agency: 'agency', admin: 'admin' };

  /* pattern: [view, allowed roles]; '*' = everyone */
  const ROUTES = {
    '': ['home', '*'], explore: ['explore', '*'], 'scholarship/:': ['details', '*'], how: ['how', '*'], plans: ['plans', '*'], about: ['about', '*'],
    login: ['login', 'public'], signup: ['signup', 'public'], 'signup/:': ['signup', 'public'],
    dashboard: ['dashboard', 'student'], profile: ['profile', 'student'], matches: ['matches', 'student'], saved: ['saved', 'student'], advisor: ['advisor', 'student'], 'advisor/:': ['advisor', 'student'],
    membership: ['membership', 'student'], 'checkout/:': ['checkout', 'student'], consultants: ['consultants', 'student'], prep: ['prep', 'student'], 'prep/:': ['prep', 'student'],
    agency: ['agency', 'agency'], 'agency/create': ['adForm', 'agency'], 'agency/create/:': ['adForm', 'agency'], 'agency/campaigns': ['campaigns', 'agency'], 'agency/plans': ['agencyPlans', 'agency'],
    'agency/checkout/:': ['agencyCheckout', 'agency'], 'agency/leads': ['leads', 'agency'], 'agency/profile': ['agencyProfile', 'agency'],
    admin: ['admin', 'admin'], 'admin/students': ['adminStudents', 'admin'], 'admin/agencies': ['adminAgencies', 'admin'], 'admin/ads': ['adminAds', 'admin']
  };
  const NAV = {
    public: [['', 'Home'], ['explore', 'Explore Scholarships'], ['how', 'How It Works'], ['plans', 'Membership Plans'], ['about', 'About'], ['login', 'Login'], ['signup', 'Sign Up']],
    student: [['dashboard', 'Dashboard'], ['profile', 'My Profile'], ['explore', 'Find Scholarships'], ['matches', 'Match Results'], ['saved', 'Saved Scholarships'], ['advisor', 'AI Advisor'], ['membership', 'Membership']],
    agency: [['agency', 'Agency Dashboard'], ['agency/create', 'Create Advertisement'], ['agency/campaigns', 'Advertisement Campaigns'], ['agency/plans', 'Subscription Plans'], ['agency/leads', 'Leads / Enquiries'], ['agency/profile', 'Agency Profile']],
    admin: [['admin', 'Admin Overview & Revenue'], ['admin/students', 'Manage Students'], ['admin/agencies', 'Manage Agencies'], ['admin/ads', 'Ad Approvals']]
  };

  const path = () => location.hash.replace(/^#\/?/, '').replace(/\/$/, '');
  SM.go = to => { U.closeModal(); if (path() === to) SM.render(); else location.hash = '#/' + to; };

  SM.renderNav = function () {
    const role = SM.auth.role(), cur = path();
    $('#nav').innerHTML = `<nav class="navbar glass" aria-label="Main"><a class="brand" href="#/${SM.HOME[role] || ''}"><img class="brand-logo" src="assets/brand/logo-mark.png" alt="" width="67" height="36">ScholarMatch AI</a>
      ${role === 'student' ? `<span class="badge sp">${SM.membership.plan().name}</span>` : ''}
      <button class="btn sm alt burger" data-action="menu" aria-expanded="false">☰ Menu</button>
      <ul class="links">${NAV[role].map(([r, l]) => `<li><a href="#/${r}" ${r === 'login' || r === 'signup' ? `class="nav-${r}"` : ''} ${cur === r ? 'aria-current="page"' : ''}>${l}</a></li>`).join('')}${role !== 'public' ? '<li><button class="nav-logout" data-action="logout">Logout</button></li>' : ''}</ul></nav>`;
  };

  SM.render = function (keepScroll) {
    const p = path(), parts = p.split('/');
    let route = ROUTES[p], param;
    if (!route) { param = parts[parts.length - 1]; route = ROUTES[parts.slice(0, -1).concat(':').join('/')]; }
    if (!route) { location.replace('#/'); return; }
    const [view, need] = route, role = SM.auth.role();
    if (need !== '*' && need !== role) {
      U.toast(role === 'public' ? 'Please log in to continue.' : 'That page is not available for your account.', 'info');
      location.replace('#/' + (role === 'public' ? 'login' : SM.HOME[role])); return;
    }
    const y = window.scrollY;
    SM.renderNav();
    if ((view === 'login' || view === 'signup') && V.authSwap(view, param)) return; /* keep the auth shell mounted so the panels can slide */
    $('#main').innerHTML = V[view](param);
    window.scrollTo(0, keepScroll ? y : 0);
    const chat = $('#chat'); if (chat) chat.scrollTop = chat.scrollHeight;
    if (view === 'home') V.initSlider();
    if (view === 'matches') setTimeout(() => { if (path() === 'matches') V.maybePopup(); }, 700);
  };

  /* ---------- Actions ---------- */
  const A = SM.actions;
  const needStudent = () => {
    if (SM.auth.role() === 'student') return true;
    U.toast('Log in with a student account to use this.', 'info');
    if (SM.auth.role() === 'public') SM.go('login');
    return false;
  };
  const guard = fn => { try { fn(); } catch (e) { U.toast(e.message, 'error'); } };

  A.close = () => U.closeModal();
  A.menu = el => { const open = $('.links').classList.toggle('open'); el.setAttribute('aria-expanded', open); };
  A.logout = () => { SM.auth.logout(); SM.compare = []; U.toast('Logged out.'); SM.go(''); };
  A.reset = () => { if (confirm('Erase all demo data in this browser?')) { SM.store.reset(); SM.store.seed(); U.toast('Demo data reset.'); SM.go(''); } };
  A.skip = () => $('#main').focus();
  A.upgrade = el => {
    const why = { scores: 'Unlock your remaining scholarship match scores with ScholarMatch AI Plus.', compare: 'Side-by-side comparison starts with Plus.', saved: 'Saving scholarships is locked on the Free plan. Plus lets you save up to 5, and Premium removes the limit.', 'saved-limit': 'You have reached the 5 saved scholarships included with Plus. Upgrade to Premium for unlimited saves.', ai: 'You have used your AI Advisor messages for this month.', prep: 'Application prep tools start with Plus.', prep2: 'Document review and readiness check are Premium features.' }[el.dataset.reason] || '';
    const plans = Object.values(SM.membership.PLANS).filter(p => p.rank > SM.membership.plan().rank);
    U.modal(`<h2>🔒 Upgrade your membership</h2><p>${why}</p><div class="grid k">${plans.map(p => `<div class="card plan ${p.key === 'plus' ? 'hot' : ''}"><h3>${p.name}</h3><span class="badge sp">${p.tag}</span><div class="price">${U.money(p.price)}<span class="small muted">/mo</span></div><a class="btn" href="#/checkout/${p.key}" data-action="close">Choose ${p.name}</a></div>`).join('') || '<p>You are on the highest plan. The fair-use limit resets next month.</p>'}</div>`, 'Upgrade membership');
  };
  A['go-free'] = () => U.modal(`<h2>Continue with the Free plan?</h2><p>Your profile, saved scholarships and history stay exactly as they are. Free includes scholarship browsing, your top 3 match scores and a small monthly AI Advisor allowance.</p>
    <p class="small muted">Plus or Premium features, such as every match score, saving scholarships, comparison and application prep tools, will be locked. Switching ends your paid plan immediately and this prototype issues no refund. You can upgrade again at any time.</p>
    <div class="row"><button class="btn" data-action="go-free-confirm">Switch to Free</button><button class="btn alt" data-action="close">Keep my plan</button></div>`, 'Switch to Free plan');
  A['go-free-confirm'] = () => guard(() => { SM.membership.downgrade(); U.closeModal(); SM.renderNav(); U.toast('You are now on the Free plan.'); SM.render(true); });
  A.save = el => {
    if (!needStudent()) return;
    const res = SM.students.toggleSave(el.dataset.id);
    if (res === 'locked') return A.upgrade({ dataset: { reason: 'saved' } });
    if (res === 'limit') return A.upgrade({ dataset: { reason: 'saved-limit' } });
    U.toast(res === 'saved' ? 'Scholarship saved.' : 'Removed from saved.');
    SM.render(true);
  };
  A.breakdown = el => {
    if (!needStudent()) return;
    const id = el.dataset.id, s = SM.students.scholarship(id), r = SM.membership.resultFor(id);
    if (!r && SM.students.isOffDegree(id)) return U.toast('This scholarship is not offered at your chosen degree level, so it is not in your matches.', 'info');
    if (!r) { U.toast('Complete your profile first.', 'info'); return SM.go('profile'); }
    if (r.locked) return A.upgrade({ dataset: { reason: 'scores' } });
    U.modal(`<h2>${esc(s.name)}</h2><div class="row"><span class="score">${r.score}%</span><span class="badge">${r.classification}</span>${U.statusBadge(r.status)}</div><p class="small muted">Estimated compatibility assessment, not a decision or guarantee.</p>
      ${Object.entries(r.categories).map(([k, v]) => `<div class="row between small"><span>${SM.scoring.LABELS[k]} (${SM.scoring.WEIGHTS[k]}%)</span><b>${v}/100</b></div><div class="bar" style="margin-bottom:10px"><i style="width:${v}%"></i></div>`).join('')}
      ${U.checkList(r.checks)}<h4 style="margin-top:14px">Profile improvement tips</h4><ul>${r.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="row"><a class="btn" href="#/scholarship/${id}" data-action="close">View Details</a><a class="btn gold" href="#/advisor/${id}" data-action="close">Ask AI Advisor</a></div>`, 'Eligibility breakdown');
  };
  A.check = el => { if (needStudent()) { A.breakdown(el); const r = SM.membership.resultFor(el.dataset.id); if (r && !r.locked) U.toast('Eligibility calculated.'); } };
  A['ask-about'] = el => { if (needStudent()) SM.go('advisor/' + el.dataset.id); };
  A.prompt = el => V.send(el.dataset.text, el.dataset.id);
  A['clear-chat'] = () => guard(() => { SM.advisor.clear(); U.toast('Chat cleared. Usage count is unchanged.'); SM.render(true); });
  A.browse = el => {
    SM.filters = { degree: el.dataset.degree ? [el.dataset.degree] : [], region: [], country: el.dataset.country ? [el.dataset.country] : [], funding: [] };
    SM.go('explore');
  };
  A['clear-filters'] = () => { SM.filters = { degree: [], region: [], country: [], funding: [] }; SM.render(true); };
  A['ad-more'] = el => {
    const ad = SM.store.get('ads', []).find(a => a.id === el.dataset.id), ag = SM.market.agency(ad.agencyId);
    SM.market.track(ad.id, 'clicks');
    U.modal(`${U.adBody(ad, ag)}<p>${esc(ad.detail)}</p><p class="small muted">Advertisement. Check an agency yourself before paying for any service.</p><button class="btn" data-action="contact" data-agency="${ag.id}" data-ad="${ad.id}">Contact Agency</button>`, 'Consultancy advertisement');
  };
  A.contact = el => {
    if (!needStudent()) return;
    const ag = SM.market.agency(el.dataset.agency), u = SM.auth.user();
    U.modal(`<h2>Contact ${esc(ag.name)}</h2><p class="small">Sending shares your name (${esc(u.name)}), email (${esc(u.email)}) and this message with the agency. Your profile is not shared.</p>
      <form data-form="enquiry" data-agency="${ag.id}" data-ad="${esc(el.dataset.ad || '')}">${U.area('Message', 'message', 'I would like to know more about your services.')}<button class="btn">Send enquiry</button></form>`, 'Contact agency');
  };
  SM.forms.enquiry = (form, d) => guard(() => { SM.market.enquire(form.dataset.agency, form.dataset.ad, d.get('message')); U.closeModal(); U.toast('Enquiry sent to the agency.'); });
  A.pause = el => guard(() => { SM.market.togglePause(el.dataset.id); U.toast('Campaign updated.'); SM.render(true); });
  A['delete-ad'] = el => { if (confirm('Delete this advertisement?')) guard(() => { SM.market.deleteAd(el.dataset.id); U.toast('Advertisement deleted.'); SM.render(true); }); };
  A.contacted = el => guard(() => { SM.market.setEnquiryStatus(el.dataset.id, 'Contacted'); U.toast('Enquiry updated.'); SM.render(true); });
  A['agency-review'] = el => guard(() => { SM.market.reviewAgency(el.dataset.id, el.dataset.decision); U.toast('Agency ' + el.dataset.decision.toLowerCase() + '.'); SM.render(true); });
  A['ad-review'] = el => guard(() => { SM.market.reviewAd(el.dataset.id, el.dataset.decision); U.toast('Advertisement ' + el.dataset.decision.toLowerCase() + '.'); SM.render(true); });
  A['admin-pause'] = el => guard(() => { SM.market.adminPause(el.dataset.id); U.toast('Placement updated.'); SM.render(true); });
  A['admin-remove'] = el => { if (confirm('Remove this advertisement?')) guard(() => { SM.market.adminRemove(el.dataset.id); U.toast('Advertisement removed.'); SM.render(true); }); };

  /* ---------- Delegated events ---------- */
  document.addEventListener('click', e => {
    if (e.target.matches('[data-overlay]')) return U.closeModal();
    const el = e.target.closest('[data-action]');
    if (!el) return;
    if (el.dataset.action === 'skip') e.preventDefault();
    if (el.dataset.action === 'close' && el.tagName === 'A') return setTimeout(U.closeModal); /* let the link navigate first */
    if (A[el.dataset.action]) A[el.dataset.action](el);
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('form');
    e.preventDefault();
    if (f.dataset.form) SM.forms[f.dataset.form](f, new FormData(f), e.submitter);
  });
  function live(e) {
    const t = e.target, f = t.form;
    if (!f) return;
    if (f.hasAttribute('data-preview')) V.updatePreview(f);
    else if (f.hasAttribute('data-explore')) V.updateExplore(f);
    else if (f.hasAttribute('data-directory')) V.updateDirectory(f);
    else if (f.hasAttribute('data-checkout')) V.checkoutInput(f, t);
    else if (f.hasAttribute('data-profile')) V.profileChanged(f, t);
    else if (f.hasAttribute('data-ad') && t.type !== 'file') V.updateAdPreview(f);
  }
  document.addEventListener('input', live);
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.compare) return V.compareToggle(t);
    if (t.dataset.check) return V.checkItem(t);
    if (t.hasAttribute('data-prep-pick')) return SM.go('prep/' + t.value);
    if (t.hasAttribute('data-logo')) return V.loadLogo(t);
    live(e);
  });
  document.addEventListener('keydown', e => {
    const box = $('#modal-root .modal');
    if (!box) return;
    if (e.key === 'Escape') return U.closeModal();
    if (e.key !== 'Tab') return;
    const items = [...box.querySelectorAll('a[href],button:not(:disabled),input,select,textarea')];
    const first = items[0], last = items[items.length - 1];
    if (!box.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  window.addEventListener('hashchange', () => { U.closeModal(); SM.render(); $('#main').focus({ preventScroll: true }); });

  $('#footer').innerHTML = '<p class="footer-brand"><img src="assets/brand/logo-mark.png" alt="" width="56" height="30"><b>ScholarMatch AI</b> · Discover Opportunities. Match Your Potential. Shape Your Future.</p><p><a href="#/about">About</a> · <a href="#/how">How It Works</a> · <a href="#/explore">Scholarships</a></p><p>Prototype with a simulated advisor and analytics. Match scores are estimates. No guarantee of admission, funding or agency service quality.</p>';
  SM.render();
})(window.SM);
