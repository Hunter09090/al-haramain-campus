# Al-Haramain Model Madrasa — Professional Website Architecture

## Product vision
A coherent institutional platform with one design system, predictable navigation, responsive page templates, clear user roles, and a separation between public information and authenticated campus services.

## Global information architecture

### 1. Public website
- Home
- About the institution
- Academic departments
- Teachers and staff
- Achievements
- Notices and announcements
- Online admission
- Gallery and campus activities
- Academic calendar
- Co-curricular activities
- ICT education
- Contact and privacy policy

### 2. Admin workspace
- Overview and operational summary
- Website content: notices, achievements, departments, teachers, gallery
- Admissions: applications, review and status
- Academic records: student directory, results, class routines, calendar
- Campus operations: guardian relationships and attendance
- System administration: authorized administrators, access review, audit and backup procedures (future module)

### 3. Teacher workspace
- Teacher home and profile
- Assigned classes and timetable
- Class attendance (future, requires verified teacher-to-class assignment)
- Academic notices and announcements
- Student progress (only when explicit authorization and data model are approved)

### 4. Student workspace
- Student home
- Personal profile
- Class routine
- Own attendance
- Own results
- Notices and academic calendar

### 5. Guardian workspace
- Guardian home
- Linked children
- Each child's permitted attendance and results (results require a separately reviewed guardian authorization)
- Notices and calendar
- Contact and support

## Shared page anatomy
1. Institutional identity header and primary navigation
2. Breadcrumb / page title and short page purpose
3. Main content in a consistent responsive grid
4. Contextual actions, status and empty/loading/error states
5. Shared footer with institutional links and contact details

## Design system
- Brand palette: deep institutional green, warm muted gold, neutral surface and readable ink.
- Typography: Hind Siliguri for Bangla and system sans-serif fallback.
- Layout: centered content width, consistent spacing, responsive 12-column grid where appropriate.
- Components: buttons, cards, forms, tables, badges, alerts, breadcrumbs, page headers, navigation, footer.
- Interaction: visible keyboard focus, touch-friendly controls, reduced-motion support, semantic landmarks.
- Responsive breakpoints: mobile-first, tablet, desktop; no horizontal overflow.

## Routing and access model

| Route | Audience | Access |
|---|---|---|
| index.html and public information pages | Everyone | Public |
| admission.html | Applicants/guardians | Public submission; personal records private |
| login.html | Approved campus users | Public login page |
| admin.html and admin-* pages | Admin | Admin authorization required |
| dashboard.html | Authenticated student/teacher landing | Role-specific links must be gated |
| student-attendance.html | Student | Own UID only |
| guardian-portal.html | Guardian | Active linked children only |
| teacher-management.html | Admin | Admin only |

## Implementation sequence
1. Shared visual foundation and site-wide navigation patterns.
2. Consistent public-page templates and institutional content hierarchy.
3. Role-specific dashboard shells and grouped navigation.
4. Responsive behavior, accessibility and empty/error/loading states.
5. Gradual migration of each existing page while preserving its Firebase behavior and data schema.
6. Role-by-role functional verification, Firebase Rules tests and production release.

## Preservation / non-regression constraints
- Keep all existing institutional content, images, links, contact numbers and Firestore data.
- Do not delete existing files or silently change existing route names.
- Keep old routes working; use redirects only when a replacement route is verified.
- Do not expose private student, guardian, admission or teacher information in public pages.
- The new shared CSS is a visual foundation, not proof that every page has been fully migrated or function-tested.
