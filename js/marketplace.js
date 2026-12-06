/* B2B consultancy marketplace. Revenue goes to txB2B only. */
(function (SM) {
  const store = SM.store, auth = SM.auth;
  const PACKAGES = {
    basic: { key: 'basic', name: 'Basic', price: 1499, rank: 1, ads: 1, degrees: 1, regional: false, analytics: 0, enquiries: false,
      features: ['1 active ad', '1 degree category', 'Standard sponsored placement', 'Basic views and clicks', 'Agency profile listing'] },
    growth: { key: 'growth', name: 'Growth', price: 3499, rank: 2, ads: 3, degrees: 3, regional: true, analytics: 1, enquiries: true,
      features: ['Up to 3 active ads', "Bachelor's / Master's / PhD targeting", 'Regional targeting', 'Enhanced sponsored placement', 'Campaign analytics', 'Student enquiry tracking'] },
    premium: { key: 'premium', name: 'Premium', price: 6999, rank: 3, ads: 5, degrees: 3, regional: true, analytics: 2, enquiries: true,
      features: ['Up to 5 active ads', 'All degrees and regions', 'Featured agency and priority placement', 'Advanced analytics', 'Enquiry management', 'Enhanced profile visibility'] }
  };
  const SERVICES = ['Admission Counselling', 'Scholarship Application Support', 'SOP & Document Review', 'Visa Guidance', 'IELTS Preparation', 'PhD Supervisor Matching', 'Pre-departure Support'];
  const all = key => store.get(key, []);
  const edit = (key, id, fn) => store.update(key, [], l => { const x = l.find(i => i.id === id); if (!x) throw new Error('Record not found.'); fn(x); });

  const mk = SM.market = {
    PACKAGES, SERVICES,
    agency: id => all('agencies').find(a => a.id === id),
    activeSub(agencyId) {
      const now = new Date();
      return store.update('agencySubs', [], l => { l.forEach(x => { if (x.status === 'Active' && new Date(x.expiry) < now) x.status = 'Expired'; }); })
        .filter(x => x.agencyId === agencyId && x.status === 'Active').sort((a, b) => PACKAGES[b.pkg].rank - PACKAGES[a.pkg].rank)[0] || null;
    },
    pkg(agencyId) { const s = mk.activeSub(agencyId); return s ? PACKAGES[s.pkg] : null; },
    adsOf: agencyId => all('ads').filter(a => a.agencyId === agencyId),
    slotsUsed: (agencyId, exceptId) => mk.adsOf(agencyId).filter(a => a.id !== exceptId && !a.paused && ['Approved', 'Pending Review'].includes(a.status)).length,

    checkout({ pkg, months, method, success }) {
      const u = auth.require('agency'), p = PACKAGES[pkg];
      if (!p) throw new Error('Choose a package.');
      if (![1, 3, 6, 12].includes(months)) throw new Error('Choose a valid duration.');
      const now = new Date().toISOString(), amount = p.price * months, cur = mk.activeSub(u.id);
      const from = cur && cur.pkg === pkg ? cur.expiry : now;
      const sub = { id: SM.uid('asub'), agencyId: u.id, pkg, months, amount, method, status: success ? 'Active' : 'Pending Payment', start: now, expiry: success ? SM.addMonths(from, months) : null };
      store.update('agencySubs', [], l => {
        const keep = l.filter(x => !(x.agencyId === u.id && (x.status === 'Pending Payment' || (success && x.status === 'Active'))));
        keep.push(sub); return keep;
      });
      store.update('txB2B', [], l => { l.push({ id: SM.uid('tx'), who: u.name, item: `${p.name} × ${months} mo`, amount, method, status: success ? 'Success' : 'Failed', date: now }); });
      if (success) { /* release ads that were waiting for payment, within the package limit */
        mk.adsOf(u.id).filter(a => a.status === 'Pending Payment').forEach(a => {
          if (mk.slotsUsed(u.id) < p.ads && !mk.ruleError(a, p)) edit('ads', a.id, x => { x.status = 'Pending Review'; });
        });
      }
      return sub;
    },
    ruleError(ad, p) {
      if (ad.degrees.length > p.degrees) return `The ${p.name} package allows ${p.degrees} degree category.`;
      if (!p.regional && (ad.regions.length || ad.countries.length)) return `Regional targeting is not included in ${p.name}. Clear regions and countries.`;
      return '';
    },
    saveAd(data, id) {
      const u = auth.require('agency'), p = mk.pkg(u.id);
      if (!data.title.trim() || !data.short.trim() || !data.contact.trim()) throw new Error('Title, short description and contact are required.');
      if (!data.services.length) throw new Error('Select at least one service category.');
      if (!data.degrees.length) throw new Error('Select at least one degree level.');
      const rules = p || PACKAGES[data.pkg];
      const err = mk.ruleError(data, rules); if (err) throw new Error(err);
      if (p && mk.slotsUsed(u.id, id) >= p.ads) throw new Error(`Your ${p.name} package allows ${p.ads} active ad(s). Pause or delete one, or upgrade.`);
      const status = p ? 'Pending Review' : 'Pending Payment';
      if (id) {
        edit('ads', id, x => { if (x.agencyId !== u.id) throw new Error('Not your advertisement.'); Object.assign(x, data, { status }); });
        return { id, status };
      }
      const ad = Object.assign({ id: SM.uid('ad'), agencyId: u.id, status, paused: false, createdAt: new Date().toISOString(), impressions: 0, clicks: 0 }, data);
      store.update('ads', [], l => { l.push(ad); });
      return ad;
    },
    togglePause(id) {
      const u = auth.require('agency'), p = mk.pkg(u.id);
      edit('ads', id, x => {
        if (x.agencyId !== u.id) throw new Error('Not your advertisement.');
        if (x.paused && (!p || mk.slotsUsed(u.id, id) >= p.ads)) throw new Error('No free ad slot in your current package.');
        x.paused = !x.paused;
      });
    },
    deleteAd(id) { const u = auth.require('agency'); store.update('ads', [], l => l.filter(a => !(a.id === id && a.agencyId === u.id))); },
    isExpired: a => !!a.approvedAt && new Date(SM.addMonths(a.approvedAt, a.months || 1)) < new Date(),

    /* Ads that may be served now: approved, running, paid for, within package limits. */
    liveAds() {
      const used = {};
      return all('ads').filter(a => {
        const p = mk.pkg(a.agencyId), ag = mk.agency(a.agencyId);
        if (a.status !== 'Approved' || a.paused || mk.isExpired(a) || !p || !ag || ag.verification === 'Rejected' || mk.ruleError(a, p)) return false;
        used[a.agencyId] = (used[a.agencyId] || 0) + 1;
        return used[a.agencyId] <= p.ads;
      }).sort((a, b) => mk.pkg(b.agencyId).rank - mk.pkg(a.agencyId).rank);
    },
    /* Matching happens locally; agencies never receive the student's profile. */
    adsForStudent() {
      if (auth.role() !== 'student' || SM.membership.limits().adFree) return [];
      const p = SM.students.profile();
      return mk.liveAds().filter(a => (!p.degree || a.degrees.includes(p.degree)) && (!a.regions.length || !(p.regions || []).length || a.regions.some(r => p.regions.includes(r))));
    },
    track(adId, kind) { if (auth.role() === 'student' && all('ads').some(a => a.id === adId)) edit('ads', adId, a => { a[kind] = (a[kind] || 0) + 1; }); },
    enquire(agencyId, adId, message) {
      const u = auth.require('student');
      if (!message.trim()) throw new Error('Write a short message first.');
      store.update('enquiries', [], l => { l.push({ id: SM.uid('enq'), agencyId, adId: adId || null, studentId: u.id, name: u.name, email: u.email, message: message.trim(), date: new Date().toISOString(), status: 'New' }); });
      if (adId) mk.track(adId, 'clicks');
    },
    enquiriesOf: agencyId => all('enquiries').filter(e => e.agencyId === agencyId),
    setEnquiryStatus(id, status) { const u = auth.require('agency'); edit('enquiries', id, e => { if (e.agencyId === u.id) e.status = status; }); },
    updateAgency(data) { const u = auth.require('agency'); edit('agencies', u.id, a => Object.assign(a, data)); },

    /* Admin moderation */
    reviewAgency(id, decision) { auth.require('admin'); edit('agencies', id, a => { a.verification = decision; }); },
    reviewAd(id, decision) { auth.require('admin'); edit('ads', id, a => { a.status = decision; if (decision === 'Approved') a.approvedAt = new Date().toISOString(); }); },
    adminPause(id) { auth.require('admin'); edit('ads', id, a => { a.paused = !a.paused; }); },
    adminRemove(id) { auth.require('admin'); store.update('ads', [], l => l.filter(a => a.id !== id)); }
  };
})(window.SM);
