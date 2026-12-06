/* Agency portal. */
(function (SM) {
  const U = SM.ui, { esc, money, date } = U, V = SM.views, mk = SM.market;
  const me = () => SM.auth.user();
  const ctr = (c, i) => i ? (c / i * 100).toFixed(1) + '%' : '0%';
  const banner = () => { const a = me(); return `<p>${U.verified(a)} ${mk.pkg(a.id) ? `<span class="badge">${mk.pkg(a.id).name} package</span>` : '<span class="badge warn">No active package</span> <a href="#/agency/plans">Choose a package</a>'}</p>`; };
  const adState = a => a.status === 'Approved' ? (a.paused ? 'Paused' : mk.isExpired(a) ? 'Expired' : mk.liveAds().some(x => x.id === a.id) ? 'Live' : 'Approved (not serving)') : a.status;

  V.agency = () => {
    const a = me(), ads = mk.adsOf(a.id), sub = mk.activeSub(a.id), p = mk.pkg(a.id);
    const imp = ads.reduce((s, x) => s + x.impressions, 0), clk = ads.reduce((s, x) => s + x.clicks, 0);
    const days = sub ? Math.max(0, Math.ceil((new Date(sub.expiry) - Date.now()) / 864e5)) + ' days' : '—';
    const label = x => x.title.length > 18 ? x.title.slice(0, 17) + '…' : x.title;
    let analytics = '<div class="card"><p>Buy a package to see analytics.</p></div>';
    if (p) {
      analytics = `<div class="two"><div class="card"><h3>Views by ad</h3>${U.chart(ads.map(x => [label(x), x.impressions]))}</div><div class="card"><h3>Clicks by ad</h3>${U.chart(ads.map(x => [label(x), x.clicks]), 'gold')}</div>
        ${p.analytics >= 1 ? `<div class="card"><h3>Campaign CTR (%)</h3>${U.chart(ads.map(x => [label(x), x.impressions ? Math.round(x.clicks / x.impressions * 1000) / 10 : 0]), 'ok')}</div>` : '<div class="card">🔒 Campaign analytics come with Growth and Premium.</div>'}
        ${p.analytics >= 2 ? `<div class="card"><h3>Advanced: views by targeted degree</h3>${U.chart(SM.DEGREES.map(d => [d, ads.filter(x => x.degrees.includes(d)).reduce((s, x) => s + x.impressions, 0)]))}</div>` : '<div class="card">🔒 Advanced analytics come with Premium.</div>'}</div>`;
    }
    return `<h1>Agency Dashboard</h1>${banner()}<div class="grid k">${U.kpi('Total Ads', ads.length)}${U.kpi('Active Campaigns', mk.liveAds().filter(x => x.agencyId === a.id).length)}${U.kpi('Impressions', imp)}${U.kpi('Clicks', clk)}${U.kpi('CTR', ctr(clk, imp))}${U.kpi('Enquiries', mk.enquiriesOf(a.id).length)}${U.kpi('Remaining Duration', days)}</div>
      <section class="section"><h2>Analytics <span class="badge">Sample data</span></h2>${analytics}</section>`;
  };

  V.agencyPlans = () => {
    const cur = mk.activeSub(me().id);
    const history = SM.store.get('agencySubs', []).filter(s => s.agencyId === me().id).reverse();
    return `<h1>Subscription Plans</h1>${banner()}<div class="grid three">${Object.values(mk.PACKAGES).map(p => `<div class="card plan ${p.key === 'growth' ? 'hot' : ''}"><h3>${p.name}</h3><div><span class="price">${money(p.price)}</span><span class="muted">/mo</span></div><ul>${p.features.map(f => `<li>${f}</li>`).join('')}</ul>${cur && cur.pkg === p.key ? '<span class="badge ok">Current package</span>' : ''}<a class="btn" href="#/agency/checkout/${p.key}">${cur && cur.pkg === p.key ? 'Extend' : 'Buy'} ${p.name}</a></div>`).join('')}</div>
      <section class="section"><h2>Billing history</h2>${history.length ? `<div class="table-wrap"><table><tr><th>Package</th><th>Duration</th><th>Amount</th><th>Status</th><th>Expiry</th></tr>${history.map(s => `<tr><td>${mk.PACKAGES[s.pkg].name}</td><td>${s.months} mo</td><td>${money(s.amount)}</td><td>${U.statusBadge(s.status)}</td><td>${date(s.expiry)}</td></tr>`).join('')}</table></div>` : '<p class="muted">No purchases yet.</p>'}</section>`;
  };
  V.agencyCheckout = key => mk.PACKAGES[key] ? V.checkoutForm('b2b', key, mk.PACKAGES[key]) : V.agencyPlans();

  let logoData = '';
  function readAd(form) {
    const d = new FormData(form), p = mk.pkg(me().id);
    const t = k => (d.get(k) || '').toString().trim();
    return { title: t('title'), short: t('short'), detail: t('detail'), contact: t('contact'), months: Number(d.get('months')), pkg: p ? p.key : d.get('pkg') || 'basic',
      services: d.getAll('services'), degrees: d.getAll('degrees'), regions: d.getAll('regions'), countries: d.getAll('countries'), logo: logoData };
  }
  const preview = ad => U.adBody(Object.assign({}, ad, { title: ad.title || 'Your ad title', short: ad.short || 'Short description appears here.', contact: ad.contact || 'Contact details' }), me());
  V.updateAdPreview = form => { U.$('#ad-preview').innerHTML = preview(readAd(form)); };
  V.loadLogo = input => {
    const f = input.files[0];
    if (!f) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type) || f.size > 150 * 1024) { input.value = ''; return U.toast('Use a PNG, JPG, WebP or GIF up to 150 KB.', 'error'); }
    const r = new FileReader();
    r.onload = () => { logoData = r.result; V.updateAdPreview(input.form); U.toast('Logo added.'); };
    r.readAsDataURL(f);
  };

  V.adForm = id => {
    const a = me(), ad = (id && mk.adsOf(a.id).find(x => x.id === id)) || { title: '', short: '', detail: '', contact: a.phone, months: 1, pkg: 'basic', services: [], degrees: [], regions: [], countries: [], logo: '' };
    logoData = ad.logo || '';
    const p = mk.pkg(a.id);
    return `<h1>${id ? 'Edit' : 'Create'} Advertisement</h1>${banner()}<div class="two">
      <form class="card" data-form="ad" data-ad data-id="${esc(id || '')}">
        ${U.field('Title', 'title', ad.title, 'text', 'maxlength="80"')}
        <label class="f">Logo / Image (optional, max 150 KB)<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-logo></label>
        ${U.area('Short Description', 'short', ad.short, 'maxlength="160"')}${U.area('Detailed Description', 'detail', ad.detail, 'maxlength="900"')}${U.field('Contact Info', 'contact', ad.contact)}
        ${U.group('Service Categories', 'services', mk.SERVICES, ad.services)}${U.group('Target Degree Levels', 'degrees', SM.DEGREES, ad.degrees)}
        ${p && !p.regional ? '<p class="small muted">Regional targeting is available on Growth and Premium. Basic ads reach all regions.</p>' : U.group('Target Regions', 'regions', SM.REGIONS, ad.regions) + U.group('Target Countries', 'countries', SM.ALL_COUNTRY_FILTERS, ad.countries)}
        ${U.select('Campaign Duration', 'months', [[1, '1 month'], [3, '3 months'], [6, '6 months'], [12, '12 months']], ad.months)}
        ${p ? `<p>Package: <b>${p.name}</b> (${mk.slotsUsed(a.id)} of ${p.ads} slots used)</p>` : U.group('Package', 'pkg', Object.values(mk.PACKAGES).map(x => [x.key, `${x.name} ${money(x.price)}/mo`]), ad.pkg, { type: 'radio' })}
        <button class="btn">Submit for Review</button></form>
      <div><h2>Live preview</h2><div class="card sponsored" id="ad-preview">${preview(ad)}</div></div></div>`;
  };
  SM.forms.ad = form => {
    try {
      const data = readAd(form), res = mk.saveAd(data, form.dataset.id || null);
      if (res.status === 'Pending Payment') { U.toast('Ad saved. Complete payment to send it for review.', 'info'); SM.go('agency/checkout/' + data.pkg); }
      else { U.toast('Ad submitted. Pending admin approval.'); SM.go('agency/campaigns'); }
    } catch (e) { U.toast(e.message, 'error'); }
  };

  V.campaigns = () => {
    const ads = mk.adsOf(me().id);
    return `<h1>Advertisement Campaigns</h1>${banner()}<p><a class="btn" href="#/agency/create">Create Advertisement</a></p>
      ${ads.length ? `<div class="grid">${ads.map(a => `<div class="card"><div class="row between"><h3>${esc(a.title)}</h3>${U.statusBadge(adState(a))}</div><p class="small">${esc(a.short)}</p>
        <p class="small muted">${esc(a.degrees.join(', '))} · ${a.months} mo<br>Views ${a.impressions} · Clicks ${a.clicks} · CTR ${ctr(a.clicks, a.impressions)}</p>
        <div class="row"><a class="btn sm alt" href="#/agency/create/${a.id}">Edit</a><button class="btn sm alt" data-action="pause" data-id="${a.id}">${a.paused ? 'Resume' : 'Pause'}</button><button class="btn sm bad" data-action="delete-ad" data-id="${a.id}">Delete</button></div></div>`).join('')}</div>` : '<div class="card">No ads yet.</div>'}`;
  };

  V.leads = () => {
    const p = mk.pkg(me().id), list = mk.enquiriesOf(me().id).slice().reverse();
    if (!p || !p.enquiries) return `<h1>Leads / Enquiries</h1>${banner()}<div class="card"><p>🔒 You have ${list.length} enquiry(ies). Enquiry tracking is included in Growth and Premium.</p><a class="btn" href="#/agency/plans">View packages</a></div>`;
    return `<h1>Leads / Enquiries</h1>${banner()}<p class="small muted">Only the name, email and message a student chose to send are shown.</p>${list.length ? `<div class="table-wrap"><table><tr><th>Date</th><th>Name</th><th>Email</th><th>Message</th><th>Status</th><th></th></tr>${list.map(e => `<tr><td>${date(e.date)}</td><td>${esc(e.name)}</td><td>${esc(e.email)}</td><td>${esc(e.message)}</td><td>${esc(e.status)}</td><td>${e.status === 'New' ? `<button class="btn sm" data-action="contacted" data-id="${e.id}">Mark contacted</button>` : ''}</td></tr>`).join('')}</table></div>` : '<div class="card">No enquiries yet.</div>'}`;
  };

  V.agencyProfile = () => {
    const a = me();
    return `<h1>Agency Profile</h1>${banner()}<form class="card" data-form="agency-profile" style="max-width:640px">${U.field('Agency Name', 'name', a.name)}<p class="small">Business email: ${esc(a.email)}</p>
      ${U.field('Contact Person', 'contactPerson', a.contactPerson)}${U.field('Phone Number', 'phone', a.phone, 'tel')}${U.field('Office Address', 'address', a.address)}${U.field('Website / Facebook Page', 'website', a.website)}
      ${U.group('Services Offered', 'services', mk.SERVICES, a.services)}${U.field('Business Registration Info (optional)', 'regInfo', a.regInfo)}<button class="btn">Save profile</button></form>`;
  };
  SM.forms['agency-profile'] = (form, d) => {
    const data = {};
    ['name', 'contactPerson', 'phone', 'address', 'website', 'regInfo'].forEach(k => data[k] = d.get(k).trim());
    data.services = d.getAll('services');
    if (!data.name || !data.services.length) return U.toast('Name and at least one service are required.', 'error');
    try { mk.updateAgency(data); U.toast('Agency profile saved.'); SM.render(); } catch (e) { U.toast(e.message, 'error'); }
  };
})(window.SM);
