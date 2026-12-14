# Career Path Readiness

An AI-assisted career readiness platform for graduating college students seeking entry-level corporate (white-collar, office-based) roles in the Philippines. Diagnostic and preparation only — never placement.

## Language

### Population & intake

**Discipline Track**:
One of the broad office-based groupings (from the study scope's "office-based discipline tracks") that organizes the career catalog and the student's intake. Students pick a track, then a major within it.
_Avoid_: strand, SHS strand (retired with the old scope)

**Major**:
The specific baccalaureate degree program a student is completing, within a discipline track (e.g., BS Information Technology under Computer & IT).
_Avoid_: course (collides with learning courses — Coursera-style recommendations are a different concept)

**Target Role**:
The specific entry-level corporate occupation a student is preparing to enter. Every diagnostic, gap, and recommendation is computed against one target role at a time.
_Avoid_: dream job, career goal (a goal is a stated intention; the target role is the working assumption the system scores against)

### Competency & evidence

**Career Readiness**:
A graduating student's demonstrated foundation of competencies for workplace success — the NACE college-graduate construct, PH-contextualized. A foundation, not a hiring prediction.
_Avoid_: employability (vaguer), job-readiness (implies an outcome promise)

**Competency Framework**:
The layered, citable source of truth for what skills each role requires. Layers: PSOC (occupational anchor) → PSF (role-level skills, covered sectors) → TESDA office qualifications + O*NET/ESCO (declared gap-fillers where PSF has no sector) → PSF Enabling Skills + NACE (cross-cutting competencies) → CHED CMOs (academic anchor) → DOLE-BLE forecast (demand-side justification for role selection).
_Avoid_: skillset framework, skills taxonomy (panel shorthand, not a defined term)

**Application Materials Diagnostic (AM)**:
The AR channel's measuring feature — one flow in Prep: the student uploads their own resume and cover letter, **each uploadable and checkable independently** (per-file runs, latest counts per file; a combined pass stays available). Per-file deterministic checklists with tiered feedback. Feedback-only: it never writes materials and never claims "ATS-pass". The employer name is optional; the role anchor is the declared Target Role.
_Avoid_: resume builder, ATS checker, material writer

**Cover-Letter Check**:
The letter half of the AM: parse-pass × keyword-role alignment vs the Target Role's skill map, plus structural checks (salutation present · employer named · closing ask present · 250–500-word band). Not a letter generator — a tailoring checker over the student's own text; the employer field is optional (omitted = employer check honestly "not evaluated"); change of employer = re-run, latest counts.
_Avoid_: generic letter, generated cover letter, writing assistant

**Professional Presence**:
The student's declared, findable professional identity — LinkedIn URL plus a professional contact email — carried in Profile → Credentials as a machine-verified entry (stamp: "link-verified", automatic and timestamped; distinct from counselor-audited certifications). A private profile records the honest sub-result "resolves, content not machine-verifiable".
_Avoid_: LinkedIn clone, social media audit, personal brand score

**Skills Gap**:
The difference between the skills the target role requires (per the Competency Framework) and the student's currently evidenced skills. Gaps are tiered and drive the learning pathway.
_Avoid_: weakness, deficiency

**Skill Map**:
The per-role skill inventory the diagnostics measure against — each row carries a source-verbatim skill name, a tier (core = directly serves the role's primary purpose; secondary = supporting), a descriptor (source text where printed), verbatim task anchors, and resource linkage. Nothing in it is invented: names, levels, and tasks quote a recorded primary source.
_Avoid_: skill list, syllabus

**Learning Resource**:
A credible learning pointer attached to a skill row — free/credible online courses, certificates, official docs, and text-based resources; books may be commercial (purchase, labeled). Sourcing is international-first: no residency constraint, and a PH-learner note is attached only where it genuinely matters. Every resource is access-verified at recording time and cites its source.
_Avoid_: recommendation, link dump

**AI-Assisted**:
The system's AI division of labor: deterministic engines compute all scores, rankings, and gaps; the LLM writes only the explanatory layer (suggestion framing, step rationale, plan narrative), with template fallback when unavailable.
_Avoid_: "AI recommends/decides" phrasing (implies the AI picks outcomes)

**Labor Market Insights**:
Curated reference content per role — occupational definition (PSOC), demand outlook (DOLE-BLE forecast), PH salary context (JobStreet) — grounding why the catalog's roles and their skills matter.
_Avoid_: job market trends, salary guide

**Readiness Channels**:
The four measured dimensions of the index: Skill Progress (SP), Training & Experience Progress (TP), Application Readiness (AR), and Career Clarity (CC). (ES dropped with the competency assessment, ADR 0007.) Each channel is a distinct question about the student that the others cannot substitute for. AR (formerly AIR) measures whether the student's application materials get past automated screening into human hands; interview performance is a documented post-defense roadmap item.
_Avoid_: rubric criteria (the rubric is the formula; the channels are what it measures)

**Career Readiness Index**:
The composite diagnostic score (0–100): a formative sum of the four weighted Readiness Channels, signifying measured distance-to-role. Not a grade, not a hiring probability.
_Avoid_: readiness percentage (implies mastery), career score

**Diagnostic Tool**:
The system's scope boundary: it assesses, explains, and prepares. It never matches students to employers, processes applications, or guarantees employment, internship, or hiring outcomes.
_Avoid_: recommendation engine language that implies determinism ("the AI says you should be X")

### Application materials

**ATS-friendly**:
Formatting practices that keep a resume machine-readable — text-based content, standard section titles, no content-in-images/text-boxes. A property of formatting, verified by parseability; never a claim about outcomes.
_Avoid_: "ATS pass", "ATS-proof" (outcome claims — the system never guarantees a specific employer's system accepts anything)

### Roles & accounts

**Student**:
The signed-in person the system diagnoses and prepares — a graduating college student pursuing entry-level corporate roles. All app surfaces render the signed-in Student's own data.
_Avoid_: user (ambiguous — could mean any role), learner

**Counselor**:
The staff role — an academic adviser or guidance counselor who signs into the Admin surface to monitor a graduating cohort and audit declared Credentials. "Admin" names the surface, not a person; the person is always a Counselor. A Counselor's view is jurisdiction-scoped: they see only Students in the Sections/Blocks assigned to them, and one Counselor may hold many Sections.
_Avoid_: admin (as a person — collides with System Admin), superuser

**Year Level**:
The student's standing in the program (1st–4th year). The college-scope replacement for grade level; cohort groupings build on it.
_Avoid_: grade level (retired SHS vocabulary)

**Campus**:
The institution (school campus) whose data space a Student or Counselor belongs to. The intended unit of data isolation for multi-campus deployment — each campus's students, counselors, and sections are isolated from every other's.
_Avoid_: school (vague), university (presumes size)

**System Admin**:
The site-operator role held by the study team — manages accounts, seeds demo data, and maintains site health. Distinct from the Counselor; invisible to students.
_Avoid_: admin (unqualified), developer account

**Counselor Application**:
A first-time Google identity's recorded declaration that Counselor authority is sought over cohort audits. The privilege is granted by a named System Admin from the admin queue (rows carry decided_by/decided_at — the trail survives the void). Before approval the identity holds zero access.
_Avoid_: self-registration (staff are provisioned, never self-registered)

**Role Picker**:
The state machine at /welcome for a session-without-profile: student declares and activates in place; counselor declares and waits (pending). Rejected applications re-enter pending with a corrected note — upsert, one row per user, no history.
_Avoid_: self-declared role (role never comes from the pick alone)

**Credential**:
An externally earned, evidence-carrying entry a Student declares (Profile → Credentials): a certification, an internship/job, or a personal project/org role. Entries declare skills from the framework vocabulary across all four discipline tracks; with evidence attached, a Credential is auditable by a Counselor, and once verified it counts as a verified skill and closes gaps like a platform completion does.
_Avoid_: achievement, qualification, badge (gamified connotation)
