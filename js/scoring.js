/* Eligibility engine: weighted compatibility estimate + separate mandatory checks. */
(function (SM) {
  const WEIGHTS = { academic: 30, english: 20, experience: 20, holistic: 30 };
  const LABELS = { academic: 'Academic Performance', english: 'English Proficiency', experience: 'Work / Research Experience', holistic: 'Holistic Profile Fit' };
  const clamp = v => Math.max(0, Math.min(100, Math.round(v)));
  const ASEAN = ['Indonesian', 'Malaysian', 'Filipino', 'Singaporean', 'Thai', 'Vietnamese', 'Cambodian', 'Laotian', 'Myanmar', 'Bruneian', 'Timorese'];
  const SCALES = { '4.0': 4, '5.0': 5, '10.0': 10, 'Percentage': 100 };

  /* A valid date of birth gives the age automatically and is the source of truth.
     A typed age is used only when no date of birth has been entered. */
  function ageFromDob(dob) {
    if (!dob) return null;
    /* Treat YYYY-MM-DD as a local calendar date so the age does not shift by a day in some time zones. */
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
    const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(dob), n = new Date();
    if (isNaN(d) || d.getFullYear() < 1900 || d > n) return null;
    let a = n.getFullYear() - d.getFullYear();
    if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--;
    return a;
  }
  function age(p) {
    const fromDob = ageFromDob(p.dob);
    if (fromDob != null) return fromDob;
    if (p.age !== '' && p.age != null && isFinite(Number(p.age))) return Number(p.age);
    return null;
  }
  const percent = p => (p.gpa === '' || p.gpa == null) ? null : Number(p.gpa) / SCALES[p.scale || '4.0'] * 100;

  const NUMERIC = ['IELTS', 'TOEFL', 'Duolingo English Test'];
  /* With several tests, the strongest one counts. */
  const englishScore = p => Math.max(20, ...(p.englishTests || []).map(t => testScore(t, Number((p.englishScores || {})[t]))));
  function testScore(test, v) {
    const band = (rows, low) => (rows.find(r => v >= r[0]) || [0, low])[1];
    switch (test) {
      case 'IELTS': return band([[7.5, 100], [7, 90], [6.5, 80], [6, 65], [5.5, 45]], 25);
      case 'TOEFL': return band([[105, 100], [95, 88], [85, 75], [72, 60]], 35);
      case 'Duolingo English Test': return band([[130, 100], [120, 85], [110, 70], [100, 55]], 30);
      case 'Medium of Instruction (MOI) Certificate': return 55;
      default: return 20;
    }
  }

  function experienceScore(p, s) {
    const base = { 'None': 20, '< 1 Year': 40, '1–2 Years': 65, '3–5 Years': 85, '5+ Years': 95 }[p.workYears] || 20;
    const t = p.expTypes || [];
    let v = s.degreeLevel === SM.DEGREES[0] ? Math.max(base, 55) : base;
    if (t.includes('Research Experience')) v += s.degreeLevel === 'PhD' ? 20 : 12;
    if (t.includes('Academic Publications')) v += s.degreeLevel === 'PhD' ? 18 : 8;
    if (t.includes('Internships')) v += 8;
    if (t.includes('Full-time Professional Work')) v += 5;
    if (t.includes('Leadership Roles')) v += 4;
    if (t.includes('Volunteer / Community Service')) v += 3;
    if (s.minWorkYears && ['None', '< 1 Year', undefined, ''].includes(p.workYears)) v = Math.min(v, 35);
    return clamp(v);
  }

  function holisticScore(p, s) {
    let v = 0;
    const countryHit = SM.countryTags(s).some(c => (p.countries || []).includes(c));
    v += countryHit ? 30 : (p.regions || []).includes(s.region) ? 24 : 5;
    const f = p.funding || [];
    if (s.fundingType === 'Full') v += 20;
    else if (f.includes('Fully funded scholarship required')) v += 0;
    else v += (f.includes('Partial scholarship acceptable') || f.includes('Can contribute partially to tuition')) ? 20 : 12;
    const fields = (p.fields || []).concat(p.customField ? [p.customField] : []);
    if (fields.length) v += !s.fields || s.fields.some(x => fields.includes(x)) ? 15 : 3;
    v += Math.min(20, (p.achievements || []).length * 6);
    v += Math.min(10, (p.goals || []).length * 5);
    if ((p.statement || '').trim().length > 80) v += 5;
    return clamp(v);
  }

  /* status: 'met' | 'unmet' | 'pending' */
  function mandatoryChecks(p, s) {
    const out = [];
    const add = (label, status, note) => out.push({ label, status, note });

    add('Degree level', s.levels.includes(p.degree) ? 'met' : 'unmet', `Offered for ${s.levels.join(' / ')}; you chose ${p.degree || 'nothing yet'}.`);

    const edu = p.education;
    if (p.degree !== SM.DEGREES[0] && s.degreeLevel !== SM.DEGREES[0]) {
      if (edu === 'HSC / A-Levels') add('Prior qualification', 'unmet', 'A university degree is needed first.');
      else if (s.needsMasters) add('Prior qualification', edu === "Master's" ? 'met' : 'unmet', "A Master's degree (or equivalent) is required.");
      else {
        const done = edu === "Master's" || (p.gradYear && Number(p.gradYear) <= new Date().getFullYear());
        add('Prior qualification', done ? 'met' : 'pending', done ? `Your degree appears completed${p.gradYear ? ' (graduation year ' + p.gradYear + ')' : ''}.` : 'Confirm your degree is completed (or will be before the start date).');
      }
    }

    const nat = p.nationality || 'Bangladeshi', n = s.nat;
    if (n.t === 'asean') add('Nationality', ASEAN.includes(nat) ? 'met' : 'unmet', ASEAN.includes(nat) ? s.nationalityRequirements : `${nat} applicants are not ASEAN citizens.`);
    else if (n.t === 'bdListed') add('Nationality', 'met', 'Bangladesh is listed as an eligible country.');
    else if (n.t === 'not') {
      if (n.list.includes(nat)) add('Nationality', 'unmet', s.nationalityRequirements);
      else add('Nationality', 'met', s.nationalityRequirements);
    } else add('Nationality', 'met', s.nationalityRequirements);

    const a = age(p);
    if (s.maxAge) {
      if (a == null) add('Age', 'pending', `Add your age. Guide: ${s.ageRequirements}`);
      else add('Age', a < s.maxAge ? 'met' : 'unmet', `You are ${a}. Guide: ${s.ageRequirements}`);
    } else add('Age', s.noAge ? 'met' : 'pending', s.ageRequirements);

    if (s.minWorkYears) {
      const y = p.workYears;
      let st = ['3–5 Years', '5+ Years'].includes(y) ? 'met' : y === '1–2 Years' ? 'pending' : y ? 'unmet' : 'pending';
      if (st === 'met' && s.fullTime && !(p.expTypes || []).includes('Full-time Professional Work')) st = 'pending';
      add('Work experience', st, `Guide: ${s.workExperienceRequirements}` + (y === '1–2 Years' ? ' Confirm you have the full 2 years.' : ''));
    } else add('Work experience', s.workNone ? 'met' : 'pending', s.workExperienceRequirements);

    if (s.female) add('Gender requirement', p.gender === 'Female' ? 'met' : p.gender === 'Male' ? 'unmet' : 'pending', 'This award is for women.');
    if (s.needsTest) add('English test score', (p.englishTests || []).some(x => NUMERIC.includes(x)) ? 'met' : 'pending', 'The guide asks for English test scores.');
    if (s.minCgpa) {
      const pc = percent(p), cg = pc == null ? null : pc * 4 / 100;
      add(`Minimum CGPA (${s.minCgpa.toFixed(1)} / 4.0)`, cg == null ? 'pending' : cg >= s.minCgpa ? 'met' : 'unmet',
        cg == null ? 'Add your GPA or score to check this requirement.' : `Your converted CGPA is about ${cg.toFixed(2)} / 4.0.`);
    }
    return out;
  }

  function tips(p, s, c, checks) {
    const t = [];
    if (c.english < 80) t.push((p.englishTests || []).some(x => NUMERIC.includes(x)) ? 'A higher English test score would raise your estimate.' : 'Taking IELTS, TOEFL or Duolingo would strengthen your English evidence.');
    if (c.academic < 75) t.push('Highlight academic trends, relevant coursework and projects to support your grades.');
    if (c.experience < 70) t.push(s.degreeLevel === 'PhD' ? 'Add research experience or publications if you can.' : 'Internships, research or work experience would help.');
    if (c.holistic < 75) t.push('Add achievements, career goals and a personal statement to your profile.');
    if (checks.some(x => x.status === 'pending')) t.push('Verify each pending requirement on the official scholarship page before applying.');
    if (checks.some(x => x.status === 'unmet')) t.push('A mandatory requirement is not met, so a high score does not make you eligible.');
    return t.length ? t : ['Your profile looks well rounded. Start preparing documents early.'];
  }

  const classify = v => v >= 75 ? 'Strong Match' : v >= 50 ? 'Potential Match' : 'Low Match';

  function evaluate(p, s) {
    const pc = percent(p);
    const categories = {
      academic: pc == null ? 30 : clamp((pc - 45) * 2.2),
      english: englishScore(p), experience: experienceScore(p, s), holistic: holisticScore(p, s)
    };
    const score = clamp(Object.keys(WEIGHTS).reduce((sum, k) => sum + categories[k] * WEIGHTS[k] / 100, 0));
    const checks = mandatoryChecks(p, s);
    const status = checks.some(c => c.status === 'unmet') ? 'Requirements Not Met'
      : checks.some(c => c.status === 'pending') ? 'Requirements Pending Verification' : 'Requirements Met';
    return { id: s.id, score, classification: classify(score), categories, checks, status, tips: tips(p, s, categories, checks) };
  }

  SM.scoring = { WEIGHTS, LABELS, age, ageFromDob, percent, classify, evaluate };
})(window.SM);
