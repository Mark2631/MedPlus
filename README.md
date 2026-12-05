# Med+

**Every visit. One clear next step.**

Med+ is a connected healthcare institution and patient continuity platform. It includes an institution workspace for patient and care operations, and a patient application for released health records, care plans, medication check-ins, appointments and communication.

## Current build

This repository contains a **frontend-first MVP demonstration** built with:
- Next.js App Router
- React and TypeScript
- Tailwind CSS v4 (base tooling) with a project-owned design system
- Lucide icons
- Browser-local demo persistence

There is deliberately no backend, authentication provider, database, payment gateway, SMS/WhatsApp gateway, email integration or live notification service in this phase.

## Run locally

Requirements: Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Demo entry points

- `/` — portal selection
- `/workspace` — institution management workspace
- `/patient` — patient application

## Included workflows

### Institution workspace
- Overview with patient, appointment, follow-up and inbox summaries
- Patient directory, search, registration and patient profile
- Patient timeline and record release controls
- Appointment creation, filtering, status updates and schedule view
- Encounter creation and chronological medical record listing
- Patient care inbox with replies, assignment and resolution
- Follow-up task creation and status management
- Medication review queue and patient-reported concern visibility
- Institution profile, department and staff roster views
- Personal preferences and demo data reset

### Patient application
- Patient home with next appointment, current care and communications
- Released encounter timeline and medication record visibility
- Medication check-ins using Taken and Missed patient-reported states
- Appointment requests and appointment history
- Patient-to-institution message threads
- Editable contact details and accessibility controls
- Responsive desktop and mobile navigation

## Demo data and persistence

All seed records are fictional. Changes are stored in the current browser's localStorage under `medplus.frontend-demo.v1`. They persist after refresh in that browser and are not shared with another device, browser or user. The institution and patient portals read from the same local demo store.

Use **Settings → Reset demo data** in the institution workspace to restore the initial seed state.

## Safety and scope

- This is a front-end prototype, not a production electronic health record.
- Do not enter real patient or staff personal information.
- No real clinical decisions are made by the application.
- Prescription and care instructions are illustrative placeholders; qualified professionals remain responsible for clinical decisions.
- Medication logs are patient-reported and do not verify ingestion or clinical adherence.
- Record release controls demonstrate the intended workflow but are not a security boundary.
- Local browser storage is not suitable for real health information.
- No production security, privacy, regulatory or interoperability certification is implied.

## Engineering principles

- Keep patient identity separate from encounters.
- Preserve encounters as distinct historical records.
- Keep prescriptions separate from dispensing.
- Distinguish professional records from patient-reported logs.
- Make status and ownership visible for appointments and follow-up tasks.
- Keep UI components reusable and workflows explicit.
- Keep browser storage behind a small demo-store adapter so it can later be replaced by a properly secured backend.
- Do not expose a clinical instruction until an authorised workflow has released it to the patient.
- Do not invent diagnosis, medication, dosage, supplement or nutrition advice.

## Next engineering phase

Replace the local demo store with a reviewed PostgreSQL/Supabase data model, authentication and table-by-table Row Level Security policies. Implement identity verification and institution-scoped access before any real patient data is introduced. Add auditable clinical amendments, private document storage, backup and recovery, and qualified clinical governance before production use.
