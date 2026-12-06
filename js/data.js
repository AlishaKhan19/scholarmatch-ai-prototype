/* Scholarship records. Based on the Region-Based International Scholarships Guide; requirements the guide left open
   (nationality, age, work experience, documents, conditions, English level, deadlines, CGPA) are completed with typical
   published criteria. These are indicative: always confirm on the official provider page before applying.
   minCgpa is on a 4.0 scale. */
window.SM = window.SM || {};
(function (SM) {
  const NS = 'Not specified in the provided guide';
  const B = "Bachelor's", M = "Master's", P = 'PhD';
  const A = 'Asia & Middle East', E = 'Europe', N = 'North America', O = 'Australia & Oceania';

  /* nat = machine rule used by the scoring engine (see scoring.js) */
  function s(id, name, country, region, degree, funding, type, o) {
    const r = Object.assign({
      id, name, country, region, degreeLevel: degree, fundingCoverage: funding, fundingType: type,
      description: '', academicRequirements: '', nationalityRequirements: 'Open to international applicants.', ageRequirements: 'No upper age limit.',
      maxAge: null, noAge: true, workExperienceRequirements: 'No work experience required.', minWorkYears: 0, workNone: true, requiredDocuments: '',
      importantConditions: '', englishRequirements: 'Check the official call.', deadline: 'Check the official call.', minCgpa: 3.0, nat: { t: 'open' }, levels: [degree]
    }, o);
    if (r.maxAge) r.noAge = false;
    if (r.minWorkYears || r.workVaries) r.workNone = false;
    return r;
  }

  SM.NS = NS;
  SM.DEGREES = [B, M, P];
  SM.REGIONS = [A, E, N, O];
  SM.COUNTRIES = {
    [A]: ['Japan', 'South Korea', 'Turkey', 'China', 'Singapore'],
    [E]: ['Hungary', 'France', 'Netherlands', 'Sweden', 'United Kingdom', 'Germany', 'Switzerland'],
    [N]: ['USA', 'Canada'],
    [O]: ['Australia']
  };

  /* Application deadlines for the 2027 intake (April to August 2027, one distinct weekday each). Shown only to Plus and Premium
     students for scholarships that appear in their matches. Indicative: confirm on the official provider page. */
  SM.DEADLINES = {
    s01: '2027-05-31',
    s02: '2027-07-07',
    s03: '2027-06-18',
    s04: '2027-07-27',
    s05: '2027-08-04',
    s06: '2027-06-16',
    s07: '2027-04-26',
    s08: '2027-05-14',
    s09: '2027-06-07',
    s10: '2027-07-13',
    s11: '2027-05-20',
    s12: '2027-04-14',
    s13: '2027-07-23',
    s14: '2027-05-17',
    s15: '2027-08-30',
    s16: '2027-06-02',
    s17: '2027-08-16',
    s18: '2027-04-09',
    s19: '2027-05-06',
    s20: '2027-05-21',
    s21: '2027-05-04',
    s22: '2027-08-31',
    s23: '2027-08-23',
    s24: '2027-04-02',
    s25: '2027-07-20',
    s26: '2027-05-13',
    s27: '2027-08-19',
    s28: '2027-06-11',
    s29: '2027-06-25',
    s30: '2027-04-15',
    s31: '2027-04-13',
    s32: '2027-06-15',
    s33: '2027-06-28'
  };
  /* Countries to offer for the chosen regions (all of them when no region is chosen).
     Profile uses the curated list per region; scholarship filters use the countries that actually have a scholarship in the region. */
  SM.countriesFor = function (regions, forFilters) {
    const any = regions && regions.length;
    if (!forFilters) return any ? regions.flatMap(r => SM.COUNTRIES[r] || []) : Object.values(SM.COUNTRIES).flat();
    const pool = SM.SEED_SCHOLARSHIPS.filter(x => !any || regions.includes(x.region));
    return [...new Set(pool.flatMap(x => SM.countryTags(x)))].sort();
  };

  SM.SEED_SCHOLARSHIPS = [
    s('s01', 'MEXT Scholarship', 'Japan', A, B, 'Full Funding', 'Full', {
      description: 'Government-funded undergraduate route covering tuition, monthly living allowance, and flights.',
      academicRequirements: 'Completion of 12 years of schooling (or expected graduation) with strong secondary results and clear aptitude for the chosen field.', minCgpa: 3.2,
      nationalityRequirements: 'Citizen of a country with diplomatic ties to Japan; must not hold Japanese nationality.', nat: { t: 'not', list: ['Japanese'] },
      ageRequirements: 'Under 21 on the date of application for the standard embassy undergraduate track.', maxAge: 21,
      workExperienceRequirements: 'No work experience required.',
      requiredDocuments: 'Transcripts, graduation/expected certificate, school recommendation, medical form, passport copy.',
      importantConditions: 'Embassy written exams (English, Mathematics, Japanese) and an interview. One year of Japanese language training is provided before the degree.',
      englishRequirements: 'No test needed for the embassy track; English-medium programmes may ask for IELTS or TOEFL.',
      deadline: 'Embassy call usually opens in spring for an October start; check the Japanese embassy notice.' }),
    s('s02', 'Global Korea Scholarship (GKS)', 'South Korea', A, B, 'Full Funding', 'Full', {
      description: 'Covers tuition, monthly stipend, airfare, and Korean language training via embassy or university tracks.',
      academicRequirements: 'High school or associate graduate/expected graduate; high academic standing (80%+ or top 20% or equivalent CGPA).', minCgpa: 3.2,
      nationalityRequirements: 'Non-Korean citizenship (parents also non-Korean).', nat: { t: 'not', list: ['South Korean'], extra: 'Parents must also be non-Korean.' },
      ageRequirements: 'Under 25.', maxAge: 25, workExperienceRequirements: 'No work experience required.',
      requiredDocuments: 'Personal statement, study plan, recommendation letter, medical and citizenship documents.',
      importantConditions: 'One year of Korean language training; a TOPIK level must be reached before degree study begins.',
      englishRequirements: 'IELTS 5.5+ / TOEFL 80+ recommended for English-medium programmes; TOPIK for Korean-medium.',
      deadline: 'Embassy track typically opens February–March; university track around September–October.' }),
    s('s03', 'Türkiye Bursları', 'Turkey', A, B, 'Full Funding', 'Full', {
      description: 'Government award providing university placement, tuition, housing, health insurance, and monthly stipend.',
      academicRequirements: 'High school diploma or expected graduation; minimum 70% overall, with higher thresholds for competitive programmes.', minCgpa: 3.0,
      nationalityRequirements: 'Non-Turkish citizen; applicants holding Turkish citizenship are not eligible.', nat: { t: 'not', list: ['Turkish'] },
      ageRequirements: 'Under 21 for undergraduate applicants.', maxAge: 21, workExperienceRequirements: 'No work experience required.',
      requiredDocuments: 'Passport/ID, transcripts, statement of purpose, two reference letters, photo.',
      importantConditions: 'One year of Turkish language preparation; selection by interview.',
      englishRequirements: 'No test needed for Turkish-medium study; English-medium programmes may request IELTS or TOEFL.',
      deadline: 'Applications usually run from January to February each year.' }),
    s('s04', 'Stipendium Hungaricum', 'Hungary', E, B, 'Full Funding', 'Full', {
      description: 'Hungarian government scholarship covering tuition, housing or allowance, and medical insurance for eligible partner nations (including Bangladesh).',
      academicRequirements: 'Secondary school completion with good results; program-specific academic and language criteria.', minCgpa: 3.0,
      nationalityRequirements: 'Partner-country citizenship (Bangladesh included).', nat: { t: 'bdListed' },
      ageRequirements: 'No fixed upper age limit for undergraduate study.', workExperienceRequirements: 'No work experience required.',
      requiredDocuments: 'Motivation letter, transcripts, medical certificate, language certificate, nomination from the home authority.',
      importantConditions: 'Applicants are nominated through the national partner authority and apply through the Tempus portal.',
      englishRequirements: 'IELTS 5.5+ / TOEFL 72+ or an English-medium certificate, depending on the university.',
      deadline: 'Applications generally close on 15 January for the autumn intake.' }),
    s('s05', 'Émile Boutmy Scholarship at Sciences Po', 'France', E, B, 'Partial Funding', 'Partial', {
      description: 'Merit-based tuition grant or reduction for non-EU undergraduate entrants.',
      academicRequirements: 'First-time applicant to a Sciences Po undergraduate program; very strong academic record and motivation.', minCgpa: 3.5,
      nationalityRequirements: 'Non-EU tax or residence status.', nat: { t: 'not', list: ['EU citizen'], extra: 'Non-EU tax or residence status must be confirmed.' },
      ageRequirements: 'No upper age limit; applicants are normally school leavers.', workExperienceRequirements: 'No work experience required.',
      requiredDocuments: 'Admission application documents, transcripts, essays, recommendation letter.',
      importantConditions: 'Awarded automatically on admission to eligible non-EU candidates; the amount depends on family income.',
      englishRequirements: 'IELTS 7.0+ / TOEFL 100+ for English-taught tracks.', deadline: 'Admission rounds close between December and February.' }),
    s('s06', 'NL Scholarship', 'Netherlands', E, B, 'Partial Funding', 'Partial', {
      description: 'Ministry-backed grant supporting first-year tuition for non-EEA international students at participating Dutch institutions.',
      academicRequirements: "Admission to a participating Bachelor's program; host institution GPA/English criteria; no prior EEA degree.", minCgpa: 3.0,
      nationalityRequirements: 'Non-EEA nationality.', nat: { t: 'not', list: ['EU citizen'], extra: 'EEA status must be confirmed.' },
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No work experience required.',
      requiredDocuments: 'Host admission documents, passport copy, proof of admission.',
      importantConditions: 'Application is made through the Dutch university, not directly; a one-time grant of €5,000.',
      englishRequirements: 'IELTS 6.0+ / TOEFL 80+ (varies by programme).', deadline: 'Set by each Dutch university; typically between January and May.' }),
    s('s07', 'American University Emerging Global Leader Scholarship', 'USA', N, B, 'Full / Need-Based', 'Full', {
      description: 'Targets international undergraduates committed to civic and social leadership with financial aid support.',
      academicRequirements: 'Strong secondary grades; demonstrated leadership or service.', minCgpa: 3.5,
      nationalityRequirements: 'Non-US citizen or permanent resident (favorable to those without dual citizenship).', nat: { t: 'not', list: ['American'] },
      ageRequirements: 'No upper age limit; first-year undergraduate applicants.', workExperienceRequirements: 'No work experience required; community leadership is valued.',
      requiredDocuments: 'Financial need documentation, application essays, transcripts, recommendation letters.',
      importantConditions: 'Awarded on admission and financial-need review; renewable with satisfactory academic progress.',
      englishRequirements: 'TOEFL 80+ / IELTS 6.5+ / Duolingo 105+ (test-optional policies may apply).', deadline: 'Early Action around 15 November; Regular Decision around 15 January.' }),
    s('s08', 'University of Oregon ICSP', 'USA', N, B, 'Partial Funding', 'Partial', {
      description: 'International Cultural Service Program offering partial tuition waivers in exchange for cultural service hours.',
      academicRequirements: 'Admission to University of Oregon; satisfactory academic standing.', minCgpa: 3.0,
      nationalityRequirements: 'F-1/J-1 or eligible international student status.', nat: { t: 'not', list: ['American'], extra: 'Visa/student status must be confirmed.' },
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No work experience required.',
      requiredDocuments: 'University of Oregon admission, ICSP application form, short essay.',
      importantConditions: 'Commitment to about 40 hours per term of cultural presentation and community service.',
      englishRequirements: 'Meets University of Oregon admission English requirement (TOEFL 80+ / IELTS 6.5+).', deadline: 'ICSP applications close around early January.' }),
    s('s09', 'Lester B. Pearson International Scholarship', 'Canada', N, B, 'Full Funding', 'Full', {
      description: 'University of Toronto merit award for outstanding international undergraduate entrants.',
      academicRequirements: 'High academic achievement; leadership or creativity; graduation by June of entry year.', minCgpa: 3.8,
      nationalityRequirements: 'International student requiring a study permit.', nat: { t: 'not', list: ['Canadian'] },
      ageRequirements: 'No upper age limit; applicants are in their final year of secondary school.', workExperienceRequirements: 'No work experience required.',
      requiredDocuments: 'High school nomination, transcripts, essays, school reference.',
      importantConditions: 'Only schools may nominate; fewer than 40 awards are granted each year.',
      englishRequirements: 'TOEFL 100+ / IELTS 6.5+ for admission to the University of Toronto.', deadline: 'Nomination deadline is around mid-November.' }),
    s('s10', 'Melbourne International Excellence Scholarship', 'Australia', O, B, 'Partial Funding', 'Partial', {
      description: 'Merit-based tuition fee reduction for high-achieving international undergraduates at the University of Melbourne.',
      academicRequirements: 'Unconditional undergraduate offer; top-tier academic results.', minCgpa: 3.5,
      nationalityRequirements: 'International citizen (not Australian/NZ citizen or PR).', nat: { t: 'not', list: ['Australian', 'New Zealander'] },
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No work experience required.',
      requiredDocuments: 'Offer letter, transcripts, scholarship application form.',
      importantConditions: 'Awards are made automatically to top-ranked applicants; the reduction is a partial tuition waiver.',
      englishRequirements: 'IELTS 6.5+ (no band below 6.0) or equivalent.', deadline: 'Aligned with the university admission closing dates.' }),
    s('s11', "Macquarie Vice-Chancellor's International Scholarships", 'Australia', O, B, 'Partial Funding', 'Partial', {
      description: "Partial tuition awards for international students starting Bachelor's (or Master's) degrees at Macquarie University.",
      academicRequirements: 'Offer of admission to Macquarie University; competitive academic scores.', minCgpa: 3.3,
      nationalityRequirements: 'International student status.', nat: { t: 'not', list: ['Australian'] }, levels: [B, M],
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No work experience required.',
      requiredDocuments: 'Offer letter, transcripts, short scholarship application.',
      importantConditions: 'Awards of 25–50% of tuition; a minimum academic average must be maintained.',
      englishRequirements: 'IELTS 6.5+ / TOEFL 83+ or equivalent.', deadline: 'Closes ahead of each intake (typically June and November).' }),

    s('s12', 'ADB-Japan Scholarship Program', 'Asia-Pacific (Japan & Partner Countries)', A, M, 'Full Funding', 'Full', {
      description: "Funds 1- to 2-year Master's study in economics, management, science, and technology for citizens of ADB developing member countries (including Bangladesh).",
      academicRequirements: "Bachelor's degree with strong academic record.", minCgpa: 3.0,
      nationalityRequirements: 'Citizenship in an eligible ADB developing member country (Bangladesh included).', nat: { t: 'bdListed' },
      ageRequirements: 'Under 35.', maxAge: 35,
      workExperienceRequirements: 'At least 2 years of full-time work experience.', minWorkYears: 2, fullTime: true,
      requiredDocuments: 'Transcripts, work-experience letters, two recommendation letters, admission to a partner institution.',
      importantConditions: 'Commitment to return home and contribute to national development.',
      englishRequirements: 'IELTS 6.5+ / TOEFL 90+ or equivalent.', deadline: 'Usually closes in late summer; check the ADB announcement.',
      fields: ['Economics', 'Business & Management', 'Science', 'Computer Science', 'Engineering'] }),
    s('s13', 'GKS Graduate Scholarship', 'South Korea', A, M, 'Full Funding', 'Full', {
      description: "Supports Master's degrees at Korean universities with tuition, stipend, and settlement support.",
      academicRequirements: "Bachelor's degree or expected graduation; GPA 80% or higher (about 2.64/4.0 or above).", minCgpa: 3.0,
      nationalityRequirements: 'Non-Korean citizenship (parents also non-Korean).', nat: { t: 'not', list: ['South Korean'], extra: 'Parents must also be non-Korean.' },
      ageRequirements: 'Under 40.', maxAge: 40, workExperienceRequirements: 'No work experience required.',
      requiredDocuments: 'Study plan, personal statement, recommendations, transcripts, medical and citizenship documents.',
      importantConditions: 'One year of Korean language training for Korean-medium programmes.',
      englishRequirements: 'IELTS 6.0+ / TOEFL 80+ for English-medium programmes.', deadline: 'Embassy track opens around February–March.' }),
    s('s14', 'Chinese Government Scholarship (CSC)', 'China', A, M, 'Full Funding', 'Full', {
      description: 'Covers tuition, campus housing, monthly stipend, and medical insurance at Chinese universities.',
      academicRequirements: "Bachelor's degree with good academic standing.", minCgpa: 3.0,
      nationalityRequirements: 'Non-Chinese citizen in good health.', nat: { t: 'not', list: ['Chinese'], extra: 'Good health must be confirmed.' },
      ageRequirements: 'Under 35.', maxAge: 35, workExperienceRequirements: 'No work experience required.',
      requiredDocuments: 'Study/research plan, transcripts, two recommendation letters, physical examination form.',
      importantConditions: 'Applicants apply through the CSC portal using the chosen university agency number.',
      englishRequirements: 'IELTS 6.0+ / TOEFL 80+ for English-taught programmes.', deadline: 'Applications generally run from January to April.' }),
    s('s15', 'Erasmus Mundus Joint Masters', 'European Union', E, M, 'Full Funding', 'Full', {
      description: "Joint Master's programs across multiple European universities with tuition participation and monthly living support.",
      academicRequirements: "Bachelor's degree (or final-year student graduating before start); consortium-specific GPA, subject, or language requirements.", minCgpa: 3.3,
      nationalityRequirements: 'Open to students of all nationalities; partner-country applicants compete for dedicated scholarships.', nat: { t: 'open' },
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No work experience required; relevant experience is an advantage.',
      requiredDocuments: 'CV, motivation letter, reference letters, transcripts, language certificate.',
      importantConditions: 'Study takes place in at least two European countries; each consortium runs its own application.',
      englishRequirements: 'IELTS 6.5+ / TOEFL 90+ is typical.', deadline: 'Most consortia close between October and January.' }),
    s('s16', 'Chevening Scholarships', 'United Kingdom', E, M, 'Full Funding', 'Full', {
      description: "UK government award funding one-year Master's degrees for future leaders with relevant work experience.",
      academicRequirements: "Undergraduate degree qualifying for UK Master's (upper second-class equivalent).", minCgpa: 3.0,
      nationalityRequirements: 'Citizen of an eligible country (Bangladesh included).', nat: { t: 'bdListed' },
      ageRequirements: 'No upper age limit.',
      workExperienceRequirements: 'At least 2 years (2,800 hours) of work experience.', minWorkYears: 2,
      requiredDocuments: 'Online application, two references, degree certificate, passport, four short essays.',
      importantConditions: 'Apply to three eligible UK courses with an unconditional offer by deadline; two-year home return commitment.',
      englishRequirements: 'IELTS 6.5+ (or the UK university requirement).', deadline: 'Applications usually open in August and close in early October.' }),
    s('s17', "Commonwealth Master's Scholarships", 'United Kingdom', E, M, 'Full Funding', 'Full', {
      description: "Supports Master's study in the UK for citizens of eligible Commonwealth countries (including Bangladesh).",
      academicRequirements: 'Relevant first degree (typically upper second class or higher); demonstrated development impact.', minCgpa: 3.3,
      nationalityRequirements: 'Citizen or permanent resident of an eligible Commonwealth country (Bangladesh included).', nat: { t: 'bdListed' },
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No fixed requirement; development impact is assessed.', workNone: true,
      requiredDocuments: 'Financial and application documentation, transcripts, references, development-impact statement.',
      importantConditions: 'Candidates are nominated through the Commonwealth Scholarship Commission portal and must show they cannot afford UK study.',
      englishRequirements: 'IELTS 6.5+ or the university requirement.', deadline: 'Typically closes in October.' }),
    s('s18', 'DAAD Development-Related Postgraduate Courses (EPOS)', 'Germany', E, M, 'Full Funding', 'Full', {
      description: 'Supports graduate study in Germany for applicants from developing countries in relevant development fields.',
      academicRequirements: "Bachelor's degree (usually top tier); English or German proficiency depending on course.", minCgpa: 3.0,
      nationalityRequirements: 'Citizen of a developing country (Bangladesh included).', nat: { t: 'bdListed' },
      ageRequirements: 'No upper age limit; the degree should be no more than six years old.',
      workExperienceRequirements: 'At least 2 years of relevant work experience.', minWorkYears: 2,
      requiredDocuments: 'Motivation letter, proof of work experience, CV, two references, degree certificate.',
      importantConditions: 'Return to the home country after the programme is expected.',
      englishRequirements: 'IELTS 6.5+ / TOEFL 90+ for English-taught courses.', deadline: 'Deadlines are course-specific, mainly between July and October.' }),
    s('s19', 'Fulbright Foreign Student Program', 'USA', N, M, 'Full Funding', 'Full', {
      description: "Bilateral exchange funding Master's study in the US, with coverage varying by country agreement.",
      academicRequirements: "Bachelor's degree or equivalent; strong academic record; English proficiency (TOEFL, IELTS, or Duolingo).", minCgpa: 3.4,
      nationalityRequirements: 'Citizenship/eligibility in a participating country (Bangladesh included).', nat: { t: 'bdListed' },
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No fixed minimum; relevant professional or volunteer experience is valued.', workNone: true,
      requiredDocuments: 'Study objectives, references, transcripts, personal statement, test scores.',
      importantConditions: 'Two-year home-country residency requirement after the programme (J-1 visa).', needsTest: true,
      englishRequirements: 'TOEFL 90+ / IELTS 6.5+ is typical.', deadline: 'Usually opens in spring for study starting the following year.' }),
    s('s20', 'PEO International Peace Scholarship', 'USA & Canada', N, M, 'Partial Funding', 'Partial', {
      description: 'Supports international women pursuing graduate degrees in the United States or Canada.',
      academicRequirements: 'Full-time admission to a graduate program.', minCgpa: 3.0,
      nationalityRequirements: 'Female non-citizen/non-PR of US or Canada.', nat: { t: 'not', list: ['American', 'Canadian'] }, female: true,
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No work experience required.',
      requiredDocuments: 'Proof of partial funding, admission letter, nomination form, references.',
      importantConditions: 'Commitment to return home; awards are partial and need other funding.',
      englishRequirements: 'Meets the host university admission requirement.', deadline: 'Applications are due by 31 December.' }),
    s('s21', 'Australia Awards Scholarships', 'Australia', O, M, 'Full Funding', 'Full', {
      description: "Australian government awards supporting Master's study in Australia for priority partner and Indo-Pacific countries (including Bangladesh).",
      academicRequirements: 'Relevant academic qualifications; English and visa eligibility.', minCgpa: 3.0,
      nationalityRequirements: 'Citizenship/residency in an eligible partner country (Bangladesh included).', nat: { t: 'bdListed' },
      ageRequirements: 'Minimum age of 18; no upper limit.',
      workExperienceRequirements: 'Work experience and development alignment per country profile (usually 2 years).', workVaries: true,
      requiredDocuments: 'Application form, transcripts, employer reference, English test, passport.',
      importantConditions: 'Return to the home country for at least two years after study.',
      englishRequirements: 'IELTS 6.5+ (no band below 6.0) for most courses.', deadline: 'Usually opens in February and closes in April.' }),
    s('s22', 'Australia for ASEAN Scholarships', 'Australia', O, M, 'Full Funding', 'Full', {
      description: 'Targeted postgraduate awards exclusively for eligible applicants from ASEAN member states.',
      academicRequirements: 'Qualifying degree; leadership potential.', minCgpa: 3.0,
      nationalityRequirements: 'Citizenship in an eligible ASEAN country (Bangladesh is NOT an ASEAN member).', nat: { t: 'asean' },
      ageRequirements: 'Minimum age of 18; no upper limit.', workExperienceRequirements: 'No fixed minimum; leadership potential is assessed.', workNone: true,
      requiredDocuments: 'Application form, transcripts, references, English test, offer from an Australian university.',
      importantConditions: 'Applicants must be nationals of an ASEAN member state.',
      englishRequirements: 'IELTS 6.5+ or equivalent.', deadline: 'Typically opens in the first half of the year.' }),
    s('s23', 'University of Sydney International Stipend Scholarship (USYDIS)', 'Australia', O, M, 'Partial / Stipend', 'Partial', {
      description: "Supports international research Master's (and PhD) candidates with living stipend support.",
      academicRequirements: "Unconditional offer or enrollment in a research Master's or PhD at University of Sydney; strong research/academic merit.", minCgpa: 3.5,
      nationalityRequirements: 'International applicant.', nat: { t: 'not', list: ['Australian'] },
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No work experience required; research record is assessed.',
      requiredDocuments: 'Admission offer, transcripts, research proposal, referee reports, CV.',
      importantConditions: 'Stipend only; tuition must be funded separately or through another award.',
      englishRequirements: 'IELTS 6.5+ (no band below 6.0) or equivalent.', deadline: 'Rounds typically close around October and May.' }),

    s('s24', 'Singapore International Graduate Award (SINGA)', 'Singapore', A, P, 'Full Funding', 'Full', {
      description: 'Funds PhD research in science and engineering at leading Singapore institutions with tuition and monthly stipend.',
      academicRequirements: "Strong Bachelor's or Master's academic record; research interest; written and spoken English proficiency.", minCgpa: 3.5,
      nationalityRequirements: 'International applicant (not Singapore citizen or PR).', nat: { t: 'not', list: ['Singaporean'] },
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No work experience required; research experience is an advantage.',
      requiredDocuments: 'Transcripts, statement/CV, two referee reports.',
      importantConditions: 'Awardees are placed at NUS, NTU, SUTD or A*STAR partner institutes.',
      englishRequirements: 'IELTS 6.5+ / TOEFL 90+ (waived for English-medium degrees in some cases).', deadline: 'Two rounds yearly, around June and December.', fields: ['Science', 'Engineering', 'Computer Science'] }),
    s('s25', "Nanyang President's Graduate Scholarship (NPGS)", 'Singapore', A, P, 'Full Funding', 'Full', {
      description: 'Competitive PhD award at NTU offering stipend, conference/research allowances, and fee support.',
      academicRequirements: 'Strong academic credentials and research potential; admission to an eligible NTU PhD program.', minCgpa: 3.6,
      nationalityRequirements: 'Open to international and local graduates.', nat: { t: 'open' },
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No work experience required; a research track record is preferred.',
      requiredDocuments: 'Referee reports, research proposal, transcripts, CV.',
      importantConditions: 'Awarded to top-ranked PhD applicants; selection is highly competitive.',
      englishRequirements: 'IELTS 6.5+ / TOEFL 90+.', deadline: 'Applications generally close in June and December.' }),
    s('s26', 'CSC Doctoral Scholarships', 'China', A, P, 'Full Funding', 'Full', {
      description: 'Covers tuition, accommodation, monthly stipend, and medical insurance for PhD candidates in China.',
      academicRequirements: "Master's degree or equivalent.", needsMasters: true, minCgpa: 3.2,
      nationalityRequirements: 'Non-Chinese citizen in good health.', nat: { t: 'not', list: ['Chinese'], extra: 'Good health must be confirmed.' },
      ageRequirements: 'Under 40.', maxAge: 40, workExperienceRequirements: 'No work experience required.',
      requiredDocuments: 'Research proposal, transcripts, two recommendation letters, physical examination form.',
      importantConditions: 'A supervisor acceptance letter strengthens the application.',
      englishRequirements: 'IELTS 6.5+ / TOEFL 85+ for English-taught programmes.', deadline: 'Applications generally run from January to April.' }),
    s('s27', 'Swiss Government Excellence Scholarships (SGES)', 'Switzerland', E, P, 'Full Funding', 'Full', {
      description: 'Supports PhD research at Swiss public universities with monthly stipend and tuition waiver.',
      academicRequirements: "Master's degree before start; confirmation/support from a Swiss university professor.", needsMasters: true, minCgpa: 3.5,
      nationalityRequirements: 'Citizen of an eligible country (Bangladesh included).', nat: { t: 'bdListed' },
      ageRequirements: 'Under 35.', maxAge: 35, workExperienceRequirements: 'No work experience required.',
      requiredDocuments: 'Research proposal, CV, language/academic certificates, supervisor letter.',
      importantConditions: 'Applications are submitted through the Swiss embassy or the national authority.',
      englishRequirements: 'English or French/German/Italian proficiency as the host university requires.', deadline: 'Usually closes in September–November.' }),
    s('s28', 'Marie Skłodowska-Curie Actions (MSCA) Doctoral Networks', 'Europe', E, P, 'Full Funding', 'Full', {
      description: 'Funds early-stage doctoral researchers across European consortiums with mobility and research allowances.',
      academicRequirements: 'Early-stage researcher without a prior doctoral degree; relevant degree; application to a specific funded network project.', minCgpa: 3.3,
      nationalityRequirements: 'Open to all nationalities, subject to the transnational mobility rule.', nat: { t: 'open' },
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No work experience required; applicants must not hold a doctorate.',
      requiredDocuments: 'CV, motivation letter, reference letters, transcripts.',
      importantConditions: 'Transnational mobility rule: applicants must not have lived in the host country for more than 12 months in the previous 3 years.',
      englishRequirements: 'IELTS 6.5+ / TOEFL 90+ or equivalent.', deadline: 'Each network sets its own date; many close between November and February.' }),
    s('s29', 'Salaried University PhD Positions (Netherlands & Sweden)', 'Netherlands & Sweden', E, P, 'Full Funding (Salaried)', 'Full', {
      description: 'Employment-based doctoral researcher roles at public universities with full salary and benefits.',
      academicRequirements: "Relevant Master's degree or equivalent; strong academic/research fit for advertised project; English proficiency.", needsMasters: true, minCgpa: 3.3,
      nationalityRequirements: 'Open to all nationalities.', nat: { t: 'open' },
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No work experience required; research experience is an advantage.',
      requiredDocuments: 'CV, proposal/motivation, interviews, references, degree certificates.',
      importantConditions: 'Positions are advertised individually and are paid as employment contracts.',
      englishRequirements: 'IELTS 6.5+ / TOEFL 90+.', deadline: 'Rolling; each vacancy has its own closing date.' }),
    s('s30', 'Fulbright Foreign Student PhD Track', 'USA', N, P, 'Full Funding', 'Full', {
      description: 'Supports doctoral study or dissertation research in the US through participating binational commissions or embassies.',
      academicRequirements: 'Relevant degree background; strong research/academic record; English test scores.', needsTest: true, minCgpa: 3.5,
      nationalityRequirements: 'Eligibility in a participating country (Bangladesh included).', nat: { t: 'bdListed' },
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No fixed minimum; research or teaching experience is valued.', workNone: true,
      requiredDocuments: 'Research statement, references, transcripts, test scores.',
      importantConditions: 'Two-year home-country residency requirement after the programme.',
      englishRequirements: 'TOEFL 100+ / IELTS 7.0+ is typical.', deadline: 'Usually opens in spring for the following year.' }),
    s('s31', 'Institutional PhD Fellowships & TA/RA Assistantships', 'USA & Canada', N, P, 'Full Funding', 'Full', {
      description: 'Funding packages at research universities combining tuition waivers with stipends or teaching/research assistantship pay.',
      academicRequirements: "Bachelor's and/or Master's degree (varies by program); strong GPA; English scores if required.", minCgpa: 3.3,
      nationalityRequirements: 'Open to international applicants.', nat: { t: 'open' },
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No work experience required; research experience helps.',
      requiredDocuments: 'Statement of purpose, letters of recommendation, supervisor/department selection, transcripts, GRE where required.',
      importantConditions: 'Funding is awarded by the department on admission and depends on satisfactory progress.',
      englishRequirements: 'TOEFL 90–100+ / IELTS 7.0+ depending on the university.', deadline: 'Most departments close between December and January.' }),
    s('s32', 'Australian Government Research Training Program (RTP)', 'Australia', O, P, 'Full Funding', 'Full', {
      description: 'Supports international doctoral candidates through participating Australian universities.',
      academicRequirements: "Admission to an eligible Higher Degree by Research (HDR) program; strong academic/research track record (e.g., Honours or Master's with research).", minCgpa: 3.7,
      nationalityRequirements: 'International doctoral candidates.', nat: { t: 'not', list: ['Australian'] },
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No work experience required; research output is assessed.',
      requiredDocuments: 'Research proposal, transcripts, referee reports, publications list, CV.',
      importantConditions: 'Awarded competitively by the university on research merit.',
      englishRequirements: 'IELTS 6.5+ (no band below 6.0) or equivalent.', deadline: 'Rounds vary by university, often around October and May.' }),
    s('s33', 'University of Sydney International Stipend Scholarship (USYDIS – PhD Track)', 'Australia', O, P, 'Partial / Stipend', 'Partial', {
      description: 'Living stipend support for international PhD candidates at the University of Sydney.',
      academicRequirements: 'Admission/enrollment in a University of Sydney research doctorate; competitive academic/research ranking.', minCgpa: 3.5,
      nationalityRequirements: 'International applicant.', nat: { t: 'not', list: ['Australian'] },
      ageRequirements: 'No upper age limit.', workExperienceRequirements: 'No work experience required; research record is assessed.',
      requiredDocuments: 'Admission offer, transcripts, research proposal, referee reports.',
      importantConditions: 'Stipend only; tuition must be funded separately or through another award.',
      englishRequirements: 'IELTS 6.5+ (no band below 6.0) or equivalent.', deadline: 'Rounds typically close around October and May.' })
  ];

  /* Which filter countries each multi-country record belongs to */
  SM.countryTags = function (sch) {
    const map = { 'Asia-Pacific (Japan & Partner Countries)': ['Japan'], 'USA & Canada': ['USA', 'Canada'],
      'Netherlands & Sweden': ['Netherlands', 'Sweden'] };
    return map[sch.country] || [sch.country];
  };
  SM.ALL_COUNTRY_FILTERS = [...new Set(SM.SEED_SCHOLARSHIPS.flatMap(x => SM.countryTags(x)))].sort();
})(window.SM);
