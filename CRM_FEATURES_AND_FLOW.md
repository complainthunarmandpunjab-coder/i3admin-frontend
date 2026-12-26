# i3 Global Education CRM — Complete Features, 4 Dashboards & Web Student Flow

> **Project Paths:**
> - **Admin & Staff CRM:** `d:\Batch 61\job place working\study\i3global-admin`
> - **Public Website & Student Portal:** `d:\Batch 61\job place working\study\i3globaleducation-fronted`
> - **Backend API Base:** `https://adminbackend.i3consultant.com/api/v1` (Student Portal: `/api/v1/portal`)

---

## 1. Core Platform & Security Features (`i3global-admin`)

- **Interactive 3D Lanyard Authentication (`Login.tsx`):**
  - Password login with show/hide toggle and Forgot/Reset Password flow (`/reset-password`).
  - **Mobile QR / SIM Match Login (`/qr-auth`):** Live 120-second QR session with polling to authorize desktop login from a registered mobile phone.
  - **VIP Post-Login Briefing (`VipPassSurpriseModal.tsx`):** Animated 3D Consultant Pass & Daily Mission Boarding Pass showing live lead/client targets.
- **Role-Based Access Control (`RoleGuard` & `CRMLayout.tsx`):**
  - Dynamic sidebar and route protection across 4 distinct operational dashboards.
  - Granular per-user **`accessibleTabs`** permission system configured from Staff Management.
- **Real-Time Polling & Alerts (`CRMLayout.tsx`):**
  - Polls every **6 seconds** for new Google Form / Meta leads, notifications, and internal messages.
  - Instant audio alert, desktop browser notification, and in-app toast popup for new incoming student leads.

---

## 2. The 4 Dashboards (Alag Alag Detail)

### Dashboard 1: Enterprise Admin Dashboard (`/admin`)
**Target User:** Super Admin / Executive Director (`role: 'admin'`)

- **Main Dashboard (`AdminDashboard.tsx`):**
  - Hero summary banner with live organization metrics.
  - **KPI Overview Cards:** Total Leads, Total Students, Total Staff, Total Universities, Total Applications.
  - **Analytics Charts:** Application Status Donut Chart (Pending / Approved / Rejected) & Applications Overview Bar Chart.
  - **Recent Applications & Follow-ups:** Live application feed with assigned consultant tracking.
- **Admin Sidebar Modules:**
  - **Google Form Leads (`/admin/google-forms`):**
    - Country/Stream-wise categorization (Hungary, France, Germany, Italy, UK, USA, etc.).
    - **Bulk Sheet Auto-Assignment:** Assign an entire Google Form stream (`assignEntireSheet`) to a specific consultant so all current and future submissions route automatically.
    - Lead status pipeline (`New`, `Contacted`, `Follow-up`, `Interested`, `Qualified`, `Application Started`, `Converted`, `Lost`), conversation notes, WhatsApp outreach templates, and **Convert Lead to Student**.
  - **General Leads (`/admin/leads`):** Manage Meta Ads, Website, Walk-in, and manual leads with priority tags (`HOT`, `WARM`, `COLD`).
  - **Students / Clients (`/admin/students`):** Full student directory with Passport, Academic, Visa info, referral binding, and **Forward to Processor** action.
  - **Applications (`/admin/applications`):** End-to-end admission & visa stage tracking (`Draft` $\rightarrow$ `Documents Pending` $\rightarrow$ `Ready for Submission` $\rightarrow$ `Submitted` $\rightarrow$ `Under Review` $\rightarrow$ `Conditional Offer` $\rightarrow$ `Unconditional Offer` $\rightarrow$ `Visa Processing` $\rightarrow$ `Visa Approved` / `Visa Rejected` $\rightarrow$ `Completed`).
  - **Universities (`/admin/universities`):** Manage partner universities, campuses, degree programs, tuition fees, intake dates, and entry requirements.
  - **Accounts & Fees (`/admin/accounts`):** View student fee ledgers, transaction history, consultant collections, commission ledger, and audit trail *(Expenses tab is hidden from Admin and restricted to Accountant only)*.
  - **Staff / Team (`/admin/team`):** Add/edit team members, assign roles (`admin`, `accountant`, `staff`, `processor`, `agent`), auto-generate Referral Codes (`I3ADM`, `I3ACC`, `I3SC`/`AICD`, `I3PRO`, `I3AGT`), and customize per-user `accessibleTabs`.
  - **Documents (`/admin/documents`):** Central document verification vault.
  - **Messages (`/admin/messages`):** Internal team & admin messaging hub.
  - **Notifications (`/admin/notifications`):** System-wide activity and lead alerts.
  - **Reports & Analytics (`/admin/reports`):** Performance, conversion, and intake analytics.
  - **Profile & Settings (`/admin/profile`, `/admin/settings`):** Organization title, referral auto-binding toggle, and Student Portal API configuration.

