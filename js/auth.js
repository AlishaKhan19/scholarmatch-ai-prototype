/* Authentication, session and role checks. */
(function (SM) {
  const store = SM.store;
  const ADMIN = { email: 'admin@scholarmatch.ai', pass: SM.hash('admin123') };
  const norm = e => String(e || '').trim().toLowerCase();
  const emailTaken = e => norm(e) === ADMIN.email || ['students', 'agencies'].some(k => store.get(k, []).some(u => norm(u.email) === e));
  const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  const clearSessionFlags = () => { try { sessionStorage.removeItem('sm1_popupShown'); } catch (e) {} SM.popupShown = false; };

  const auth = SM.auth = {
    session() { return store.get('session', null); },
    role() { const s = auth.session(); return s && auth.user() ? s.role : 'public'; },
    user() {
      const s = auth.session(); if (!s) return null;
      if (s.role === 'admin') return { id: 'admin', name: 'Administrator', email: ADMIN.email };
      return store.get(s.role === 'student' ? 'students' : 'agencies', []).find(u => u.id === s.id) || null;
    },
    require(role) { if (auth.role() !== role) throw new Error('This action requires a ' + role + ' account.'); return auth.user(); },
    start(role, id) { clearSessionFlags(); store.set('session', { role, id, at: new Date().toISOString() }); },
    logout() { clearSessionFlags(); store.set('session', null); },
    login(email, password) {
      const e = norm(email), h = SM.hash(password);
      if (e === ADMIN.email) { /* the designated administrator account signs in here too */
        if (h !== ADMIN.pass) throw new Error('Incorrect email or password.');
        auth.start('admin', 'admin'); return 'admin';
      }
      for (const [role, key] of [['student', 'students'], ['agency', 'agencies']]) {
        const u = store.get(key, []).find(x => norm(x.email) === e && x.pass === h);
        if (u) { auth.start(role, u.id); return role; }
      }
      throw new Error('Incorrect email or password.');
    },
    registerStudent({ name, email, password, confirm }) {
      const e = norm(email);
      if (!name.trim()) throw new Error('Enter your full name.');
      if (!validEmail(e)) throw new Error('Enter a valid email address.');
      if (password.length < 6) throw new Error('Password needs at least 6 characters.');
      if (password !== confirm) throw new Error('Passwords do not match.');
      if (emailTaken(e)) throw new Error('An account with this email already exists.');
      const u = { id: SM.uid('stu'), name: name.trim(), email: e, pass: SM.hash(password), createdAt: new Date().toISOString() };
      store.update('students', [], l => { l.push(u); });
      auth.start('student', u.id); return u;
    },
    registerAgency(d) {
      const e = norm(d.email);
      for (const [k, label] of [['name', 'agency name'], ['contactPerson', 'contact person'], ['phone', 'phone number'], ['address', 'office address'], ['website', 'website or Facebook page']])
        if (!String(d[k] || '').trim()) throw new Error('Enter the ' + label + '.');
      if (!validEmail(e)) throw new Error('Enter a valid business email.');
      if (d.password.length < 6) throw new Error('Password needs at least 6 characters.');
      if (!d.services.length) throw new Error('Select at least one service offered.');
      if (emailTaken(e)) throw new Error('An account with this email already exists.');
      const u = { id: SM.uid('ag'), name: d.name.trim(), email: e, pass: SM.hash(d.password), contactPerson: d.contactPerson.trim(), phone: d.phone.trim(),
        address: d.address.trim(), website: d.website.trim(), services: d.services, regInfo: (d.regInfo || '').trim(), verification: 'Pending', createdAt: new Date().toISOString() };
      store.update('agencies', [], l => { l.push(u); });
      auth.start('agency', u.id); return u;
    }
  };
})(window.SM);
