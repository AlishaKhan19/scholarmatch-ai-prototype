/* Persistence layer (localStorage with in-memory fallback) and demo seed data. */
(function (SM) {
  const PREFIX = 'sm1_';
  const mem = {};
  const store = SM.store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(PREFIX + key); if (v !== null) return JSON.parse(v); }
      catch (e) { if (key in mem) return JSON.parse(mem[key]); }
      return key in mem ? JSON.parse(mem[key]) : fallback;
    },
    set(key, value) {
      const json = JSON.stringify(value);
      try { localStorage.setItem(PREFIX + key, json); delete mem[key]; }
      catch (e) { mem[key] = json; }
      return value;
    },
    update(key, fallback, fn) { const v = store.get(key, fallback); const r = fn(v); return store.set(key, r === undefined ? v : r); },
    reset() {
      try { Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); } catch (e) {}
      Object.keys(mem).forEach(k => delete mem[k]);
    }
  };

  SM.uid = p => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  SM.addMonths = (iso, n) => { const d = new Date(iso); d.setMonth(d.getMonth() + n); return d.toISOString(); };
  /* Demo-only obfuscation. NOT secure password storage. */
  SM.hash = s => { let h = 5381; for (const c of String(s)) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return 'h' + (h >>> 0).toString(36); };

  /* A fully completed demo student: every profile field, saved and recent scholarships, advisor chat,
     checklist progress, an enquiry and a past membership, so each student page has content. */
  function seedDemoStudent(now) {
    const ago = m => SM.addMonths(now, -m);
    store.set('profiles', { stu_demo: {
      fullName: 'Nusrat Jahan', nationality: 'Bangladeshi', age: '27', dob: '1999-03-14', gender: 'Female',
      regions: ['Europe', 'Asia & Middle East'], countries: ['Germany', 'United Kingdom', 'Japan', 'South Korea', 'Netherlands'],
      degree: "Master's", education: "Undergraduate / Bachelor's", fields: ['Computer Science', 'Engineering'], customField: 'Artificial Intelligence',
      institution: 'University of Dhaka', gpa: '3.65', scale: '4.0', gradYear: '2021',
      englishTests: ['IELTS', 'TOEFL'], englishScores: { IELTS: '7.0', TOEFL: '98' },
      workYears: '3–5 Years', expTypes: ['Full-time Professional Work', 'Research Experience', 'Academic Publications', 'Internships', 'Leadership Roles', 'Volunteer / Community Service'],
      achievements: ["Academic Honors/Dean's List", 'National/International Competitions', 'Student Club Leadership', 'Social Impact / Volunteering', 'Extracurricular Activities'],
      highlights: 'Co-authored two conference papers on machine learning for crop-disease detection. Led a 12-member team that won a national hackathon. Mentors first-year students.',
      funding: ['Fully funded scholarship required', 'Living stipend required'],
      goals: ['Research & Academia', 'STEM Innovation', 'Public Policy & Development'],
      statement: 'I am a software engineer and researcher from Dhaka who wants to apply artificial intelligence to problems in agriculture and public health. A fully funded Master\'s degree would give me the research training to build tools that smallholder farmers in Bangladesh can actually use, and to return home and lead that work.' } });
    store.set('saved', { stu_demo: ['s16', 's12', 's18', 's13', 's19'] });
    store.set('recent', { stu_demo: ['s16', 's12', 's18', 's02', 's24'] });
    store.set('checklist', { stu_demos16: ['Online application', 'Two references', 'Degree certificate', 'Passport validity checked', 'English proficiency evidence'] });
    store.set('chats', { stu_demo: [
      { role: 'user', text: 'Which scholarships match my profile?' },
      { role: 'bot', text: 'Your closest matches right now:\n1. ADB-Japan Scholarship Program\n2. Chevening Scholarships\n3. DAAD Development-Related Postgraduate Courses (EPOS)\n\nThese are estimates, not a promise of admission or funding.' },
      { role: 'user', text: 'How should I write my SOP?' },
      { role: 'bot', text: 'A simple structure for a statement of purpose:\n1. What you want to study and why\n2. Evidence: grades, projects, work or service\n3. Why this country and programme\n4. What you will do afterwards\nUse your own real experiences and follow the length limit on the official call.' } ] });
    store.set('aiUsage', { stu_demo: { [now.slice(0, 7)]: 2 } });
    store.set('studentSubs', [{ id: 'sub_demo_1', studentId: 'stu_demo', plan: 'plus', months: 1, amount: 299, method: 'bKash', status: 'Expired', start: ago(2), expiry: SM.addMonths(ago(2), 1) }]);
  }

  const SEED_VERSION = 3; /* bump to refresh demo data and scholarship records in browsers that already ran an older build */
  store.seed = function () {
    if (store.get('seedVersion', 0) !== SEED_VERSION) {
      const keep = store.get('session', null);
      store.reset();
      if (keep) store.set('session', keep);
    }
    if (store.get('seeded', false)) return;
    const now = new Date().toISOString();
    store.set('seedVersion', SEED_VERSION);
    const ago = m => SM.addMonths(now, -m);
    const [B, M, P] = SM.DEGREES; const [AS, EU, NA, AU] = SM.REGIONS;

    store.set('scholarships', SM.SEED_SCHOLARSHIPS);
    store.set('students', [{ id: 'stu_demo', name: 'Nusrat Jahan', email: 'student@demo.com', pass: SM.hash('demo123'), createdAt: ago(1) }]);

    const agency = (id, name, email, status, services, extra) => Object.assign({
      id, name, email, pass: SM.hash('demo123'), contactPerson: 'Demo Contact', phone: '+880 1XXX-XXXXXX',
      address: 'Gulshan, Dhaka, Bangladesh', website: 'https://example.com', services, regInfo: '',
      verification: status, createdAt: ago(2), demo: true }, extra);
    store.set('agencies', [
      agency('ag_demo', 'Padma Pathways', 'agency@demo.com', 'Approved', ['Admission Counselling', 'Scholarship Application Support', 'SOP & Document Review', 'Visa Guidance']),
      agency('ag_two', 'Meghna Study Desk', 'meghna@demo.com', 'Approved', ['Admission Counselling', 'IELTS Preparation', 'Visa Guidance']),
      agency('ag_three', 'Surma Research Mentors', 'surma@demo.com', 'Pending', ['PhD Supervisor Matching', 'SOP & Document Review'])
    ]);
    const sub = (agencyId, pkg, amount) => ({ id: SM.uid('asub'), agencyId, pkg, months: 3, amount, status: 'Active', start: now, expiry: SM.addMonths(now, 3) });
    store.set('agencySubs', [sub('ag_demo', 'premium', 20997), sub('ag_two', 'growth', 10497), sub('ag_three', 'basic', 4497)]);

    const ad = (id, agencyId, title, short, degrees, regions, countries, status, imp, clk) => ({
      id, agencyId, title, short, detail: short + ' Our counsellors guide you from shortlisting to submission, with a clear checklist at every step.',
      services: ['Admission Counselling', 'Visa Guidance'], degrees, regions, countries, contact: 'hello@example.com · +880 1XXX-XXXXXX',
      logo: '', months: 3, status, paused: false, createdAt: now, impressions: imp, clicks: clk, demo: true });
    store.set('ads', [
      ad('ad_1', 'ag_demo', "Master's & PhD guidance for Europe and Asia", 'Application planning and document feedback for graduate applicants.', [M, P], [EU, AS], ['Germany', 'United Kingdom', 'Japan'], 'Approved', 420, 31),
      ad('ad_2', 'ag_demo', "Bachelor's pathways abroad", 'Counselling for HSC and A-Level students exploring undergraduate study.', [B], [AS, NA, AU], ['Japan', 'Canada', 'Australia'], 'Approved', 260, 18),
      ad('ad_3', 'ag_two', 'North America & Australia study counselling', 'Course shortlisting, test preparation and visa guidance.', [B, M], [NA, AU], ['USA', 'Canada', 'Australia'], 'Approved', 190, 12),
      ad('ad_4', 'ag_three', 'PhD supervisor search support', 'Help preparing a research proposal and contacting supervisors.', [P], [EU], ['Switzerland'], 'Pending Review', 0, 0)
    ]);

    const tx = (who, item, amount, method, m) => ({ id: SM.uid('tx'), who, item, amount, method, status: 'Success', date: ago(m), sample: true });
    store.set('txB2C', [tx('Sample student A', 'Plus × 1 mo', 299, 'bKash', 2), tx('Sample student B', 'Premium × 3 mo', 1797, 'Nagad', 2),
      tx('Sample student C', 'Plus × 6 mo', 1794, 'Card', 1), tx('Sample student D', 'Premium × 1 mo', 599, 'Rocket', 0)]);
    store.set('txB2B', [tx('Padma Pathways', 'Premium × 3 mo', 20997, 'Card', 2), tx('Meghna Study Desk', 'Growth × 3 mo', 10497, 'bKash', 1),
      tx('Surma Research Mentors', 'Basic × 3 mo', 4497, 'Nagad', 0)]);
    store.set('enquiries', [{ id: 'enq_1', agencyId: 'ag_demo', adId: 'ad_1', studentId: null, name: 'Sample enquiry', email: 'sample@example.com',
      message: 'Demo enquiry: I would like guidance for a Master\'s application.', date: ago(0), status: 'New', demo: true }]);
    seedDemoStudent(now);
    store.update('enquiries', [], l => { l.push({ id: 'enq_2', agencyId: 'ag_demo', adId: 'ad_1', studentId: 'stu_demo', name: 'Nusrat Jahan', email: 'student@demo.com',
      message: 'I am applying for Chevening and DAAD this year. Could you review my study plan?', date: ago(0), status: 'New' }); });
    store.set('seeded', true);
  };
})(window.SM);
