/* B2C student memberships. Revenue goes to txB2C only. */
(function (SM) {
  const store = SM.store, auth = SM.auth;
  const PLANS = {
    free: { key: 'free', name: 'Free', price: 0, rank: 0, tag: '', limits: { scores: 3, saved: 0, compare: 0, ai: 3, prep: 0, adFree: false } },
    plus: { key: 'plus', name: 'Plus', price: 299, rank: 1, tag: 'Most Popular', limits: { scores: Infinity, saved: 5, compare: 3, ai: 20, prep: 1, adFree: false } },
    premium: { key: 'premium', name: 'Premium', price: 599, rank: 2, tag: 'Best Value', limits: { scores: Infinity, saved: Infinity, compare: Infinity, ai: 200, prep: 2, adFree: true } }
  };
  const FEATURES = [
    ['Scholarship browsing', 'Yes', 'Yes', 'Yes'], ['Eligibility match scores', 'Top 3 only', 'All unlocked', 'All unlocked'],
    ['Eligibility breakdown', 'Top 3 only', 'Full', 'Full'], ['Saved scholarships', 'Locked', 'Up to 5', 'Unlimited'],
    ['Application deadlines', 'Not included', 'Shown on all matched scholarships', 'Shown on all matched scholarships'],
    ['Scholarship comparison', 'Locked', 'Up to 3', 'Unlimited'], ['AI Advisor messages', '3 per month', '20 per month', 'Unlimited (fair use: 200)'],
    ['Application prep tools', 'No', 'Checklist & basic roadmap', 'Personalized roadmap, document review, readiness check'],
    ['Consultancy ads', 'Shown', 'Shown', 'Ad-free']
  ];

  /* Marks lapsed subscriptions as Expired */
  function subs(studentId) {
    const now = new Date();
    return store.update('studentSubs', [], l => { l.forEach(x => { if (x.status === 'Active' && new Date(x.expiry) < now) x.status = 'Expired'; }); })
      .filter(x => x.studentId === studentId);
  }
  const m = SM.membership = {
    PLANS, FEATURES, subs,
    activeSub(id) {
      id = id || (auth.role() === 'student' && auth.user().id);
      return subs(id).filter(x => x.status === 'Active').sort((a, b) => PLANS[b.plan].rank - PLANS[a.plan].rank || b.expiry.localeCompare(a.expiry))[0] || null;
    },
    plan(id) { const s = m.activeSub(id); return PLANS[s ? s.plan : 'free']; },
    limits() { return m.plan().limits; },
    unlockedIds() {
      const r = SM.students.results(), n = m.limits().scores;
      return new Set((n === Infinity ? r : r.slice(0, n)).map(x => x.id));
    },
    /* The only way the UI and advisor may read a result: locked ones carry no score or breakdown. */
    resultFor(id) {
      const r = SM.students.results().find(x => x.id === id);
      if (!r) return null;
      return m.unlockedIds().has(id) ? Object.assign({ locked: false }, r) : { id, locked: true, status: r.status };
    },
    /* Ends the paid plan straight away; history keeps the record. */
    downgrade() {
      const u = auth.require('student');
      store.update('studentSubs', [], l => { l.forEach(x => { if (x.studentId === u.id && x.status === 'Active') x.status = 'Cancelled'; }); });
    },
    checkout({ plan, months, method, success }) {
      const u = auth.require('student'), p = PLANS[plan];
      if (!p || !p.price) throw new Error('Choose a paid plan.');
      if (![1, 3, 6, 12].includes(months)) throw new Error('Choose a valid duration.');
      const now = new Date().toISOString(), amount = p.price * months;
      const cur = m.activeSub(u.id);
      const from = cur && cur.plan === plan ? cur.expiry : now; /* renewals extend */
      const sub = { id: SM.uid('sub'), studentId: u.id, plan, months, amount, method, status: success ? 'Active' : 'Pending Payment', start: now, expiry: success ? SM.addMonths(from, months) : null };
      store.update('studentSubs', [], l => {
        for (let i = l.length - 1; i >= 0; i--) if (l[i].studentId === u.id && l[i].status === 'Pending Payment') l.splice(i, 1);
        l.push(sub);
      });
      store.update('txB2C', [], l => { l.push({ id: SM.uid('tx'), who: u.name, item: `${p.name} × ${months} mo`, amount, method, status: success ? 'Success' : 'Failed', date: now }); });
      return sub;
    }
  };
})(window.SM);