---

### Dashboard 2: Accountant / Finance Dashboard (`role: 'accountant'` / `I3ACC`)
**Target User:** Finance & Accounts Officer (`isAccountant` check in `CRMLayout.tsx` & `AdminAccounts.tsx`)

- **Focused Finance Workspace:**
  - Uses `/admin` base route with **restricted sidebar tabs** (`dashboard`, `accounts`, `messages`, `notifications`, `profile`).
  - Personal profile card shows `Accountant` designation and assigned referral code.
- **Accounts & Fees Ledger (`AdminAccounts.tsx` — 7 Complete Tabs):**
  - **Overview:** Total Consultancy Revenue, Total Collected Fees, Pending Receivables, and **Net Retained Profit** (after deducting office expenses).
  - **Students Ledger:** Search & filter students by payment status (`PAID`, `PARTIAL`, `PENDING`).
  - **Record Installment & PDF Slip (`feeSlipGenerator.ts`):** Record partial/full installments with payment method (`ONLINE`, `BANK_TRANSFER`, `CASH`, `CHEQUE`), deposit bank account, due date, and generate a **printable official PDF Fee Receipt Slip**.
  - **Transactions:** Chronological payment ledger with method filters and **CSV Export**.
  - **Consultants:** Fee & revenue breakdown grouped by Consultant / Referral Code.
  - **Audit:** Financial audit log tracking fee updates and transactions.
  - **Commission:** Partner/Agent commission calculations.
  - **Expenses & Overhead *(Exclusive to Accountant Only)*:**
    - Add, edit, and delete office expenses (Rent, Utilities, Courier, Salaries, Marketing, etc.).
    - **Custom Category Creation:** Add custom expense categories on the fly; saved automatically in dropdown for future entries.
    - Real-time deduction from total revenue to calculate Net Retained Profit.

---

### Dashboard 3: Consultant / Staff & Agent Partner Dashboard (`/staff`)
**Target User:** Education Consultants (`role: 'staff'`) & Referral Agent Partners (`role: 'agent'`)

- **Main Dashboard (`StaffDashboard.tsx`):**
  - Dynamic Hero Banner (**Consultant Dashboard** vs. **Education Agent Portal**).
  - **Top 5 Metric Cards:** My Leads / My Referrals, My Students, Applications, Approved, Pending/Rejected.
  - **Strict Data Isolation:** Filters students, leads, and applications by the logged-in user's `referralNumber` or `assignedStaffId`.
- **Staff / Agent Sidebar Modules:**
  - **My Leads (`/staff/leads`):** *(Shown to Consultants)* Work on assigned Google Form / Meta leads, write follow-up notes, send WhatsApp templates, update status, and convert qualified leads into Students.
  - **My Students (`/staff/clients`):** View & update assigned/referred students' academic records, passport info, and notes.
  - **Applications (`/staff/applications`):** Monitor university application progress and view stage timeline modals.
  - **Universities / Sub-Agents (`/staff/agents`):** Browse university catalog and register/manage Education Agents under the consultant's profile (auto-generates `I3AGT...` referral code).
  - **Documents (`/staff/documents`):** Upload and manage required student documents (`Passport`, `CNIC`, `Academic Certificates`, `Transcripts`, `English Test`, `CV`, `SOP`, `Financial Documents`).
  - **Messages, Notifications, Reports, Profile, Settings (`/staff/messages`, `/staff/notifications`, `/staff/reports`, `/staff/profile`, `/staff/settings`).**

---

### Dashboard 4: Admissions & Visa Processor Dashboard (`/processor`)
**Target User:** Application & Visa Processing Officer (`role: 'processor'`)

