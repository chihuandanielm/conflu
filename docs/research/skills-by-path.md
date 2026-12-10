# Which skills each end goal and major calls for (audit M04)

Checked 2026-12-10. Data: `data/skill-relevance.json` (data 2026.12.10-8; stand-in rule for paths 2026.12.10-9, for majors 2026.12.10-10 and -11). Generator: `scripts/skill-demand.ts`.
Tests: `test/skill-relevance.test.ts`, `src/app/intake/skills.test.ts`, `src/app/intake/IntakeFlow.test.tsx`.

## The problem

The intake's skills step showed the same first 8 skills to nearly every student, ranked by the planning goals each
skill completes. A nursing student saw Excel, Python, SQL and Tableau first, and "Professional writing" sat behind
"+ more". The owner asked for a ranking based on what each student's end goal and major actually demand, with the end
goal leading because it need not match the major.

## Sources

- **O*NET 31.0 database** (U.S. Department of Labor, Employment and Training Administration), downloaded on
  2026-12-10 from https://www.onetcenter.org/database.html, used under CC BY 4.0. Files:
  - `essential_skills.csv` (Writing 2.A.1.c, Speaking 2.A.1.d, Science 2.A.1.f; importance scale IM, 1 to 5),
  - `transferable_skills.csv` (Programming 2.B.3.e),
  - `knowledge.csv` (Economics and Accounting 2.C.1.c, Foreign Language 2.C.7.b),
  - `software_skills.csv` (each occupation's software, with O*NET's **Hot Technology** flag, software often named
    in job postings across the economy, and **In Demand** flag, software often named in postings for *this*
    occupation),
  - `occupation_data.csv` (titles).
  Each occupation's page on www.onetonline.org (`https://www.onetonline.org/link/summary/<code>`) is cited in the data.
- **O*NET CIP to O*NET-SOC crosswalk** (2020 CIP to O*NET-SOC 2019),
  https://www.onetcenter.org/crosswalks/cip/Education_CIP_to_ONET_SOC.xlsx: the occupations each major (by its CIP
  code in `data/majors.json`) leads to.
- **BLS Occupational Outlook Handbook**, the "Important Qualities" part of "How to Become One", one page per path. These
  pages refuse automated requests from this sandbox (www.bls.gov answers 403), so each was read through a web search
  limited to bls.gov. In the data each citation says `"via": "search limited to bls.gov"` and
  `"state": "search-confirmed"`, the way the resource files cite sites that refuse automated checks. Where the
  search returned only part of a page, or an older copy, the citation's `note` says so (Industrial Engineers,
  Dentists, Interpreters and Translators, High School Teachers). BLS confirms; it does not rank.
- No professional bodies (AACN, ABET, AICPA and so on) were used: O*NET and BLS covered every path, so none was
  needed. No blogs, job boards or career-advice sites were used.

## The intake's skills, as O*NET measures them

Only the intake's 18 existing options are ranked. Each is tied to one O*NET measure:

| Intake skill | O*NET measure | Kind |
|---|---|---|
| Excel (lookups, pivots) | Software: Microsoft Excel | software |
| Financial modeling | Knowledge: Economics and Accounting (2.C.1.c) | rated |
| Python | Software: Python | software |
| SQL | Software: Structured query language SQL (both O*NET spellings) | software |
| Tableau or Power BI | Software: Tableau, Microsoft Power BI | software |
| R or SPSS | Software: R, IBM SPSS Statistics | software |
| Data structures and algorithms practice | Skill: Programming (2.B.3.e) | rated |
| Git | Software: Git, GitHub, GitLab | software |
| CAD (SOLIDWORKS, Onshape) | Software category: Computer aided design CAD software | software |
| MATLAB | Software: The MathWorks MATLAB | software |
| Figma | Software: Figma | software |
| Google Ads/Analytics, HubSpot | Software: Google Ads, Google Analytics, HubSpot software | software |
| Public speaking | Skill: Speaking (2.A.1.d) | rated |
| Professional writing | Skill: Writing (2.A.1.c) | rated |
| A second language | Knowledge: Foreign Language (2.C.7.b) | rated |
| Lab techniques | Skill: Science (2.A.1.f) | rated |
| Security labs or CTFs | Software categories: Network security and VPN equipment software; Network security or VPN management software | software |
| Bloomberg Market Concepts | Software: Bloomberg Professional | software |

Three are proxies, because O*NET has no measure with the intake's exact meaning. Science ("using scientific rules and
methods") stands in for lab techniques. Programming stands in for data structures and algorithms practice. Economics and Accounting
knowledge stands in for financial modeling. O*NET's "Financial analysis software" category was tried first and
dropped: it is mostly cost-estimating and ERP tools. Onshape is not in O*NET; the CAD category (AutoCAD, SolidWorks,
CATIA, Creo and others) stands for it.

## How skills were ranked

**For a path.** Each path names the O*NET occupations it leads to (1 to 3, chosen from the path's description and
its usual entry roles; listed in the table below). For each skill and occupation:

