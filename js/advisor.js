/* Simulated, rule-based advisor. Reads only the profile and the scholarship database. */
(function (SM) {
  const store = SM.store, auth = SM.auth;
  const month = () => new Date().toISOString().slice(0, 7);
  const ALIASES = { mext: 's01', 'türkiye': 's03', turkiye: 's03', hungaricum: 's04', boutmy: 's05', 'nl scholarship': 's06', oregon: 's08', pearson: 's09', melbourne: 's10', macquarie: 's11',
    adb: 's12', erasmus: 's15', chevening: 's16', commonwealth: 's17', daad: 's18', peo: 's20', 'australia awards': 's21', asean: 's22', singa: 's24', nanyang: 's25', npgs: 's25',
    swiss: 's27', sges: 's27', msca: 's28', curie: 's28', salaried: 's29', institutional: 's31', assistantship: 's31', rtp: 's32' };

  function find(text) {
    const t = ' ' + text.toLowerCase() + ' ';
    const phd = /phd|doctoral/.test(t);
    const level = phd ? 'PhD' : /master/.test(t) ? "Master's" : /bachelor/.test(t) ? "Bachelor's" : (SM.students.profile().degree || '');
    const pick = (a, b, c) => level === 'PhD' ? (c || b) : level === "Master's" ? b : (a || b);
    const list = SM.students.scholarships();
    const exact = list.filter(s => t.includes(s.name.toLowerCase())).sort((a, b) => b.name.length - a.name.length)[0];
    if (exact) return exact;
    const get = id => SM.students.scholarship(id);
    if (/\bgks\b|global korea/.test(t)) return get(pick('s02', 's13'));
    if (/\bcsc\b|chinese government/.test(t)) return get(pick(null, 's14', 's26'));
    if (/fulbright/.test(t)) return get(pick(null, 's19', 's30'));
    if (/usydis|sydney/.test(t)) return get(pick(null, 's23', 's33'));
    const key = Object.keys(ALIASES).find(k => new RegExp('(^|[^a-z])' + k + '([^a-z]|$)').test(t));
    return key ? get(ALIASES[key]) : null;
  }

  function about(s, q) {
    if (/document|paper|need to (submit|send)/.test(q)) return `${s.name}: required documents\n${s.requiredDocuments}\n\nImportant conditions: ${s.importantConditions}`;
    if (/deadline|when|date/.test(q)) return `${s.name}: typical deadline\n${s.deadline}`;
    if (/ielts|toefl|english/.test(q)) return `${s.name}: English requirement\n${s.englishRequirements}`;
    if (/cgpa|gpa|grade|result/.test(q)) return `${s.name}: minimum CGPA\n${s.minCgpa.toFixed(1)} / 4.0 (or equivalent)\n${s.academicRequirements}`;
    if (/\bage\b|old/.test(q)) return `${s.name}: age requirement\n${s.ageRequirements}`;
    if (/work|experience/.test(q)) return `${s.name}: work experience\n${s.workExperienceRequirements}`;
    if (/fund|cover|stipend|money/.test(q)) return `${s.name}: ${s.fundingCoverage}\n${s.description}`;
    const r = SM.membership.resultFor(s.id);
    let out = `${s.name} (${s.country}, ${s.degreeLevel}, ${s.fundingCoverage})\n`;
    if (!r) return out + `Academic: ${s.academicRequirements}\nNationality: ${s.nationalityRequirements}\nAge: ${s.ageRequirements}\nWork: ${s.workExperienceRequirements}\n\nComplete My Profile and I can compare these with your details.`;
    out += `\nMandatory status: ${r.status}`;
    if (r.locked) return out + '\nYour match score and detailed breakdown for this scholarship are locked on the Free plan. Upgrade to Plus to see them.';
    out += `\nEstimated compatibility: ${r.score}% (${r.classification})\n`;
    const g = st => r.checks.filter(c => c.status === st).map(c => `• ${c.label}: ${c.note}`).join('\n');
    if (g('unmet')) out += `\nNot met:\n${g('unmet')}`;
    if (g('pending')) out += `\nTo verify:\n${g('pending')}`;
    if (g('met')) out += `\nMet:\n${g('met')}`;
    return out;
  }

  function reply(text, contextId) {
    const q = text.toLowerCase(), p = SM.students.profile();
    const named = find(text);
    const s = named || (contextId && /this|it\b|eligib|document|require|age|work|fund|prepare|stipend/.test(q) ? SM.students.scholarship(contextId) : null);
    const results = SM.students.results(), unlocked = SM.membership.unlockedIds();
    if (/which|match|recommend|suggest|best/.test(q) && !named) {
      if (!results.length) return 'Please complete the required fields in My Profile first, so I can compare you with the scholarship database.';
      const top = results.filter(r => unlocked.has(r.id) && r.status !== 'Requirements Not Met').slice(0, 3);
      if (!top.length) return 'None of your visible results currently pass the mandatory checks. Review your desired degree level and profile details.';
      return 'Your closest matches right now:\n' + top.map((r, i) => `${i + 1}. ${SM.students.scholarship(r.id).name}: ${r.score}% (${r.classification}); ${r.status}`).join('\n') + '\n\nThese are estimates, not a promise of admission or funding.';
    }
    if (/improve|increase|strengthen|better/.test(q)) {
      const r = (s && SM.membership.resultFor(s.id)) || results.find(x => unlocked.has(x.id));
      if (!r) return 'Complete My Profile first. Then I can point out what to strengthen.';
      if (r.locked) return 'Detailed improvement tips for that scholarship are locked on the Free plan.';
      return `Ways to strengthen your profile (based on ${SM.students.scholarship(r.id).name}):\n` + r.tips.map(t => '• ' + t).join('\n');
    }
    if (/fully funded|full funding/.test(q) && !s) {
      const list = SM.students.scholarships().filter(x => x.fundingType === 'Full' && (!p.degree || x.levels.includes(p.degree)));
      return `Full-funding entries${p.degree ? ' for ' + p.degree : ''} (${list.length}):\n` + list.map(x => '• ' + x.name).join('\n');
    }
    if (/sop|statement|motivation|essay/.test(q)) return 'A simple structure for a statement of purpose:\n1. What you want to study and why\n2. Evidence: grades, projects, work or service\n3. Why this country and programme\n4. What you will do afterwards\nUse your own real experiences and follow the length limit on the official call.';
    if (s) return about(s, q);
    if (/ielts|toefl|duolingo|english/.test(q)) return `Your profile lists: ${p.englishTests.map(t => t + (p.englishScores[t] ? ' ' + p.englishScores[t] : '')).join(', ') || 'no English evidence yet'}. Most scholarships here look for about IELTS 6.5+ or TOEFL 90+, but each one differs. Open a scholarship page to see its English requirement.`;
    if (/deadline|date|when/.test(q)) return (s ? `${s.name}: ${s.deadline}` : 'Deadlines differ for each scholarship. Open a scholarship page to see its typical deadline, then confirm the exact date on the official website.');
    return 'I can help with matches, eligibility for a named scholarship, required documents, funding, and ways to improve. Try "Am I eligible for MEXT?"';
  }

  SM.advisor = {
    find,
    history: () => auth.role() === 'student' ? store.get('chats', {})[auth.user().id] || [] : [],
    usage() { const u = auth.require('student'); return (store.get('aiUsage', {})[u.id] || {})[month()] || 0; },
    remaining() { return Math.max(0, SM.membership.limits().ai - this.usage()); },
    ask(text, contextId) {
      const u = auth.require('student');
      if (!this.remaining()) return false;
      const used = this.usage() + 1;
      store.update('aiUsage', {}, m => { m[u.id] = Object.assign(m[u.id] || {}, { [month()]: used }); });
      const answer = reply(text, contextId);
      store.update('chats', {}, m => { m[u.id] = (m[u.id] || []).concat({ role: 'user', text }, { role: 'bot', text: answer }).slice(-60); });
      return true;
    },
    clear() { const u = auth.require('student'); store.update('chats', {}, m => { delete m[u.id]; }); }
  };
})(window.SM);
