/* Student profile, eligibility results, saved items, recently viewed. */
(function (SM) {
  const store = SM.store, auth = SM.auth;
  const map = key => store.get(key, {});
  const put = (key, id, v) => store.update(key, {}, m => { m[id] = v; });

  const st = SM.students = {
    scholarships: () => store.get('scholarships', []),
    scholarship: id => st.scholarships().find(s => s.id === id),
    NUMERIC_TESTS: ['IELTS', 'TOEFL', 'Duolingo English Test'],
    /* Older saves held a single test; convert them to the multi-test shape. */
    normalize(p) {
      if (!p.englishTests) {
        p.englishTests = p.englishTest ? [p.englishTest] : [];
        p.englishScores = p.englishTest && p.englishScore ? { [p.englishTest]: p.englishScore } : {};
        delete p.englishTest; delete p.englishScore;
      }
      return p;
    },
    draft: () => auth.role() === 'student' ? map('drafts')[auth.user().id] || null : null,
    saveDraft(p) { put('drafts', auth.require('student').id, p); },
    clearDraft() { const u = auth.require('student'); store.update('drafts', {}, m => { delete m[u.id]; }); },
    profile(id) {
      id = id || (auth.role() === 'student' && auth.user().id);
      return st.normalize(map('profiles')[id] || { nationality: 'Bangladeshi', residence: 'Bangladesh', scale: '4.0', regions: [], countries: [], fields: [], expTypes: [], achievements: [], funding: [], goals: [] });
    },
    REQUIRED: [['age', 'Age or date of birth'], ['regions', 'Preferred regions'], ['degree', 'Desired degree'], ['education', 'Current education'], ['fields', 'Field of study'], ['gpa', 'GPA or score'], ['englishTests', 'English proficiency']],
    missing(p) {
      return st.REQUIRED.filter(([k]) => {
        if (k === 'age') return SM.scoring.age(p) == null;
        if (k === 'fields') return !(p.fields || []).length && !p.customField;
        const v = p[k]; return Array.isArray(v) ? !v.length : v == null || v === '';
      }).map(x => x[1]);
    },
    isComplete: p => st.missing(p).length === 0,
    /* Only the mandatory fields count: optional details never change the percentage. */
    completion(p) {
      const total = st.REQUIRED.length;
      return Math.round((total - st.missing(p).length) / total * 100);
    },
    saveProfile(p) {
      const u = auth.require('student');
      const typed = p.age !== '' && p.age != null;
      const dobAge = p.dob ? SM.scoring.ageFromDob(p.dob) : null;
      if (p.dob) {
        if (dobAge == null) throw new Error('Enter a valid date of birth, or type your age instead.');
        if (dobAge < 13 || dobAge > 80) throw new Error('Your date of birth gives an age of ' + dobAge + '. Applicants must be between 13 and 80.');
        p.age = String(dobAge); /* keep the stored age in step with the date of birth */
      } else if (typed && !(isFinite(Number(p.age)) && Number(p.age) >= 13 && Number(p.age) <= 80)) {
        throw new Error('Enter an age between 13 and 80.');
      }
      if (p.gpa !== '' && p.gpa != null) {
        const max = p.scale === 'Percentage' ? 100 : Number(p.scale);
        if (!(Number(p.gpa) >= 0 && Number(p.gpa) <= max)) throw new Error('GPA/score must be between 0 and ' + max + '.');
      }
      const ranges = { 'IELTS': [0, 9], 'TOEFL': [0, 120], 'Duolingo English Test': [10, 160] };
      p.englishScores = p.englishScores || {};
      (p.englishTests || []).filter(t => ranges[t]).forEach(t => {
        const v = p.englishScores[t], r = ranges[t];
        if (v === undefined || v === '' || !(Number(v) >= r[0] && Number(v) <= r[1])) throw new Error(`Enter a ${t} score between ${r[0]} and ${r[1]}.`);
      });
      Object.keys(p.englishScores).forEach(t => { if (!(p.englishTests || []).includes(t)) delete p.englishScores[t]; });
      put('profiles', u.id, p);
      st.clearDraft();
      st.recalculate();
    },
    /* A scholarship is only matched when it is offered at the degree level the student chose. */
    offeredAtDegree(s, p) { return !!p.degree && s.levels.includes(p.degree); },
    /* True when the profile is complete but this scholarship is for a different degree level. */
    isOffDegree(id) {
      const s = st.scholarship(id), p = st.profile();
      return !!s && st.isComplete(p) && !st.offeredAtDegree(s, p);
    },
    recalculate() {
      const u = auth.require('student'), p = st.profile(u.id);
      if (!st.isComplete(p)) { put('results', u.id, []); return []; }
      const order = { 'Requirements Not Met': 1 };
      const list = st.scholarships().filter(s => st.offeredAtDegree(s, p)).map(s => SM.scoring.evaluate(p, s))
        .sort((a, b) => (order[a.status] || 0) - (order[b.status] || 0) || b.score - a.score || a.id.localeCompare(b.id));
      put('results', u.id, list);
      return list;
    },
    results() {
      if (auth.role() !== 'student') return [];
      const cached = map('results')[auth.user().id];
      /* Rebuild if a complete profile has no stored results */
      if (!(cached && cached.length)) return st.isComplete(st.profile()) ? st.recalculate() : [];
      /* Results saved by an older build covered every scholarship, so keep only the chosen degree level */
      const p = st.profile(), ids = new Set(st.scholarships().filter(s => st.offeredAtDegree(s, p)).map(s => s.id));
      return cached.filter(r => ids.has(r.id));
    },

    /* Application deadline (ISO date) for Plus and Premium students, and only for scholarships that are in their matches. Otherwise null. */
    deadline(id) {
      if (auth.role() !== 'student' || SM.membership.plan().rank < 1) return null;
      return SM.DEADLINES[id] && st.results().some(r => r.id === id) ? SM.DEADLINES[id] : null;
    },

    saved() { return auth.role() === 'student' ? map('saved')[auth.user().id] || [] : []; },
    toggleSave(id) {
      const u = auth.require('student'); const list = st.saved();
      if (list.includes(id)) { put('saved', u.id, list.filter(x => x !== id)); return 'removed'; }
      const cap = SM.membership.limits().saved;
      if (!cap) return 'locked';
      if (list.length >= cap) return 'limit';
      put('saved', u.id, list.concat(id)); return 'saved';
    },
    recent() { return auth.role() === 'student' ? map('recent')[auth.user().id] || [] : []; },
    view(id) { if (auth.role() === 'student') put('recent', auth.user().id, [id, ...st.recent().filter(x => x !== id)].slice(0, 5)); }
  };
})(window.SM);