- **Main Dashboard (`ProcessorDashboard.tsx`):**
  - **Application Processing HQ** Hero Banner with quick actions (`Review Queue`, `All Applications`).
  - **Interactive Verification Tasks Checklist:** Check off daily compliance tasks (Transcripts verification, Application file submission, CAS/Offer letter issuance, Visa financials check).
  - **Processing Pipeline & Charts:** Donut distribution (`In Queue`, `Under Review`, `Approved`) and activity bar chart.
  - **Priority Document Queue (`displayQueueStudents`):** Quick view of students awaiting transcript, bank statement, or English test verification.
  - **Live Applications Table:** Real-time list of student applications across all consultants for processing.
- **Processor Sidebar Modules:**
  - **Processing Queue (`/processor/students`):** Inspect forwarded student files, verify passport/academic readiness.
  - **Applications (`/processor/applications`):** Submit university applications, update offer statuses (`Conditional Offer`, `Unconditional Offer`), manage CAS/eCoE, and track `Visa Processing` $\rightarrow$ `Visa Approved`.
  - **Universities (`/processor/universities`):** Verify university admission requirements, tuition fees, and intake deadlines.
  - **Messages, Notifications, Profile (`/processor/messages`, `/processor/notifications`, `/processor/profile`).**

---

## 3. Web-to-CRM Student Flow (`i3globaleducation-fronted` $\rightarrow$ `i3global-admin`)

Students enter the ecosystem from the public website (`i3globaleducation-fronted`) through **two main paths**:

### Flow A: Website Inquiry / Apply / Consultation $\rightarrow$ CRM Lead Pipeline
1. **Student Action on Web:** Student visits `/apply` (Online University Application), `/consultation` (Book Free 1-on-1 Consultation), `/contact`, or submits a Google Form / Meta Ad.
2. **Real-Time Lead Sync:** Submission enters the backend lead queue. `i3global-admin` polls every 6 seconds and triggers an instant sound + desktop/toast notification.
3. **Admin Assignment:** Admin views the lead in **Google Form Leads** or **General Leads** and assigns it to a Consultant (individually or via automatic stream assignment).
4. **Consultant Outreach & Conversion:** Consultant contacts the student via built-in **WhatsApp Templates** or phone, updates lead status (`Contacted` $\rightarrow$ `Qualified`), and clicks **Convert to Student**.

### Flow B: Student Web Portal Self-Service (`/login` & `/dashboard`)
1. **Registration with Referral Binding (`/login`):**
   - Student creates an account via `POST /api/v1/portal/auth/register` (Name, Email, Phone, Password, and optional **Referral Code**).
   - If a Consultant/Agent **Referral Code** (e.g., `AICD000001` or `I3AGT00001`) is entered, the student is automatically linked to that Consultant/Agent inside the CRM.
2. **Student Web Dashboard (`/dashboard` — 7 Portal Tabs):**
   - **Dashboard:** Overview of application status, assigned counsellor contact info, and notifications.
   - **Profile:** Student updates Full Name, Phone, Passport Number, CNIC, Preferred Country, and Preferred University (`PUT /api/v1/portal/profile`).
   - **Documents:** Student uploads required PDFs/images (`Passport`, `Transcripts`, `IELTS`, etc.) directly to the cloud; visible immediately to their Consultant and Processor in CRM.
   - **Universities:** Browse active universities synced live from CRM (`GET /api/v1/portal/universities`).
   - **Applications:** View submitted university applications and live status updates pushed by the Processor (`GET /api/v1/portal/applications`).
   - **Fees:** View total fee, paid installments, remaining balance, and payment history synced from **Accounts & Fees**.
   - **Notifications:** Receive real-time updates when documents are verified, offers arrive, or fees are recorded (`GET /api/v1/portal/notifications`).

### End-to-End Lifecycle Diagram

```mermaid
flowchart LR
    Web["Website Forms / Student Portal<br/>(i3globaleducation-fronted)"] -->|Lead Form / Portal Signup| API["Backend API<br/>(/api/v1 & /api/v1/portal)"]
    API -->|New Lead Alert 6s Poll| Admin["1. Admin Dashboard<br/>Assigns Lead / Stream"]
    Admin -->|Assigned via Staff ID / Referral| Staff["3. Consultant / Agent<br/>WhatsApp, Notes & Convert"]
    API -->|Direct Referral Signup| Staff
    Staff -->|Forwards Verified File| Proc["4. Processor Dashboard<br/>University Submission & Visa"]
    Staff -->|Fee Structure & Payments| Acc["2. Accountant Dashboard<br/>Installments, Slips & Expenses"]
    Proc -->|Offer / CAS / Visa Status| Web
    Acc -->|Fee Ledger & Receipts| Web
```
