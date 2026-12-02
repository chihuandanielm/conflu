# Expanding the majors (2026-12-02)

The owner's list of 73 popular Rutgers majors, compared with what the site has now (`data/majors.json`). The list is the owner's; nothing in it has been checked against Rutgers' catalogs yet. Under CLAUDE.md ("never invent resources or programs"), every major and campus is confirmed on Rutgers' own pages before it goes into `data/`.

Each major's official course-requirement page, per campus, is in **docs/CURRICULA.md** (80 of 88 found and checked; 8 not in the catalogs).

## Owner decisions (2026-12-02)

- **Removed:** #25 Elementary Education (New Brunswick), and these campuses, which don't offer the major: Camden for #29 Exercise Science and #38 Health Administration; Newark for #40 Human Resource Management, #62 Public Health and #73 Video Game Design.
- **Human Resource Management:** offered at New Brunswick and Camden, not Newark. The owner confirmed Camden's B.S. ([School of Business–Camden page](https://business.camden.rutgers.edu/programs-academics/undergraduate/bachelor-of-science-programs/bs-human-resource-management), link-checked 200 on 2026-12-02), so the site's Camden entry stays.
- **Added:** #51 Neuroscience and Behavior at Newark (data 2026.12.02-1), from the [department page](https://sasn.rutgers.edu/psychology/ba-neuroscience-and-behavior) and the 2026–2027 Newark catalog: 43 credits, suggested for Medicine, Research and PhD programs, and Clinical psychology and counseling.
- **Found by the owner:** #66 Special Education (the Graduate School of Education's five-year program, which also certifies elementary K–6) and #37 Graphic Design at Camden (the Art Program's concentration page).

## Phase 2: added to the site (data 2026.12.02-2)

52 majors, Social Work at Newark, and 84 course lists (128 in all). Four transcribers wrote them from the 2026–2027 catalogs (Special Education from the GSE 2024–2026 catalog). The lead re-rendered every page and matched every course code against the page text; codes printed in shorthand ("07:206:346, 347, or 348") were checked by hand.

**Not added (no major to transcribe):**
- Data Science at Newark: the catalog offers only a minor.
- French at Newark: the page has a course list and no major requirements.
- French at Camden: the page gives only credit totals and names no courses.
- Dance at Camden: Camden has a Theater Arts B.A., not a dance major.
- Statistics at Camden: Camden's degree is the B.S. in Mathematics and Statistics for AI and Data Science, a different program.

**Lead decisions:**
- **Leadership and Management at Camden** is the B.S. in Management, the nearest Camden program.
- **Genetics** uses the renamed Genetics and Genomics (449) page.
- **Theater at New Brunswick** is the SAS B.A. (the Mason Gross B.F.A. page lists no courses).
- **Dance at New Brunswick** is the Mason Gross B.F.A. (the SAS B.A. page names no courses).
- **Electrical and Computer Engineering** uses the computer engineering option, and **Physics at New Brunswick** the Professional Option.
- **Nutritional Sciences** uses the Dietetics option.
- **Physics at Newark** comes from the department's B.A. page, because the catalog page has no course list.
- **Cognitive Science** comes from the program's major page (ruccs.rutgers.edu), because the catalog names no courses.
- **Credits** are left out where the page states no total and gives no section totals to add up. They are left out for 23 lists, including Chemistry at all three campuses.
- **CIP codes:** none could be confirmed on the NCES site from here, so all 52 are standard CIP 2020 codes still to be checked.
- **Paths:** each new major is listed under the nearest current paths until phase 3 adds the new ones. Some of these are stand-ins: the performing arts under PR and media; Special Education under social work practice; Civil Engineering, Marine Sciences and Plant Science under research.
- **Resources:** eight goals that the new majors now reach through those paths (Kaggle, the research profile, Lean Six Sigma, the aPHR and SHRM, Bloomberg Market Concepts, the packaging competitions, digital marketing certificates, and the CFI courses) list those majors on their resources. Before this, these steps showed no resources for the new majors.
- **`alternates`** in majors.json is now empty: every major it listed is on the site.

## Where the site stood before phase 2

- **21 majors**, not 44. The landing's "44 major course lists" counts one list per major per campus (for example, Computer Science has three: New Brunswick, Newark and Camden).
- **27 career paths** (plus "still exploring"), **420 resources**.
- All 21 of the site's majors are on the owner's list.

## Summary of the 73