- a rated skill is **tier 1** at importance 4.0 or more (O*NET's "Very important"), **tier 2** at 3.5, **tier 3** at
  3.0 ("Important"), and doesn't count below 3.0;
- software is **tier 1** when O*NET flags it In Demand for the occupation, and **tier 3** when O*NET lists it without
  that flag. Hot Technology is recorded but doesn't rank, since it describes the whole economy, not the occupation.

A skill takes its best tier across the path's occupations. **Shown first**: every rated skill that counts, and In
Demand software. Listed software without the flag leads "+ more". Order: tier, then importance, then how many of the
path's occupations flag it In Demand, then the intake's own order.

**Stand-in skills** (M04 review, data 2026.12.10-9). A stand-in measures something near the intake's skill, not
the skill itself, so at 3.0 it put skills first where they don't belong: Financial modeling for pre-med, human
resources and nonprofit management, algorithms practice for UX design, Lab techniques for AI and machine learning.
On a path a stand-in now shows first only at importance **3.5 or above**, and:

- Financial modeling only on business and finance paths (area `business-finance`);
- Data structures and algorithms practice only on Software engineering, Data analytics and data science, AI and
  machine learning engineering, and Game development and interactive media;
- Lab techniques on any path.

Below that, or off those paths, the stand-in isn't listed for the path and sits with the rest under "+ more". This
took one stand-in off each of 15 paths: Financial modeling from Data analytics, Medicine, Management consulting
(3.48), Human resources, Healthcare administration and Nonprofit and public management; algorithms practice from UX
design, Medical devices and biotech, and IT infrastructure; Lab techniques from Pharmacist, AI and machine learning,
Electrical and hardware engineering, Registered dietitian, Genetic counseling and Clinical research.

Four of these had a direct O*NET measure pointing the other way. They were reported, and the owner kept all four
removals:

| Path | Stand-in it lost | Direct O*NET measure | Decision |
|---|---|---|---|
| Pharmacist | Lab techniques (Science 3.12) | Knowledge: Chemistry 4.11, Biology 4.36 (Pharmacists 29-1051.00) | Decided by owner 2026-12-10: removal kept. Chemistry and Biology ratings measure subject knowledge, not bench work. |
| Registered dietitian | Lab techniques (Science 3.25) | Knowledge: Biology 4.41 (Dietitians and Nutritionists 29-1031.00) | Decided by owner 2026-12-10: removal kept. The Biology rating measures subject knowledge, not bench work. |
| Genetic counseling | Lab techniques (Science 3.00) | Knowledge: Biology 4.80 (Genetic Counselors 29-9092.00) | Decided by owner 2026-12-10: removal kept. The Biology rating measures subject knowledge, not bench work. |
| IT infrastructure, cloud, and support | Algorithms practice (Programming 3.50, not a coding path) | Software: Python and PowerShell In Demand (Network and Computer Systems Administrators 15-1244.00) | Decided by owner 2026-12-10: removal kept. Python already shows first there. |

None of the six paths that lost Financial modeling has financial analysis or accounting software flagged In Demand.

**Stand-ins from a major** (owner decisions 2026-12-10, data 2026.12.10-10 and 2026.12.10-11). Majors follow the same
stricter rule as paths. A major adds a stand-in when its O*NET element is **3.5 or above** either

- in **at least half** of the major's ranked occupations, or
- in the major's **main occupation**: the O*NET occupation named after the major's field (Chemists for Chemistry,
  Biologists for Biological Sciences; the owner named Software Developers for Computer Science and Data Scientists for
  Data Science). It is recorded as `mainOccupation`, with its O*NET OnLine page, in `data/skill-relevance.json`.

and only from the right majors, mapped by the major's `cluster` in `data/majors.json` (the data has no `area` field
for majors; `cluster` is the major's area):

| Stand-in | Majors that may add it | Majors in the group |
|---|---|---|
| Financial modeling | cluster `business` | Finance, Accounting, Marketing, Supply Chain, Economics, Human Resource Management, Leadership and Management, Business Analytics and IT, Information Systems, Labor and Employment Relations, Sport Management |
| Data structures and algorithms practice | cluster `tech-engineering`, and at least half of the ranked occupations are software or data roles (SOC 15-) | Computer Science, Information Technology, Mathematics, Statistics, Data Science |
| Lab techniques | any major | all |

The main occupation only adds a stand-in; every other skill still needs half the major's occupations.

**Main occupations.** 38 majors have one. The columns give the main occupation's importance for each stand-in's
element; "Adds through it" names the stand-ins the major gets only because of it (the others meet the half rule, or
aren't allowed for the major's group):

| Major | Main occupation (O*NET) | Science | Programming | Economics and Accounting | Adds through it |
|---|---|---|---|---|---|
| Computer Science | [15-1252.00 Software Developers](https://www.onetonline.org/link/summary/15-1252.00) | 2.12 | 4.00 | 2.47 | Algorithms practice |
| Mechanical Engineering | [17-2141.00 Mechanical Engineers](https://www.onetonline.org/link/summary/17-2141.00) | 3.75 | 2.38 | 2.39 | Lab techniques |
| Biomedical Engineering | [17-2031.00 Bioengineers and Biomedical Engineers](https://www.onetonline.org/link/summary/17-2031.00) | 3.88 | 3.12 | 2.09 | Lab techniques |
| Biological Sciences | [19-1029.04 Biologists](https://www.onetonline.org/link/summary/19-1029.04) | 4.62 | 3.00 | 2.20 | Lab techniques |
| Nursing | [29-1141.00 Registered Nurses](https://www.onetonline.org/link/summary/29-1141.00) | 2.88 | 1.62 | 1.74 | — |
| Pharmacy (PharmD) | [29-1051.00 Pharmacists](https://www.onetonline.org/link/summary/29-1051.00) | 3.12 | 1.50 | 2.18 | — |
| Exercise Science | [29-1128.00 Exercise Physiologists](https://www.onetonline.org/link/summary/29-1128.00) | 2.88 | 1.75 | 1.80 | — |
| Accounting | [13-2011.00 Accountants and Auditors](https://www.onetonline.org/link/summary/13-2011.00) | 1.25 | 2.00 | 4.38 | — |
| Supply Chain Management | [11-3071.04 Supply Chain Managers](https://www.onetonline.org/link/summary/11-3071.04) | 1.12 | 1.62 | 3.81 | Financial modeling |
| Economics | [19-3011.00 Economists](https://www.onetonline.org/link/summary/19-3011.00) | 1.88 | 2.12 | 4.46 | Financial modeling |
| Political Science | [19-3094.00 Political Scientists](https://www.onetonline.org/link/summary/19-3094.00) | 2.62 | 1.50 | 2.42 | — |
| Mathematics | [15-2021.00 Mathematicians](https://www.onetonline.org/link/summary/15-2021.00) | 3.62 | 2.50 | 1.80 | Lab techniques |
| Sociology | [19-3041.00 Sociologists](https://www.onetonline.org/link/summary/19-3041.00) | 3.12 | 1.75 | 1.85 | — |
| Biochemistry | [19-1021.00 Biochemists and Biophysicists](https://www.onetonline.org/link/summary/19-1021.00) | 4.75 | 2.25 | 1.70 | — |
| Health Administration | [11-9111.00 Medical and Health Services Managers](https://www.onetonline.org/link/summary/11-9111.00) | 2.50 | 2.00 | 3.30 | — |
| Chemical Engineering | [17-2041.00 Chemical Engineers](https://www.onetonline.org/link/summary/17-2041.00) | 4.12 | 2.25 | 2.57 | Lab techniques |
| Chemistry | [19-2031.00 Chemists](https://www.onetonline.org/link/summary/19-2031.00) | 4.12 | 2.12 | 2.00 | Lab techniques |
| Music | [27-2042.00 Musicians and Singers](https://www.onetonline.org/link/summary/27-2042.00) | 1.12 | 1.25 | 1.54 | — |
| Anthropology | [19-3091.00 Anthropologists and Archeologists](https://www.onetonline.org/link/summary/19-3091.00) | 3.00 | 1.50 | 1.80 | — |
| Environmental Sciences | [19-2041.00 Environmental Scientists and Specialists, Including Health](https://www.onetonline.org/link/summary/19-2041.00) | 4.00 | 2.00 | 1.81 | Lab techniques |
| Dance | [27-2031.00 Dancers](https://www.onetonline.org/link/summary/27-2031.00) | 1.00 | 1.00 | 2.11 | — |
| Civil Engineering | [17-2051.00 Civil Engineers](https://www.onetonline.org/link/summary/17-2051.00) | 3.75 | 1.88 | 2.81 | Lab techniques |
| Industrial Engineering | [17-2112.00 Industrial Engineers](https://www.onetonline.org/link/summary/17-2112.00) | 2.12 | 1.88 | 2.56 | — |
| Plant Science | [19-1013.00 Soil and Plant Scientists](https://www.onetonline.org/link/summary/19-1013.00) | 4.00 | 2.12 | 2.38 | Lab techniques |
| Graphic Design | [27-1024.00 Graphic Designers](https://www.onetonline.org/link/summary/27-1024.00) | 1.12 | 2.12 | 2.32 | — |
| Food Science | [19-1012.00 Food Scientists and Technologists](https://www.onetonline.org/link/summary/19-1012.00) | 3.88 | 1.50 | 2.50 | — |
| Nutritional Sciences | [29-1031.00 Dietitians and Nutritionists](https://www.onetonline.org/link/summary/29-1031.00) | 3.25 | 1.75 | 2.28 | — |
| Urban Planning and Design | [19-3051.00 Urban and Regional Planners](https://www.onetonline.org/link/summary/19-3051.00) | 2.62 | 1.75 | 2.56 | — |
| Statistics | [15-2041.00 Statisticians](https://www.onetonline.org/link/summary/15-2041.00) | 3.50 | 3.00 | 2.24 | Lab techniques |
| Art and Visual Arts | [27-1013.00 Fine Artists, Including Painters, Sculptors, and Illustrators](https://www.onetonline.org/link/summary/27-1013.00) | 1.00 | 1.62 | 2.02 | — |
| History | [19-3093.00 Historians](https://www.onetonline.org/link/summary/19-3093.00) | 2.62 | 1.38 | 1.63 | — |
| Physics | [19-2012.00 Physicists](https://www.onetonline.org/link/summary/19-2012.00) | 4.88 | 3.75 | 1.70 | Lab techniques |
| Data Science | [15-2051.00 Data Scientists](https://www.onetonline.org/link/summary/15-2051.00) | 2.50 | 3.75 | 1.84 | Algorithms practice |
| Journalism and Media Studies | [27-3023.00 News Analysts, Reporters, and Journalists](https://www.onetonline.org/link/summary/27-3023.00) | 1.12 | 1.75 | 2.08 | — |
| Aerospace Engineering | [17-2011.00 Aerospace Engineers](https://www.onetonline.org/link/summary/17-2011.00) | 4.00 | 2.12 | 1.74 | — |
| Animal Science | [19-1011.00 Animal Scientists](https://www.onetonline.org/link/summary/19-1011.00) | 4.00 | 2.00 | 2.43 | Lab techniques |
| Genetics | [19-1029.03 Geneticists](https://www.onetonline.org/link/summary/19-1029.03) | 4.12 | 1.88 | 1.57 | — |
| Labor and Employment Relations | [13-1075.00 Labor Relations Specialists](https://www.onetonline.org/link/summary/13-1075.00) | 1.00 | 1.25 | 2.52 | — |

**No clear main occupation** (36 majors; they stay on the half rule): Information Technology and Informatics, Psychology, Neuroscience and Behavior, Public Health, Finance, Marketing, Human Resource Management, Communication, Criminal Justice, Social Work, Packaging Engineering, Leadership and Management, Spanish, Theater, Agriculture and Food Systems, Environmental Studies, Marine Sciences, Public Policy, Religion, French, Filmmaking, Molecular Biology and Biochemistry, Biotechnology, Business Analytics and Information Technology, Philosophy, Art History, Women's and Gender Studies, Management Science and Information Systems, Cognitive Science, Special Education and Elementary Education, English, Cell Biology and Neuroscience, Electrical and Computer Engineering, Public Administration, Sport Management, Digital Studies. For these the crosswalk has no
occupation named after the field (Communication, Theater, the languages, Religion and Philosophy, which have only
postsecondary teaching), or more than one that is (Finance: Financial Managers, Personal Financial Advisors and
Financial Quantitative Analysts; Marketing: Marketing Managers and Marketing Specialists; Psychology and Social Work:
several kinds of psychologist and social worker; Electrical and Computer Engineering, Molecular Biology and
Biochemistry, Cell Biology and Neuroscience: one occupation per named field).

**What students see now** (data 2026.12.10-11):

- **Lab techniques** comes from 24 majors. Chemistry (Chemists, Science 4.12) and Biological Sciences (Biologists,
  4.62) add it again through their main occupation, as do Physics, Mathematics (Mathematicians 3.62), Statistics
  (Statisticians 3.50), Environmental Sciences, Plant and Animal Science, and Mechanical, Biomedical, Chemical and Civil
  Engineering. Nursing doesn't: Registered Nurses rate Science 2.88, and no Nursing occupation reaches 3.5. Psychology,
  Pharmacy (Pharmacists 3.12), Industrial and Packaging Engineering, Public Policy and Anthropology don't either.
- **Algorithms practice** comes from Computer Science (Software Developers, Programming 4.00; 10 of its 24
  occupations reach 3.5) and Data Science (Data Scientists 3.75; 4 of 13). Information Technology has no clear main
  occupation and reaches 3.5 in 6 of 16; Mathematics and Statistics' main occupations rate Programming below 3.5;
  Information Systems is a business major.
- **Financial modeling** comes from Finance and Accounting (half rule), and from Supply Chain (Supply Chain Managers,
  Economics and Accounting 3.81) and Economics (Economists 4.46) through their main occupation. Marketing, Business
  Analytics and IT and the non-business majors (Pharmacy, Health Administration, Public Administration) don't.

Under data 2026.12.10-10 (the half rule alone) Chemistry and Biological Sciences had lost Lab techniques (3 of 8 and 6
of 13 occupations) and Computer Science and Data Science had lost algorithms practice; that was reported, and the main
occupation rule is the owner's answer.

**For a major.** The major's occupations come from the crosswalk, keeping those with O*NET ratings. Postsecondary
teaching (25-1xxx) is left out unless it is all the crosswalk has (Religion, Philosophy, Women's and Gender Studies):
an undergraduate degree doesn't lead there directly. The major adds a skill that meets the path rule in at least half
of those occupations; a stand-in needs 3.5 in at least half or in the main occupation, and the right major (above).

**Together** (the skills step): the path's first skills, then the major's that aren't already there, at most 10.
Then "Show N more": the path's listed software, then everything else in the intake's order. A picked skill always
stays in view. With no path and no major to rank by, the step keeps its earlier order.

"Research and PhD programs" and "Still exploring" name no occupation: research careers depend on the field, and
exploring has no target. For both, the major leads.

## What came out

- **Professional writing shows first on 62 of 65 paths.** O*NET rates Writing Important for every occupation behind
  them. The three without it: Research and PhD programs and Still exploring (no occupation; the major decides, and
  every major adds Professional writing except Art, whose one rated occupation, Fine Artists, rates Writing below
  3.0), and Performing arts (Actors, Musicians and Singers, Dancers rate Writing below 3.0).
- **Nursing**: Public speaking (Speaking 4.00) and Professional writing (Writing 3.75) for Registered Nurses
  (29-1141.00). Excel is listed for nurses but not In Demand, so it leads "+ more". The Nursing major doesn't add
  Lab techniques: Science is below 3.5 in all 5 of its occupations, Registered Nurses (its main occupation) included. Python, SQL and Tableau are only under "+ more".
- **Data analytics** (Data Scientists 15-2051.00, Business Intelligence Analysts 15-2051.01): Excel, Python, SQL,
  Tableau or Power BI, R or SPSS, Git and MATLAB are all In Demand; then Public speaking, algorithms practice and
  Professional writing. That is 10, the cap; no path now has more than 10.
- **Excel** shows first on 46 paths: O*NET flags it In Demand for most office, science and engineering occupations.
- **A second language** shows first only for Translation and interpreting, and for four majors whose occupations
  rate Foreign Language Important (Spanish, French, Anthropology, Women's and Gender Studies).

The 2-to-3-occupation choice per path is a judgement; the occupation codes and their titles are in the data and the
table below, so each can be checked against O*NET OnLine.

## Which rankings rest on O*NET alone

BLS's "Important Qualities" names qualities (communication, writing, computer skills), almost never tools. A skill
shown first is marked ✓ below when that path's BLS page also names it: writing (a "Writing skills" quality, or
communication that the page says includes writing), speaking (a "Speaking" or "Communication" quality), a second
language (Interpreters: fluency in two languages), financial modeling (Financial Analysts), Python (programming
named), R (statistics named), SQL (databases named), Excel (spreadsheets named), CAD (computer-aided design named).
Of the 260 path-skill pairs shown first, **175 rest on O*NET alone**: nearly every software skill, Lab techniques
everywhere, and every skill on Clinical research (no Handbook page covers clinical research coordinators). Their
ranking is still from O*NET's own importance ratings and In Demand flags.

## Paths

| Path | O*NET occupations | Shown first (BLS also names it: ✓) | Leads "+ more" | BLS page |
|---|---|---|---|---|
| Software engineering | 15-1252.00 Software Developers | Data structures and algorithms practice, Python, SQL, Git, Professional writing, Public speaking ✓ | Excel (lookups, pivots), Tableau or Power BI, R or SPSS, MATLAB, Figma, Google Ads/Analytics, HubSpot, Security labs or CTFs | [Software Developers, Quality Assurance Analysts, and Testers](https://www.bls.gov/ooh/computer-and-information-technology/software-developers.htm) |
| Data analytics and data science | 15-2051.00 Data Scientists, 15-2051.01 Business Intelligence Analysts | Excel (lookups, pivots), Python ✓, SQL ✓, Tableau or Power BI, R or SPSS ✓, Git, MATLAB, Public speaking ✓, Data structures and algorithms practice, Professional writing | CAD (SOLIDWORKS, Onshape), Google Ads/Analytics, HubSpot, Security labs or CTFs | [Data Scientists](https://www.bls.gov/ooh/math/data-scientists.htm) |
| Cybersecurity | 15-1212.00 Information Security Analysts | Excel (lookups, pivots), Python, Security labs or CTFs, Public speaking ✓, Professional writing | SQL, Tableau or Power BI, Git, MATLAB | [Information Security Analysts](https://www.bls.gov/ooh/computer-and-information-technology/information-security-analysts.htm) |
| UX and product design | 15-1255.00 Web and Digital Interface Designers | Figma, Public speaking ✓, Professional writing | Excel (lookups, pivots), Python, SQL, Tableau or Power BI, R or SPSS, Git, MATLAB, Google Ads/Analytics, HubSpot | [Web Developers and Digital Designers](https://www.bls.gov/ooh/computer-and-information-technology/web-developers.htm) |
| Mechanical design and manufacturing | 17-2141.00 Mechanical Engineers, 17-2112.03 Manufacturing Engineers | Excel (lookups, pivots), CAD (SOLIDWORKS, Onshape), Python, Public speaking, Professional writing, Lab techniques | R or SPSS, MATLAB | [Mechanical Engineers](https://www.bls.gov/ooh/architecture-and-engineering/mechanical-engineers.htm) |
| Medical devices and biotech | 17-2031.00 Bioengineers and Biomedical Engineers, 19-4021.00 Biological Technicians | Public speaking ✓, Professional writing ✓, Excel (lookups, pivots), Python, R or SPSS, Lab techniques | SQL, CAD (SOLIDWORKS, Onshape), MATLAB | [Bioengineers and Biomedical Engineers](https://www.bls.gov/ooh/architecture-and-engineering/biomedical-engineers.htm) |
| Pharmaceutical industry | 19-1042.00 Medical Scientists, Except Epidemiologists, 13-1041.07 Regulatory Affairs Specialists | Professional writing ✓, Public speaking ✓, Lab techniques, Excel (lookups, pivots), R or SPSS | Python, SQL, MATLAB | [Medical Scientists](https://www.bls.gov/ooh/life-physical-and-social-science/medical-scientists.htm) |
| Research and PhD programs | — | — (the major leads) | — | No single occupation fits this path, so the major's occupations lead. |
| Medicine (pre-med) | 29-1216.00 General Internal Medicine Physicians, 29-1215.00 Family Medicine Physicians | Public speaking ✓, Professional writing ✓, Lab techniques | Excel (lookups, pivots) | [Physicians and Surgeons](https://www.bls.gov/ooh/healthcare/physicians-and-surgeons.htm) |
| Physical therapy, occupational therapy, and athletic training | 29-1123.00 Physical Therapists, 29-1122.00 Occupational Therapists, 29-9091.00 Athletic Trainers | Public speaking ✓, Professional writing | Excel (lookups, pivots) | [Physical Therapists](https://www.bls.gov/ooh/healthcare/physical-therapists.htm) |
| Clinical nursing | 29-1141.00 Registered Nurses | Public speaking ✓, Professional writing | Excel (lookups, pivots) | [Registered Nurses](https://www.bls.gov/ooh/healthcare/registered-nurses.htm) |
| Pharmacist (community, hospital, or residency) | 29-1051.00 Pharmacists | Public speaking ✓, Professional writing | Excel (lookups, pivots) | [Pharmacists](https://www.bls.gov/ooh/healthcare/pharmacists.htm) |
| Public health practice | 21-1091.00 Health Education Specialists, 21-1094.00 Community Health Workers, 19-1041.00 Epidemiologists | Public speaking ✓, Professional writing ✓, Lab techniques, Excel (lookups, pivots), R or SPSS | Python, SQL, Tableau or Power BI | [Health Education Specialists](https://www.bls.gov/ooh/community-and-social-service/health-educators.htm) |
| Clinical psychology and counseling | 19-3033.00 Clinical and Counseling Psychologists, 21-1014.00 Mental Health Counselors | Public speaking ✓, Professional writing ✓ | Excel (lookups, pivots) | [Psychologists](https://www.bls.gov/ooh/life-physical-and-social-science/psychologists.htm) |
| Social work practice | 21-1021.00 Child, Family, and School Social Workers, 21-1022.00 Healthcare Social Workers, 21-1023.00 Mental Health and Substance Abuse Social Workers | Public speaking, Excel (lookups, pivots), Professional writing | — | [Social Workers](https://www.bls.gov/ooh/community-and-social-service/social-workers.htm) |
| Investment banking and markets | 13-2051.00 Financial and Investment Analysts, 41-3031.00 Securities, Commodities, and Financial Services Sales Agents | Excel (lookups, pivots), SQL, Tableau or Power BI, Financial modeling ✓, Public speaking ✓, Professional writing ✓ | Python, R or SPSS, MATLAB, Bloomberg Market Concepts | [Financial Analysts](https://www.bls.gov/ooh/business-and-financial/financial-analysts.htm) |
| Corporate finance and FP&A | 13-2051.00 Financial and Investment Analysts, 13-2031.00 Budget Analysts, 11-3031.01 Treasurers and Controllers | Financial modeling ✓, Public speaking ✓, Excel (lookups, pivots), Tableau or Power BI, SQL, Professional writing ✓ | R or SPSS, MATLAB, Bloomberg Market Concepts | [Financial Analysts](https://www.bls.gov/ooh/business-and-financial/financial-analysts.htm) |
| Public accounting (audit and tax) | 13-2011.00 Accountants and Auditors | Financial modeling, Excel (lookups, pivots), Professional writing ✓, Public speaking | SQL, Tableau or Power BI, R or SPSS | [Accountants and Auditors](https://www.bls.gov/ooh/business-and-financial/accountants-and-auditors.htm) |
| Marketing, brand, and digital | 13-1161.00 Market Research Analysts and Marketing Specialists, 13-1161.01 Search Marketing Strategists, 11-2021.00 Marketing Managers | Public speaking ✓, Professional writing, Excel (lookups, pivots), Google Ads/Analytics, HubSpot, Python, SQL | Tableau or Power BI, R or SPSS, Git, MATLAB, Figma | [Market Research Analysts](https://www.bls.gov/ooh/business-and-financial/market-research-analysts.htm) |
| Supply chain and operations | 13-1081.00 Logisticians, 13-1023.00 Purchasing Agents, Except Wholesale, Retail, and Farm Products, 11-3071.04 Supply Chain Managers | Public speaking ✓, Professional writing, Excel (lookups, pivots), Financial modeling | SQL, CAD (SOLIDWORKS, Onshape), Google Ads/Analytics, HubSpot | [Logisticians](https://www.bls.gov/ooh/business-and-financial/logisticians.htm) |
| Management consulting | 13-1111.00 Management Analysts | Public speaking ✓, Professional writing ✓, Excel (lookups, pivots), Python, SQL, Tableau or Power BI | R or SPSS, Git, MATLAB, Google Ads/Analytics, HubSpot, Security labs or CTFs | [Management Analysts](https://www.bls.gov/ooh/business-and-financial/management-analysts.htm) |
| Human resources and people operations | 13-1071.00 Human Resources Specialists, 13-1141.00 Compensation, Benefits, and Job Analysis Specialists | Public speaking ✓, Excel (lookups, pivots), Professional writing | SQL, Tableau or Power BI, R or SPSS, Git, Google Ads/Analytics, HubSpot | [Human Resources Specialists](https://www.bls.gov/ooh/business-and-financial/human-resources-specialists.htm) |
| Public relations and communications | 27-3031.00 Public Relations Specialists | Public speaking ✓, Professional writing ✓, Excel (lookups, pivots) | Google Ads/Analytics, HubSpot | [Public Relations Specialists](https://www.bls.gov/ooh/media-and-communication/public-relations-specialists.htm) |
| Government and public policy | 19-3094.00 Political Scientists | Public speaking ✓, Professional writing ✓, Excel (lookups, pivots) | Python, SQL, Tableau or Power BI, R or SPSS | [Political Scientists](https://www.bls.gov/ooh/life-physical-and-social-science/political-scientists.htm) |
| Law school | 23-1011.00 Lawyers | Public speaking ✓, Professional writing | Excel (lookups, pivots), Google Ads/Analytics, HubSpot | [Lawyers](https://www.bls.gov/ooh/legal/lawyers.htm) |
| Law enforcement and federal investigation | 33-3021.00 Detectives and Criminal Investigators, 33-3021.06 Intelligence Analysts | Public speaking ✓, Professional writing ✓, Excel (lookups, pivots) | Python, SQL, Tableau or Power BI, R or SPSS, Security labs or CTFs | [Police and Detectives](https://www.bls.gov/ooh/protective-service/police-and-detectives.htm) |
| Packaging engineering and consumer products | 17-2112.00 Industrial Engineers, 27-1021.00 Commercial and Industrial Designers | Excel (lookups, pivots), CAD (SOLIDWORKS, Onshape), SQL, Figma, Public speaking, Professional writing ✓ | Python, R or SPSS, Git, MATLAB | [Industrial Engineers](https://www.bls.gov/ooh/architecture-and-engineering/industrial-engineers.htm) |
| AI and machine learning engineering | 15-2051.00 Data Scientists, 15-1221.00 Computer and Information Research Scientists, 15-1252.00 Software Developers | Data structures and algorithms practice, Python, SQL, Git, R or SPSS, Excel (lookups, pivots), Tableau or Power BI, MATLAB, Public speaking ✓, Professional writing | CAD (SOLIDWORKS, Onshape), Figma, Google Ads/Analytics, HubSpot, Security labs or CTFs | [Computer and Information Research Scientists](https://www.bls.gov/ooh/computer-and-information-technology/computer-and-information-research-scientists.htm) |
| IT infrastructure, cloud, and support | 15-1231.00 Computer Network Support Specialists, 15-1232.00 Computer User Support Specialists, 15-1244.00 Network and Computer Systems Administrators | Public speaking ✓, Excel (lookups, pivots), Security labs or CTFs, SQL, Python ✓, Professional writing | Tableau or Power BI, Git, CAD (SOLIDWORKS, Onshape), MATLAB | [Network and Computer Systems Administrators](https://www.bls.gov/ooh/computer-and-information-technology/network-and-computer-systems-administrators.htm) |
| Game development and interactive media | 15-1255.01 Video Game Designers, 15-1252.00 Software Developers, 27-1014.00 Special Effects Artists and Animators | Data structures and algorithms practice, Python, Excel (lookups, pivots), SQL, Git, Figma, Public speaking ✓, Professional writing | Tableau or Power BI, R or SPSS, CAD (SOLIDWORKS, Onshape), MATLAB, Google Ads/Analytics, HubSpot, Security labs or CTFs | [Software Developers, Quality Assurance Analysts, and Testers](https://www.bls.gov/ooh/computer-and-information-technology/software-developers.htm) |
| Electrical, hardware, and semiconductor engineering | 17-2071.00 Electrical Engineers, 17-2072.00 Electronics Engineers, Except Computer, 17-2061.00 Computer Hardware Engineers | Professional writing ✓, Python ✓, MATLAB, Excel (lookups, pivots), CAD (SOLIDWORKS, Onshape) ✓, Public speaking ✓ | SQL, Git | [Electrical and Electronics Engineers](https://www.bls.gov/ooh/architecture-and-engineering/electrical-and-electronics-engineers.htm) |
| Civil and infrastructure engineering | 17-2051.00 Civil Engineers | Excel (lookups, pivots), CAD (SOLIDWORKS, Onshape), Public speaking ✓, Lab techniques, Professional writing ✓ | MATLAB | [Civil Engineers](https://www.bls.gov/ooh/architecture-and-engineering/civil-engineers.htm) |
| Chemical and process engineering | 17-2041.00 Chemical Engineers | Lab techniques, Excel (lookups, pivots), CAD (SOLIDWORKS, Onshape), Public speaking ✓, Professional writing ✓ | SQL, R or SPSS, MATLAB | [Chemical Engineers](https://www.bls.gov/ooh/architecture-and-engineering/chemical-engineers.htm) |
| Aerospace and defense engineering | 17-2011.00 Aerospace Engineers | Professional writing, Lab techniques, Excel (lookups, pivots), Python, CAD (SOLIDWORKS, Onshape), MATLAB, Public speaking ✓ | SQL | [Aerospace Engineers](https://www.bls.gov/ooh/architecture-and-engineering/aerospace-engineers.htm) |
| Physician assistant (PA) | 29-1071.00 Physician Assistants | Public speaking ✓, Professional writing, Lab techniques | Excel (lookups, pivots) | [Physician Assistants](https://www.bls.gov/ooh/healthcare/physician-assistants.htm) |
| Dentistry (pre-dental) | 29-1021.00 Dentists, General | Public speaking ✓, Lab techniques, Professional writing | Excel (lookups, pivots) | [Dentists](https://www.bls.gov/ooh/healthcare/dentists.htm) |
| Veterinary medicine (pre-vet) | 29-1131.00 Veterinarians | Public speaking, Lab techniques, Professional writing | Excel (lookups, pivots) | [Veterinarians](https://www.bls.gov/ooh/healthcare/veterinarians.htm) |
| Registered dietitian (RDN) | 29-1031.00 Dietitians and Nutritionists | Public speaking ✓, Professional writing | Excel (lookups, pivots) | [Dietitians and Nutritionists](https://www.bls.gov/ooh/healthcare/dietitians-and-nutritionists.htm) |
| Genetic counseling | 29-9092.00 Genetic Counselors | Public speaking ✓, Professional writing, Excel (lookups, pivots) | — | [Genetic Counselors](https://www.bls.gov/ooh/healthcare/genetic-counselors.htm) |
| Clinical laboratory science (medical lab scientist) | 29-2011.00 Medical and Clinical Laboratory Technologists | Lab techniques, Public speaking, Professional writing | Excel (lookups, pivots) | [Clinical Laboratory Technologists and Technicians](https://www.bls.gov/ooh/healthcare/clinical-laboratory-technologists-and-technicians.htm) |
| Healthcare administration and management | 11-9111.00 Medical and Health Services Managers | Public speaking ✓, Professional writing, Excel (lookups, pivots) | SQL, Tableau or Power BI, R or SPSS, CAD (SOLIDWORKS, Onshape), Google Ads/Analytics, HubSpot | [Medical and Health Services Managers](https://www.bls.gov/ooh/management/medical-and-health-services-managers.htm) |
| Clinical research (trials coordination) | 11-9121.01 Clinical Research Coordinators | Professional writing, Excel (lookups, pivots), Public speaking | Python, R or SPSS, MATLAB | No Occupational Outlook Handbook page covers this occupation; the ranking rests on O*NET alone. |
| Food science: product development and food safety | 19-1012.00 Food Scientists and Technologists, 19-4013.00 Food Science Technicians | Excel (lookups, pivots), Public speaking ✓, Professional writing ✓, Lab techniques | SQL, Tableau or Power BI, R or SPSS, Google Ads/Analytics, HubSpot | [Agricultural and Food Scientists](https://www.bls.gov/ooh/life-physical-and-social-science/agricultural-and-food-scientists.htm) |
| Environmental science, consulting, and sustainability | 19-2041.00 Environmental Scientists and Specialists, Including Health, 19-4042.00 Environmental Science and Protection Technicians, Including Health | Public speaking ✓, Professional writing ✓, Lab techniques, Excel (lookups, pivots) | SQL, R or SPSS, CAD (SOLIDWORKS, Onshape) | [Environmental Scientists and Specialists](https://www.bls.gov/ooh/life-physical-and-social-science/environmental-scientists-and-specialists.htm) |
| Conservation, wildlife, and marine resources | 19-1031.00 Conservation Scientists, 19-1023.00 Zoologists and Wildlife Biologists | Public speaking ✓, Professional writing, Lab techniques, Excel (lookups, pivots) | Python, R or SPSS, CAD (SOLIDWORKS, Onshape) | [Conservation Scientists and Foresters](https://www.bls.gov/ooh/life-physical-and-social-science/conservation-scientists.htm) |
| Agriculture, horticulture, and agribusiness | 19-1013.00 Soil and Plant Scientists, 19-4012.00 Agricultural Technicians | Public speaking ✓, Lab techniques, Excel (lookups, pivots), Professional writing ✓ | R or SPSS, CAD (SOLIDWORKS, Onshape) | [Agricultural and Food Scientists](https://www.bls.gov/ooh/life-physical-and-social-science/agricultural-and-food-scientists.htm) |
| Actuarial science | 15-2011.00 Actuaries | Financial modeling, Excel (lookups, pivots) ✓, Python ✓, SQL ✓, Tableau or Power BI, R or SPSS ✓, Public speaking ✓, Professional writing | — | [Actuaries](https://www.bls.gov/ooh/math/actuaries.htm) |
| Commercial banking and credit | 13-2041.00 Credit Analysts, 13-2072.00 Loan Officers | Financial modeling, Public speaking, Excel (lookups, pivots), Professional writing | Python, SQL | [Loan Officers](https://www.bls.gov/ooh/business-and-financial/loan-officers.htm) |
| Market and social research | 13-1161.00 Market Research Analysts and Marketing Specialists, 19-3022.00 Survey Researchers | Public speaking ✓, Professional writing, Excel (lookups, pivots), Python, R or SPSS, Google Ads/Analytics, HubSpot | SQL, Tableau or Power BI, MATLAB | [Market Research Analysts](https://www.bls.gov/ooh/business-and-financial/market-research-analysts.htm) |
| Sales and business development | 41-3091.00 Sales Representatives of Services, Except Advertising, Insurance, Financial Services, and Travel, 41-4011.00 Sales Representatives, Wholesale and Manufacturing, Technical and Scientific Products | Public speaking, Excel (lookups, pivots), Professional writing | R or SPSS, Google Ads/Analytics, HubSpot, Security labs or CTFs | [Wholesale and Manufacturing Sales Representatives](https://www.bls.gov/ooh/sales/wholesale-and-manufacturing-sales-representatives.htm) |
| Sports business | 13-1121.00 Meeting, Convention, and Event Planners, 41-3091.00 Sales Representatives of Services, Except Advertising, Insurance, Financial Services, and Travel | Public speaking ✓, Excel (lookups, pivots), Professional writing ✓ | R or SPSS, Google Ads/Analytics, HubSpot | [Meeting, Convention, and Event Planners](https://www.bls.gov/ooh/business-and-financial/meeting-convention-and-event-planners.htm) |
| Nonprofit and public management | 13-1131.00 Fundraisers, 11-9151.00 Social and Community Service Managers | Public speaking ✓, Professional writing, Excel (lookups, pivots) | SQL | [Fundraisers](https://www.bls.gov/ooh/business-and-financial/fundraisers.htm) |
| Urban and regional planning | 19-3051.00 Urban and Regional Planners | Public speaking ✓, Excel (lookups, pivots), CAD (SOLIDWORKS, Onshape), Professional writing | SQL | [Urban and Regional Planners](https://www.bls.gov/ooh/life-physical-and-social-science/urban-and-regional-planners.htm) |
| Probation, parole, and corrections | 21-1092.00 Probation Officers and Correctional Treatment Specialists | Public speaking ✓, Professional writing | Excel (lookups, pivots) | [Probation Officers and Correctional Treatment Specialists](https://www.bls.gov/ooh/community-and-social-service/probation-officers-and-correctional-treatment-specialists.htm) |
| Teaching K-12 (NJ certification) | 25-2021.00 Elementary School Teachers, Except Special Education, 25-2031.00 Secondary School Teachers, Except Special and Career/Technical Education | Public speaking ✓, Professional writing | Excel (lookups, pivots) | [High School Teachers](https://www.bls.gov/ooh/education-training-and-library/high-school-teachers.htm) |
| Libraries, archives, and museums | 25-4022.00 Librarians and Media Collections Specialists, 25-4011.00 Archivists, 25-4012.00 Curators | Public speaking ✓, Excel (lookups, pivots), Professional writing | Python, SQL, R or SPSS, CAD (SOLIDWORKS, Onshape) | [Librarians and Library Media Specialists](https://www.bls.gov/ooh/education-training-and-library/librarians.htm) |
| Graphic and brand design | 27-1024.00 Graphic Designers | Excel (lookups, pivots), Figma, Public speaking, Professional writing | SQL, CAD (SOLIDWORKS, Onshape), Google Ads/Analytics, HubSpot | [Graphic Designers](https://www.bls.gov/ooh/arts-and-design/graphic-designers.htm) |
| Animation, illustration, and visual effects | 27-1014.00 Special Effects Artists and Animators, 27-1013.00 Fine Artists, Including Painters, Sculptors, and Illustrators | Excel (lookups, pivots), Figma, Public speaking ✓, Professional writing | Python, CAD (SOLIDWORKS, Onshape) | [Special Effects Artists and Animators](https://www.bls.gov/ooh/arts-and-design/multimedia-artists-and-animators.htm) |
| Film, TV, and video production | 27-2012.00 Producers and Directors, 27-4032.00 Film and Video Editors, 27-4031.00 Camera Operators, Television, Video, and Film | Public speaking ✓, Excel (lookups, pivots), Professional writing | CAD (SOLIDWORKS, Onshape), Google Ads/Analytics, HubSpot | [Producers and Directors](https://www.bls.gov/ooh/entertainment-and-sports/producers-and-directors.htm) |
| Performing arts careers | 27-2011.00 Actors, 27-2042.00 Musicians and Singers, 27-2031.00 Dancers | Public speaking | Excel (lookups, pivots) | [Actors](https://www.bls.gov/ooh/entertainment-and-sports/actors.htm) |
| Publishing and editing | 27-3041.00 Editors | Professional writing ✓, Public speaking, Excel (lookups, pivots) | Google Ads/Analytics, HubSpot | [Editors](https://www.bls.gov/ooh/media-and-communication/editors.htm) |
| Technical and content writing | 27-3042.00 Technical Writers, 27-3043.00 Writers and Authors | Professional writing ✓, Excel (lookups, pivots), Public speaking | SQL, Git, CAD (SOLIDWORKS, Onshape), Figma, Google Ads/Analytics, HubSpot | [Technical Writers](https://www.bls.gov/ooh/media-and-communication/technical-writers.htm) |
| Translation and interpreting | 27-3091.00 Interpreters and Translators | A second language ✓, Public speaking, Excel (lookups, pivots), Professional writing | — | [Interpreters and Translators](https://www.bls.gov/ooh/media-and-communication/interpreters-and-translators.htm) |
| News journalism | 27-3023.00 News Analysts, Reporters, and Journalists | Public speaking ✓, Professional writing ✓ | Excel (lookups, pivots), R or SPSS | [News Analysts, Reporters, and Journalists](https://www.bls.gov/ooh/media-and-communication/reporters-correspondents-and-broadcast-news-analysts.htm) |
| Still exploring | — | — (the major leads) | — | No single occupation fits this path, so the major's occupations lead. |

## Majors

The major adds these after the path's own (meets the rule in n of the major's ranked occupations). For a stand-in, n counts occupations at 3.5 or above. A stand-in below half came from the major's main occupation (see "Main occupations" above).

| Major | CIP | Occupations ranked on | Adds first |
|---|---|---|---|
| Computer Science | 11.0701 | 24 | Public speaking (24/24), Professional writing (24/24), Python (17/24), SQL (16/24), Excel (lookups, pivots) (12/24), Data structures and algorithms practice (10/24) |
| Information Technology and Informatics | 11.0401 | 16 | Public speaking (16/16), Professional writing (16/16), Python (11/16), SQL (10/16) |
| Mechanical Engineering | 14.1901 | 7 | Public speaking (7/7), Professional writing (7/7), Excel (lookups, pivots) (6/7), Python (4/7), CAD (SOLIDWORKS, Onshape) (4/7), Lab techniques (3/7) |
| Biomedical Engineering | 14.0501 | 3 | Public speaking (3/3), Professional writing (3/3), Excel (lookups, pivots) (2/3), Lab techniques (1/3) |
| Biological Sciences | 26.0101 | 13 | Public speaking (13/13), Professional writing (13/13), Excel (lookups, pivots) (10/13), Lab techniques (6/13) |
| Psychology | 42.0101 | 6 | Public speaking (6/6), Professional writing (6/6) |
| Neuroscience and Behavior | 26.1501 | 7 | Public speaking (7/7), Professional writing (7/7), Lab techniques (6/7), Excel (lookups, pivots) (5/7) |
| Nursing | 51.3801 | 5 | Public speaking (5/5), Professional writing (5/5) |
| Pharmacy (PharmD) | 51.2001 | 2 | Public speaking (2/2), Professional writing (2/2), Excel (lookups, pivots) (1/2) |
| Public Health | 51.2201 | 3 | Excel (lookups, pivots) (3/3), Public speaking (3/3), Professional writing (3/3) |
| Exercise Science | 31.0505 | 1 | Excel (lookups, pivots) (1/1), Public speaking (1/1), Professional writing (1/1) |
| Finance | 52.0801 | 14 | Public speaking (14/14), Professional writing (14/14), Excel (lookups, pivots) (13/14), Financial modeling (10/14) |
| Accounting | 52.0301 | 7 | Public speaking (7/7), Professional writing (7/7), Excel (lookups, pivots) (6/7), Financial modeling (5/7) |
| Marketing | 52.1401 | 7 | Excel (lookups, pivots) (7/7), Public speaking (7/7), Professional writing (7/7) |
| Supply Chain Management | 52.0203 | 11 | Public speaking (11/11), Professional writing (11/11), Excel (lookups, pivots) (7/11), Financial modeling (1/11) |
| Economics | 45.0601 | 11 | Public speaking (11/11), Professional writing (11/11), Excel (lookups, pivots) (7/11), Financial modeling (2/11) |
| Human Resource Management | 52.1001 | 15 | Public speaking (15/15), Professional writing (15/15), Excel (lookups, pivots) (14/15) |
| Communication | 09.0101 | 5 | Public speaking (5/5), Professional writing (5/5), Excel (lookups, pivots) (3/5) |
| Political Science | 45.1001 | 8 | Public speaking (8/8), Professional writing (8/8), Excel (lookups, pivots) (6/8) |
| Criminal Justice | 43.0104 | 2 | Public speaking (2/2), Professional writing (2/2) |
| Social Work | 44.0701 | 6 | Public speaking (6/6), Professional writing (6/6) |
| Packaging Engineering | 15.1503 | 9 | Public speaking (9/9), Professional writing (9/9), Excel (lookups, pivots) (8/9) |
| Leadership and Management | 52.0201 | 41 | Public speaking (41/41), Professional writing (41/41), Excel (lookups, pivots) (33/41) |
| Spanish | 16.0905 | 2 | Public speaking (2/2), Professional writing (2/2), Excel (lookups, pivots) (1/2), A second language (1/2) |
| Mathematics | 27.0101 | 11 | Public speaking (11/11), Professional writing (11/11), Excel (lookups, pivots) (9/11), Lab techniques (4/11) |
| Sociology | 45.1101 | 8 | Public speaking (8/8), Professional writing (8/8), Excel (lookups, pivots) (5/8) |
| Theater | 50.0501 | 5 | Public speaking (5/5), Professional writing (4/5), Excel (lookups, pivots) (3/5) |
| Agriculture and Food Systems | 01.0000 | 5 | Public speaking (5/5), Professional writing (5/5), Excel (lookups, pivots) (4/5), Lab techniques (3/5) |
| Biochemistry | 26.0202 | 7 | Excel (lookups, pivots) (7/7), Public speaking (7/7), Professional writing (7/7), Lab techniques (4/7) |
| Environmental Studies | 03.0103 | 10 | Excel (lookups, pivots) (10/10), Public speaking (10/10), Professional writing (10/10) |
| Health Administration | 51.0701 | 1 | Excel (lookups, pivots) (1/1), Public speaking (1/1), Professional writing (1/1) |
| Chemical Engineering | 14.0701 | 3 | Public speaking (3/3), Professional writing (3/3), Excel (lookups, pivots) (2/3), CAD (SOLIDWORKS, Onshape) (2/3), Lab techniques (1/3) |
| Marine Sciences | 40.0607 | 4 | Excel (lookups, pivots) (4/4), Public speaking (4/4), Professional writing (4/4), Lab techniques (3/4), Python (2/4) |
| Public Policy | 44.0501 | 2 | Excel (lookups, pivots) (2/2), Public speaking (2/2), Professional writing (2/2), Python (1/2), R or SPSS (1/2) |
| Religion | 38.0201 | 1 | Public speaking (1/1), Professional writing (1/1) |
| Chemistry | 40.0501 | 8 | Public speaking (8/8), Professional writing (8/8), Excel (lookups, pivots) (7/8), Lab techniques (3/8) |
| Music | 50.0901 | 2 | Public speaking (2/2), Professional writing (1/2) |
| French | 16.0901 | 2 | Public speaking (2/2), Professional writing (2/2), Excel (lookups, pivots) (1/2), A second language (1/2) |
| Anthropology | 45.0201 | 1 | Excel (lookups, pivots) (1/1), Public speaking (1/1), Professional writing (1/1), A second language (1/1) |
| Environmental Sciences | 03.0104 | 11 | Public speaking (11/11), Professional writing (11/11), Excel (lookups, pivots) (10/11), Lab techniques (3/11) |
| Dance | 50.0301 | 2 | Public speaking (1/2), Professional writing (1/2) |
| Civil Engineering | 14.0801 | 5 | Public speaking (5/5), Professional writing (5/5), Excel (lookups, pivots) (4/5), CAD (SOLIDWORKS, Onshape) (4/5), Lab techniques (2/5) |
| Industrial Engineering | 14.3501 | 12 | Public speaking (12/12), Professional writing (12/12), Excel (lookups, pivots) (7/12) |
| Filmmaking | 50.0602 | 6 | Public speaking (6/6), Professional writing (5/6), Excel (lookups, pivots) (3/6) |
| Molecular Biology and Biochemistry | 26.0210 | 8 | Public speaking (8/8), Professional writing (8/8), Excel (lookups, pivots) (6/8), Lab techniques (6/8) |
| Plant Science | 01.1101 | 6 | Public speaking (6/6), Professional writing (6/6), Excel (lookups, pivots) (4/6), Lab techniques (1/6) |
| Biotechnology | 26.1201 | 7 | Public speaking (7/7), Professional writing (7/7), Excel (lookups, pivots) (5/7), Lab techniques (5/7) |
| Business Analytics and Information Technology | 52.1301 | 8 | Excel (lookups, pivots) (8/8), Public speaking (8/8), Professional writing (8/8), SQL (5/8), Python (4/8), Tableau or Power BI (4/8) |
| Philosophy | 38.0101 | 1 | Public speaking (1/1), Professional writing (1/1) |
| Graphic Design | 50.0409 | 5 | Public speaking (5/5), Professional writing (5/5), Figma (4/5) |
| Art History | 50.0703 | 4 | Public speaking (4/4), Professional writing (4/4), Excel (lookups, pivots) (2/4) |
| Women's and Gender Studies | 05.0207 | 1 | Public speaking (1/1), Professional writing (1/1), A second language (1/1) |
| Food Science | 01.1001 | 2 | Excel (lookups, pivots) (2/2), Public speaking (2/2), Professional writing (2/2), Lab techniques (1/2) |
| Management Science and Information Systems | 52.1201 | 4 | Public speaking (4/4), Professional writing (4/4), Excel (lookups, pivots) (3/4), Python (3/4), SQL (3/4), Tableau or Power BI (2/4) |
| Nutritional Sciences | 30.1901 | 10 | Public speaking (10/10), Professional writing (10/10), Excel (lookups, pivots) (5/10), Lab techniques (5/10) |
| Urban Planning and Design | 04.0301 | 3 | Public speaking (3/3), Professional writing (3/3), Excel (lookups, pivots) (2/3), CAD (SOLIDWORKS, Onshape) (2/3) |
| Statistics | 27.0501 | 10 | Excel (lookups, pivots) (10/10), Public speaking (10/10), Professional writing (10/10), Python (6/10), SQL (6/10), R or SPSS (6/10), Lab techniques (3/10) |
| Cognitive Science | 30.2501 | 2 | Excel (lookups, pivots) (2/2), Public speaking (2/2), Professional writing (2/2), Lab techniques (1/2) |
| Special Education and Elementary Education | 13.1001 | 7 | Public speaking (7/7), Professional writing (7/7) |
| English | 23.0101 | 2 | Public speaking (2/2), Professional writing (2/2), Excel (lookups, pivots) (1/2) |
| Art and Visual Arts | 50.0702 | 1 | Public speaking (1/1) |
| History | 54.0101 | 8 | Public speaking (8/8), Professional writing (7/8), Excel (lookups, pivots) (4/8) |
| Physics | 40.0801 | 5 | Public speaking (5/5), Professional writing (5/5), Excel (lookups, pivots) (3/5), Lab techniques (2/5) |
| Data Science | 30.7001 | 13 | Public speaking (13/13), Professional writing (13/13), Excel (lookups, pivots) (10/13), SQL (9/13), Python (8/13), Data structures and algorithms practice (4/13) |
| Journalism and Media Studies | 09.0401 | 5 | Public speaking (5/5), Professional writing (5/5), Excel (lookups, pivots) (3/5) |
| Aerospace Engineering | 14.0201 | 2 | Excel (lookups, pivots) (2/2), CAD (SOLIDWORKS, Onshape) (2/2), Public speaking (2/2), Professional writing (2/2), Python (1/2), MATLAB (1/2), Lab techniques (1/2) |
| Animal Science | 01.0901 | 6 | Public speaking (6/6), Professional writing (6/6), Excel (lookups, pivots) (3/6), Lab techniques (1/6) |
| Cell Biology and Neuroscience | 26.0401 | 13 | Public speaking (13/13), Professional writing (13/13), Lab techniques (9/13), Excel (lookups, pivots) (7/13) |
| Electrical and Computer Engineering | 14.1001 | 7 | Public speaking (7/7), Professional writing (7/7), Excel (lookups, pivots) (5/7), Python (5/7), MATLAB (5/7) |
| Genetics | 26.0801 | 6 | Public speaking (6/6), Professional writing (6/6), Lab techniques (5/6), Excel (lookups, pivots) (4/6), R or SPSS (3/6) |
| Labor and Employment Relations | 52.1002 | 10 | Public speaking (10/10), Professional writing (10/10), Excel (lookups, pivots) (9/10) |
| Public Administration | 44.0401 | 13 | Public speaking (13/13), Professional writing (13/13), Excel (lookups, pivots) (10/13) |
| Sport Management | 31.0504 | 3 | Public speaking (3/3), Professional writing (2/3) |
| Digital Studies | 09.0702 | 6 | Public speaking (6/6), Professional writing (6/6), Excel (lookups, pivots) (3/6) |

## Re-running

Download the five O*NET CSV files above into a folder, then:

```
node --experimental-strip-types scripts/skill-demand.ts <folder>
```

It rewrites `first`, `more` and `evidence` in `data/skill-relevance.json` and leaves the curated parts (occupations,
crosswalk lists, BLS citations) alone. Bump `data/version.json` after a change. A new O*NET release can move a skill
across a threshold; `test/skill-relevance.test.ts` checks the rule holds and that the findings above still stand.