| | Majors |
|---|---|
| On the site, every campus on the list | **17** |
| On the site, but the campuses differ from the list | **4** |
| Partly covered | **1** (#42 Information systems) |
| Not on the site | **51** (#19 and #24 are one Rutgers program, Electrical and Computer Engineering, so **50** programs) |

Adding everything would mean about **89** new major-campus pairs (each needs its campus program page and, where Rutgers publishes one, its course list).

## All 73

| # | Major | Campuses (owner's list) | Status on the site |
|---|---|---|---|
| 1 | Accounting | NB NWK CMD | On the site, every campus listed |
| 2 | Aerospace engineering | NB | Not on the site |
| 3 | Agriculture and Food Systems | NB | Not on the site |
| 4 | Animal Science | NB | Not on the site |
| 5 | Anthropology | NB NWK | Not on the site |
| 6 | Art history | NB NWK | Not on the site |
| 7 | Biochemistry | NB | Not on the site |
| 8 | Biological Sciences | NB NWK CMD | On the site, every campus listed |
| 9 | Biomedical Engineering | NB | On the site, every campus listed |
| 10 | Biotechnology | NB | Not on the site |
| 11 | Business Analytics and IT (BAIT) | NB | Not on the site |
| 12 | Business management (Leadership & Management / Management) | NB NWK CMD | Not on the site |
| 13 | Cell Biology & Neuroscience | NB | Not on the site |
| 14 | Chemical engineering | NB | Not on the site |
| 15 | Chemistry | NB NWK CMD | Not on the site |
| 16 | Civil engineering | NB | Not on the site |
| 17 | Cognitive Science | NB | Not on the site |
| 18 | Communication | NB | On the site, every campus listed |
| 19 | Computer engineering (Electrical and Computer Engineering) | NB | Not on the site |
| 20 | Computer Science | NB NWK CMD | On the site, every campus listed |
| 21 | Criminal Justice | NB NWK CMD | On the site, every campus listed |
| 22 | Data Science | NB NWK | Not on the site |
| 23 | Economics | NB NWK CMD | On the site, every campus listed |
| 24 | Electrical engineering (Electrical and Computer Engineering) | NB | Not on the site |
| 25 | Elementary education (5-year BA/BS + EdM) | NB | Not on the site |
| 26 | English | NB NWK CMD | Not on the site |
| 27 | Environmental Sciences | NB NWK | Not on the site |
| 28 | Environmental studies | NB | Not on the site |
| 29 | Exercise Science / Kinesiology | NB CMD | On the site at NB; missing CMD |
| 30 | Film & Television Production | NB | Not on the site |
| 31 | Finance | NB NWK CMD | On the site, every campus listed |
| 32 | Fine arts (Visual Arts) | NB NWK CMD | Not on the site |
| 33 | Food Science | NB | Not on the site |
| 34 | Foreign languages | NB NWK CMD | Not on the site |
| 35 | Women's, Gender, and Sexuality Studies | NB NWK | Not on the site |
| 36 | Genetics | NB | Not on the site |
| 37 | Graphic design | NB NWK CMD | Not on the site |
| 38 | Health Administration | NB CMD | Not on the site |
| 39 | History | NB NWK CMD | Not on the site |
| 40 | Human Resource Management | NB NWK | On the site at NB, CMD; missing NWK; site also has CMD (not on your list) |
| 41 | Industrial engineering | NB | Not on the site |
| 42 | Information systems (BAIT / ITI at NB; MIS at NWK) | NB NWK | Partly: Information Technology and Informatics covers the New Brunswick SC&I side; BAIT (RBS) and Newark MIS are not on the site |
| 43 | Information Technology & Informatics | NB | On the site, every campus listed |
| 44 | Journalism | NB NWK | Not on the site |
| 45 | Labor & Employment Relations | NB | Not on the site |
| 46 | Marine Sciences | NB | Not on the site |
| 47 | Marketing | NB NWK CMD | On the site, every campus listed |
| 48 | Mathematics | NB NWK CMD | Not on the site |
| 49 | Mechanical engineering | NB | On the site, every campus listed |
| 50 | Molecular Biology & Biochemistry | NB | Not on the site |
| 51 | Neuroscience and Behavior | NWK | On the site (added 2026-12-02, data 2026.12.02-1) |
| 52 | Nursing | NB NWK CMD | On the site, every campus listed |
| 53 | Nutritional Sciences | NB | Not on the site |
| 54 | Packaging Engineering | NB | On the site, every campus listed |
| 55 | Performing arts (Theater, Music, Dance) | NB NWK CMD | Not on the site |
| 56 | Pharmacy (PharmD) | NB | On the site, every campus listed |
| 57 | Philosophy | NB NWK CMD | Not on the site |
| 58 | Physics | NB NWK CMD | Not on the site |
| 59 | Political Science | NB NWK CMD | On the site, every campus listed |
| 60 | Psychology | NB NWK CMD | On the site, every campus listed |
| 61 | Public & Nonprofit Administration | NWK | Not on the site |
| 62 | Public Health | NB NWK | On the site at NB; missing NWK |
| 63 | Public Policy | NB | Not on the site |
| 64 | Social Work | NB NWK CMD | On the site at NB, CMD; missing NWK |
| 65 | Sociology | NB NWK CMD | Not on the site |
| 66 | Special education (5-year BA/BS + EdM) | NB | Not on the site |
| 67 | Sport Management | NB | Not on the site |
| 68 | Statistics | NB CMD | Not on the site |
| 69 | Supply Chain Management | NB NWK | On the site, every campus listed |
| 70 | Religion | NB | Not on the site |
| 71 | Turfgrass Science (Plant Science) | NB | Not on the site |
| 72 | Urban Planning & Design | NB | Not on the site |
| 73 | Video Game Design / Digital Studies | NWK CMD | Not on the site |

## Campus differences to check

These are on the site, but the owner's list and the site's researched data disagree on campuses. Each needs checking against Rutgers before anything changes.

| # | Major | Site has | On the list, not on the site | On the site, not on the list |
|---|---|---|---|---|
| 29 | Exercise Science / Kinesiology | NB | CMD | – |
| 40 | Human Resource Management | NB, CMD | NWK | CMD |
| 62 | Public Health | NB | NWK | – |
| 64 | Social Work | NB, CMD | NWK | – |

The Human Resource Management row matters most: the site lists Camden (Rutgers School of Business–Camden, with its program page) and not Newark; the owner's list has Newark (SAS-N) and not Camden.

## Not on the site: which could use the career paths we already have

A planning suggestion, not a decision. A major that fits existing paths needs only its major entry, campus pages and course lists; a major that needs a new path also needs that path researched (recruiter priorities, goals, resources), which is most of the work.

### Fit existing paths (25)

| # | Major | Campuses | Existing paths that fit |
|---|---|---|---|
| 5 | Anthropology | NB NWK | Research and PhD programs, Government and public policy, UX and product design |
| 7 | Biochemistry | NB | Medicine (pre-med), Research and PhD programs, Pharmaceutical industry, Medical devices and biotech |
| 10 | Biotechnology | NB | Medical devices and biotech, Pharmaceutical industry, Research and PhD programs |
| 11 | Business Analytics and IT (BAIT) | NB | Data analytics and data science, Management consulting, Software engineering |
| 12 | Business management (Leadership & Management / Management) | NB NWK CMD | Management consulting, Human resources and people operations, Supply chain and operations, Marketing, brand, and digital |
| 13 | Cell Biology & Neuroscience | NB | Medicine (pre-med), Research and PhD programs |
| 15 | Chemistry | NB NWK CMD | Pharmaceutical industry, Research and PhD programs, Medicine (pre-med) |
| 17 | Cognitive Science | NB | UX and product design, Research and PhD programs, Data analytics and data science |
| 22 | Data Science | NB NWK | Data analytics and data science, Software engineering |
| 26 | English | NB NWK CMD | PR, media, and journalism, Law school |
| 34 | Foreign languages | NB NWK CMD | Government and public policy, Law school |
| 35 | Women's, Gender, and Sexuality Studies | NB NWK | Government and public policy, Social work practice, Law school |
| 36 | Genetics | NB | Research and PhD programs, Medicine (pre-med), Medical devices and biotech |
| 39 | History | NB NWK CMD | Law school, Government and public policy, Research and PhD programs |
| 41 | Industrial engineering | NB | Supply chain and operations, Management consulting, Data analytics and data science |
| 42 | Information systems (BAIT / ITI at NB; MIS at NWK) | NWK (MIS); NB BAIT is #11 | Data analytics and data science, Cybersecurity, Management consulting |
| 44 | Journalism | NB NWK | PR, media, and journalism |
| 45 | Labor & Employment Relations | NB | Human resources and people operations, Law school |
| 50 | Molecular Biology & Biochemistry | NB | Medicine (pre-med), Research and PhD programs, Pharmaceutical industry |
| 51 | Neuroscience and Behavior | NWK | Medicine (pre-med), Research and PhD programs, Clinical psychology and counseling |
| 57 | Philosophy | NB NWK CMD | Law school, Research and PhD programs |
| 58 | Physics | NB NWK CMD | Research and PhD programs, Data analytics and data science, Software engineering |
| 63 | Public Policy | NB | Government and public policy, Law school |
| 65 | Sociology | NB NWK CMD | Social work practice, Government and public policy, Research and PhD programs |
| 70 | Religion | NB | Research and PhD programs, Law school, Social work practice |

### Need at least one new path (27)

| # | Major | Campuses | Existing paths that partly fit | New path it needs |
|---|---|---|---|---|
| 2 | Aerospace engineering | NB | Mechanical design and manufacturing, Research and PhD programs | aerospace and defense |
| 3 | Agriculture and Food Systems | NB | none of the current paths | agriculture and food systems |
| 4 | Animal Science | NB | Research and PhD programs | veterinary (pre-vet) |
| 6 | Art history | NB NWK | Research and PhD programs | museums and the arts |
| 14 | Chemical engineering | NB | Pharmaceutical industry, Research and PhD programs | chemical and process engineering |
| 16 | Civil engineering | NB | none of the current paths | civil and infrastructure engineering |
| 19 | Computer engineering (Electrical and Computer Engineering) | NB | Software engineering, Cybersecurity, Research and PhD programs | electrical and hardware engineering |
| 24 | Electrical engineering (Electrical and Computer Engineering) | NB | Software engineering, Cybersecurity, Research and PhD programs | electrical and hardware engineering |
| 25 | Elementary education (5-year BA/BS + EdM) | NB | none of the current paths | teaching (certification) |
| 27 | Environmental Sciences | NB NWK | Research and PhD programs, Government and public policy | environment and sustainability |
| 28 | Environmental studies | NB | Government and public policy | environment and sustainability |
| 30 | Film & Television Production | NB | PR, media, and journalism | film and media production |
| 32 | Fine arts (Visual Arts) | NB NWK CMD | none of the current paths | arts and creative careers |
| 33 | Food Science | NB | Packaging engineering and consumer products, Research and PhD programs | food industry R&D |
| 37 | Graphic design | NB NWK CMD | UX and product design, Marketing, brand, and digital | arts and creative careers |
| 38 | Health Administration | NB CMD | Public health practice | healthcare administration |
| 46 | Marine Sciences | NB | Research and PhD programs | environment and sustainability |
| 48 | Mathematics | NB NWK CMD | Data analytics and data science, Investment banking and markets, Research and PhD programs | actuarial; teaching (certification) |
| 53 | Nutritional Sciences | NB | Physical therapy, PA, and allied health | dietitian (RDN) |
| 55 | Performing arts (Theater, Music, Dance) | NB NWK CMD | none of the current paths | performing arts |
| 61 | Public & Nonprofit Administration | NWK | Government and public policy | nonprofit management |
| 66 | Special education (5-year BA/BS + EdM) | NB | none of the current paths | teaching (certification) |
| 67 | Sport Management | NB | Marketing, brand, and digital | sports industry |
| 68 | Statistics | NB CMD | Data analytics and data science, Research and PhD programs | actuarial |
| 71 | Turfgrass Science (Plant Science) | NB | none of the current paths | agriculture and food systems |
| 72 | Urban Planning & Design | NB | Government and public policy | urban planning |
| 73 | Video Game Design / Digital Studies | NWK CMD | Software engineering, UX and product design | game development |

### New career paths these imply (20)

| New path | Majors |
|---|---|
| teaching (certification) | #25, #48, #66 |
| environment and sustainability | #27, #28, #46 |
| agriculture and food systems | #3, #71 |
| electrical and hardware engineering | #19, #24 |
| arts and creative careers | #32, #37 |
| actuarial | #48, #68 |
| aerospace and defense | #2 |
| veterinary (pre-vet) | #4 |
| museums and the arts | #6 |
| chemical and process engineering | #14 |
| civil and infrastructure engineering | #16 |
| film and media production | #30 |
| food industry R&D | #33 |
| healthcare administration | #38 |
| dietitian (RDN) | #53 |
| performing arts | #55 |
| nonprofit management | #61 |
| sports industry | #67 |
| urban planning | #72 |
| game development | #73 |
