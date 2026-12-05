"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import {
  Activity, AlertCircle, ArrowDownRight, ArrowRight, ArrowUpRight, Bell,
  CalendarCheck, CalendarClock, CalendarDays, Check, CheckCircle2, ChevronDown,
  ChevronLeft, ChevronRight, ClipboardList, Clock3, Download, FileHeart,
  FileText, Filter, HeartPulse, Inbox, ListChecks, Menu, MessageCircle,
  MessageSquareText, MoreHorizontal, Pill, Plus, Search, Send, Settings,
  ShieldCheck, SlidersHorizontal, Stethoscope, Users, UserRoundPlus, X,
  Building2, CircleHelp, Sparkles, PanelLeftClose, UserRound, MapPin,
} from "lucide-react";
import {
  DEMO_INSTITUTION,
  type Appointment, type Encounter, type FollowUpTask, type MessageThread,
  type Medication, type CareInstruction, type Patient,
} from "@/lib/demo-data";
import { makeDemoId, useDemoStore } from "@/lib/demo-store";
import { Avatar, Badge, Button, EmptyState, Field, IconButton, Modal, Panel, SectionHeading, TextInput } from "@/components/ui";
import { Brand, DemoNotice } from "@/components/brand";

type ViewKey = "overview" | "patients" | "patient-detail" | "appointments" | "records" | "inbox" | "follow-ups" | "medication-reviews" | "institution" | "settings";
type ModalKey = "patient" | "appointment" | "encounter" | "prescription" | "instruction" | "staff" | "task" | null;

const navigation = [
  { label: "Overview", key: "overview" as const, icon: Activity, group: "WORKSPACE" },
  { label: "Patients", key: "patients" as const, icon: Users, group: "WORKSPACE" },
  { label: "Appointments", key: "appointments" as const, icon: CalendarDays, group: "WORKSPACE" },
  { label: "Medical records", key: "records" as const, icon: FileHeart, group: "CARE DELIVERY" },
  { label: "Care inbox", key: "inbox" as const, icon: MessageSquareText, group: "CARE DELIVERY" },
  { label: "Follow-ups", key: "follow-ups" as const, icon: ListChecks, group: "CARE DELIVERY" },
  { label: "Medication reviews", key: "medication-reviews" as const, icon: Pill, group: "CARE DELIVERY" },
  { label: "Institution", key: "institution" as const, icon: Building2, group: "ADMINISTRATION" },
  { label: "Settings", key: "settings" as const, icon: Settings, group: "ADMINISTRATION" },
];

const pageTitles: Record<ViewKey, { title: string; subtitle: string }> = {
  overview: { title: "Overview", subtitle: "A clear view of today's care and what needs attention." },
  patients: { title: "Patients", subtitle: "Find and manage patient profiles at your institution." },
  "patient-detail": { title: "Patient profile", subtitle: "Patient summary, records and ongoing care." },
  appointments: { title: "Appointments", subtitle: "Coordinate visits across your clinical teams." },
  records: { title: "Medical records", subtitle: "A chronological record of encounters and care decisions." },
  inbox: { title: "Care inbox", subtitle: "Keep patient conversations with the right care team." },
  "follow-ups": { title: "Follow-ups", subtitle: "Make every outstanding care action accountable." },
  "medication-reviews": { title: "Medication reviews", subtitle: "Review patient-reported concerns and dispensing status." },
  institution: { title: "Institution", subtitle: "Manage your facility, departments and staff access." },
  settings: { title: "Settings", subtitle: "Personal workspace preferences and controls." },
};

const cx = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(" ");
const dateLabel = (value: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }) =>
  new Date(value).toLocaleDateString("en-KE", options);
const timeLabel = (value: string) =>
  new Date(value).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" });
const initials = (value: string) => value.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
const patientName = (patients: Patient[], id: string) => patients.find((patient) => patient.id === id)?.name ?? "Unknown patient";
const patientMrn = (patients: Patient[], id: string) => patients.find((patient) => patient.id === id)?.mrn ?? "—";

function downloadCsv(filename: string, rows: string[][]) {
  const escapeCell = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const content = rows.map((row) => row.map(escapeCell).join(",")).join("\\r\\n");
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function statusTone(status: string): "neutral" | "green" | "amber" | "red" | "blue" | "purple" {
  if (["Completed", "Confirmed", "Active", "Dispensed", "Resolved"].includes(status)) return "green";
  if (["Open", "Requested", "In progress", "Review requested", "Checked in"].includes(status)) return "amber";
  if (["Cancelled", "No-show", "Urgent"].includes(status)) return "red";
  if (["Assigned", "In review", "Referred"].includes(status)) return "blue";
  return "neutral";
}

function PageTitle({ children }: { children: ReactNode }) {
  return <h2 className="content-title">{children}</h2>;
}

export function WorkspaceApp() {
  const { state, update, reset, ready } = useDemoStore();
  const [activeView, setActiveView] = useState<ViewKey>("overview");
  const [selectedPatientId, setSelectedPatientId] = useState("pat-amina");
  const [selectedThreadId, setSelectedThreadId] = useState("thread-1");
  const [modal, setModal] = useState<ModalKey>(null);
  const [search, setSearch] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState("");

  const selectedPatient = state.patients.find((patient) => patient.id === selectedPatientId) ?? state.patients[0];
  const selectedThread = state.threads.find((thread) => thread.id === selectedThreadId) ?? state.threads[0];

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  };

  const openPatient = (patientId: string) => {
    setSelectedPatientId(patientId);
    setActiveView("patient-detail");
  };

  const handlePatientSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    if (!name) return;
    const nextNumber = String(state.patients.length + 124).padStart(6, "0");
    const patient: Patient = {
      id: makeDemoId("pat"),
      mrn: `MHC-${nextNumber}`,
      name,
      dateOfBirth: String(form.get("dob") ?? ""),
      sex: String(form.get("sex") ?? "Not specified"),
      phone: String(form.get("phone") ?? ""),
      email: String(form.get("email") ?? ""),
      bloodGroup: "Not recorded",
      allergies: [],
      status: "Active",
      registeredAt: new Date().toISOString().slice(0, 10),
      lastVisit: "No visits yet",
      nextOfKin: "",
      emergencyPhone: "",
      notes: "New fictional demonstration profile. Verify all information in a real clinical workflow.",
    };
    update((current) => ({ ...current, patients: [patient, ...current.patients] }));
    setSelectedPatientId(patient.id);
    setActiveView("patient-detail");
    setModal(null);
    notify("Patient profile created in this browser demo.");
  };

  const handleAppointmentSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const patientId = String(form.get("patientId") ?? "");
    const date = String(form.get("date") ?? "");
    const time = String(form.get("time") ?? "");
    if (!patientId || !date || !time) return;
    const appointment: Appointment = {
      id: makeDemoId("apt"),
      patientId,
      startsAt: new Date(`${date}T${time}`).toISOString(),
      durationMinutes: Number(form.get("duration") ?? 30),
      clinician: String(form.get("clinician") ?? "Dr. Morgan"),
      department: String(form.get("department") ?? "General Practice"),
      type: String(form.get("type") ?? "Consultation"),
      reason: String(form.get("reason") ?? "Appointment requested"),
      status: "Confirmed",
      location: String(form.get("location") ?? "Consultation room 1"),
    };
    update((current) => ({ ...current, appointments: [...current.appointments, appointment].sort((a, b) => a.startsAt.localeCompare(b.startsAt)) }));
    setModal(null);
    notify("Appointment added to the demo schedule.");
  };

  const handleEncounterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const patientId = String(form.get("patientId") ?? "");
    const summary = String(form.get("summary") ?? "").trim();
    if (!patientId || !summary) return;
    const encounter: Encounter = {
      id: makeDemoId("enc"),
      patientId,
      institution: DEMO_INSTITUTION.name,
      department: String(form.get("department") ?? "General Practice"),
      clinician: String(form.get("clinician") ?? "Dr. Alex Morgan"),
      date: new Date().toISOString(),
      type: String(form.get("type") ?? "Consultation"),
      summary,
      assessment: String(form.get("assessment") ?? "Assessment to be completed by the authorised clinician."),
      plan: String(form.get("plan") ?? "Care plan to be documented by the authorised clinician."),
      status: "Open",
      releasedToPatient: false,
    };
    update((current) => ({ ...current, encounters: [encounter, ...current.encounters] }));
    setSelectedPatientId(patientId);
    setActiveView("patient-detail");
    setModal(null);
    notify("New encounter created as an open draft.");
  };

  const handlePrescriptionSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const patientId = String(form.get("patientId") ?? "");
    const encounterId = String(form.get("encounterId") ?? "");
    const name = String(form.get("name") ?? "").trim();
    if (!patientId || !encounterId || !name) return;
    const medication: Medication = {
      id: makeDemoId("med"),
      patientId,
      encounterId,
      name,
      displayStrength: [String(form.get("strength") ?? "").trim(), String(form.get("form") ?? "").trim()].filter(Boolean).join(" · "),
      dose: String(form.get("dose") ?? "").trim(),
      route: String(form.get("route") ?? "").trim(),
      frequency: String(form.get("frequency") ?? "").trim(),
      duration: String(form.get("duration") ?? "").trim(),
      quantity: String(form.get("quantity") ?? "").trim(),
      warnings: String(form.get("warnings") ?? "").trim(),
      directions: String(form.get("directions") ?? "").trim(),
      schedule: String(form.get("schedule") ?? "Morning").split(",").map((part) => part.trim()).filter(Boolean),
      startDate: String(form.get("startDate") ?? new Date().toISOString().slice(0, 10)),
      endDate: String(form.get("endDate") ?? ""),
      prescriber: String(form.get("prescriber") ?? "Dr. Alex Morgan"),
      pharmacyStatus: "Pending",
      status: "Active",
      reviewStatus: "No review",
      releasedToPatient: false,
    };
    update((current) => ({ ...current, medications: [medication, ...current.medications] }));
    setSelectedPatientId(patientId);
    setActiveView("patient-detail");
    setModal(null);
    notify("Prescription record saved. Pharmacy dispensing is pending.");
  };

  const handleInstructionSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const patientId = String(form.get("patientId") ?? "");
    const title = String(form.get("title") ?? "").trim();
    const content = String(form.get("content") ?? "").trim();
    if (!patientId || !title || !content) return;
    const instruction: CareInstruction = {
      id: makeDemoId("care"),
      patientId,
      encounterId: String(form.get("encounterId") ?? "") || undefined,
      category: String(form.get("category") ?? "Self-care") as CareInstruction["category"],
      title,
      content,
      author: String(form.get("author") ?? "Dr. Alex Morgan"),
      createdAt: new Date().toISOString(),
      releasedToPatient: false,
    };
    update((current) => ({ ...current, careInstructions: [instruction, ...current.careInstructions] }));
    setSelectedPatientId(patientId);
    setActiveView("patient-detail");
    setModal(null);
    notify("Care instruction saved as an internal draft.");
  };

  const handleStaffSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    if (!name || !email) return;
    update((current) => ({
      ...current,
      staff: [...current.staff, {
        id: makeDemoId("staff"),
        name,
        email,
        role: String(form.get("role") ?? "Nurse"),
        department: String(form.get("department") ?? "Outpatient"),
        status: "Invited",
      }],
    }));
    setModal(null);
    notify("Staff invitation added to the local demo.");
  };

  const handleTaskSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const patientId = String(form.get("patientId") ?? "");
    const title = String(form.get("title") ?? "").trim();
    if (!patientId || !title) return;
    const task: FollowUpTask = {
      id: makeDemoId("task"),
      patientId,
      title,
      description: String(form.get("description") ?? ""),
      owner: String(form.get("owner") ?? "Care team"),
      dueDate: String(form.get("dueDate") ?? new Date().toISOString().slice(0, 10)),
      priority: String(form.get("priority") ?? "Routine") as FollowUpTask["priority"],
      status: "Open",
      patientVisible: form.get("patientVisible") === "yes",
    };
    update((current) => ({ ...current, followUps: [task, ...current.followUps] }));
    setModal(null);
    notify("Follow-up task assigned in the demo.");
  };

  const sendReply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = String(form.get("reply") ?? "").trim();
    if (!body || !selectedThread) return;
    update((current) => ({
      ...current,
      threads: current.threads.map((thread) => thread.id === selectedThread.id ? {
        ...thread,
        status: "Waiting for patient",
        updatedAt: new Date().toISOString(),
        messages: [...thread.messages, {
          id: makeDemoId("msg"),
          sender: "Care team",
          senderName: "Meridian Care Team",
          body,
          sentAt: new Date().toISOString(),
          read: true,
        }],
      } : thread),
    }));
    notify("Reply added to the conversation.");
    event.currentTarget.reset();
  };

  const updateAppointmentStatus = (appointmentId: string, status: Appointment["status"]) => {
    update((current) => ({ ...current, appointments: current.appointments.map((appointment) => appointment.id === appointmentId ? { ...appointment, status } : appointment) }));
    notify(`Appointment marked ${status.toLowerCase()}.`);
  };

  const completeEncounter = (encounterId: string) => {
    update((current) => ({ ...current, encounters: current.encounters.map((encounter) => encounter.id === encounterId ? { ...encounter, status: "Completed" } : encounter) }));
    notify("Encounter marked completed in the demo.");
  };

  const updateDispensingStatus = (medicationId: string) => {
    update((current) => ({
      ...current,
      medications: current.medications.map((medication) => medication.id === medicationId
        ? { ...medication, pharmacyStatus: "Dispensed" }
        : medication),
    }));
    notify("Pharmacy dispensing status recorded in the demo.");
  };

  const updateTaskStatus = (taskId: string, status: FollowUpTask["status"]) => {
    update((current) => ({ ...current, followUps: current.followUps.map((task) => task.id === taskId ? { ...task, status } : task) }));
    notify("Follow-up task updated.");
  };

  const pageMeta = pageTitles[activeView];
  const appointmentCount = state.appointments.filter((item) => item.status !== "Cancelled").length;
  const unreadMessages = state.threads.reduce((total, thread) => total + thread.messages.filter((message) => !message.read && message.sender === "Patient").length, 0);
  const openTasks = state.followUps.filter((task) => task.status !== "Completed").length;

  if (!ready) return <div className="app-loading"><Brand /><span>Preparing demonstration workspace…</span></div>;

  const setView = (key: ViewKey) => {
    setActiveView(key);
    setMobileNavOpen(false);
    setSearch("");
  };

  return (
    <div className="workspace-shell">
      <aside className={cx("sidebar", mobileNavOpen && "sidebar-open")}>
        <div className="sidebar-brand-row">
          <Brand href="/" />
          <IconButton label="Close navigation" className="mobile-only" onClick={() => setMobileNavOpen(false)}><X size={18} /></IconButton>
        </div>
        <button className="institution-switcher" type="button">
          <span className="institution-avatar">M</span>
          <span className="institution-switcher-copy">
            <strong>{DEMO_INSTITUTION.name}</strong>
            <small>Institution workspace</small>
          </span>
          <ChevronDown size={15} />
        </button>
        <nav className="side-navigation" aria-label="Institution navigation">
          {["WORKSPACE", "CARE DELIVERY", "ADMINISTRATION"].map((group) => (
            <div className="nav-group" key={group}>
              <span className="nav-group-label">{group}</span>
              {navigation.filter((item) => item.group === group).map((item) => {
                const Icon = item.icon;
                return (
                  <button key={item.key} className={cx("nav-item", activeView === item.key && "nav-item-active")} onClick={() => setView(item.key)}>
                    <Icon size={18} strokeWidth={1.8} />
                    <span>{item.label}</span>
                    {item.key === "inbox" && unreadMessages > 0 ? <span className="nav-count">{unreadMessages}</span> : null}
                    {item.key === "follow-ups" && openTasks > 0 ? <span className="nav-count muted-count">{openTasks}</span> : null}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <span className="help-icon"><CircleHelp size={17} /></span>
            <div><strong>Need a hand?</strong><small>Workspace guide</small></div>
            <ArrowUpRight size={14} />
          </div>
          <div className="sidebar-profile">
            <Avatar name="Alex Morgan" />
            <div className="sidebar-profile-copy"><strong>Alex Morgan</strong><small>Clinician · General Practice</small></div>
            <MoreHorizontal size={17} />
          </div>
          <div className="sidebar-demo-label">SAMPLE DATA WORKSPACE</div>
        </div>
      </aside>

      {mobileNavOpen ? <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} /> : null}

      <main className="workspace-main">
        <header className="topbar">
          <div className="topbar-left">
            <IconButton label="Open navigation" className="mobile-only" onClick={() => setMobileNavOpen(true)}><Menu size={19} /></IconButton>
            <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-divider">/</span><strong>{pageMeta.title}</strong></div>
          </div>
          <div className="topbar-actions">
            <label className="global-search">
              <Search size={16} />
              <input value={search} onChange={(event) => { const value = event.target.value; setSearch(value); if (value.trim()) { setActiveView("patients"); setMobileNavOpen(false); } }} placeholder="Search patients…" aria-label="Search patients" />
            </label>
            <IconButton label="Help and support"><CircleHelp size={18} /></IconButton>
            <IconButton label="Notifications" className="notification-button" onClick={() => setView("inbox")}><Bell size={18} /><i /></IconButton>
            <Avatar name="Alex Morgan" />
          </div>
        </header>

        <div className="workspace-content">
          <div className="content-topline">
            <div><span className="eyebrow">{DEMO_INSTITUTION.name.toUpperCase()}</span><div className="content-topline-sub">{new Date().toLocaleDateString("en-KE", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</div></div>
            <DemoNotice />
          </div>

          {activeView === "overview" ? (
            <OverviewView
              patients={state.patients}
              appointments={state.appointments}
              threads={state.threads}
              followUps={state.followUps}
              encounters={state.encounters}
              medications={state.medications}
              onNavigate={setView}
              onNewAppointment={() => setModal("appointment")}
              onNewPatient={() => setModal("patient")}
              onOpenPatient={openPatient}
              onOpenThread={(id) => { setSelectedThreadId(id); setView("inbox"); }}
              onOpenFollowUps={() => setView("follow-ups")}
              onUpdateAppointment={updateAppointmentStatus}
            />
          ) : null}

          {activeView === "patients" ? (
            <PatientsView patients={state.patients} search={search} onOpenPatient={openPatient} onAdd={() => setModal("patient")} />
          ) : null}

          {activeView === "patient-detail" && selectedPatient ? (
            <PatientDetailView
              patient={selectedPatient}
              encounters={state.encounters.filter((item) => item.patientId === selectedPatient.id)}
              appointments={state.appointments.filter((item) => item.patientId === selectedPatient.id)}
              medications={state.medications.filter((item) => item.patientId === selectedPatient.id)}
              careInstructions={state.careInstructions.filter((item) => item.patientId === selectedPatient.id)}
              threads={state.threads.filter((item) => item.patientId === selectedPatient.id)}
              onBack={() => setView("patients")}
              onNewEncounter={() => setModal("encounter")}
              onNewPrescription={() => setModal("prescription")}
              onNewInstruction={() => setModal("instruction")}
              onNewAppointment={() => setModal("appointment")}
              onNewTask={() => setModal("task")}
              onRelease={(encounterId) => {
                update((current) => ({ ...current, encounters: current.encounters.map((item) => item.id === encounterId ? { ...item, releasedToPatient: !item.releasedToPatient } : item) }));
                notify("Patient record visibility updated in the demo.");
              }}
              onToggleMedicationRelease={(medicationId) => {
                update((current) => ({ ...current, medications: current.medications.map((item) => item.id === medicationId ? { ...item, releasedToPatient: !item.releasedToPatient } : item) }));
                notify("Medication visibility updated in the demo.");
              }}
              onToggleInstructionRelease={(instructionId) => {
                update((current) => ({ ...current, careInstructions: current.careInstructions.map((item) => item.id === instructionId ? { ...item, releasedToPatient: !item.releasedToPatient } : item) }));
                notify("Care instruction visibility updated in the demo.");
              }}
              onCompleteEncounter={completeEncounter}
            />
          ) : null}

          {activeView === "appointments" ? (
            <AppointmentsView
              appointments={state.appointments}
              patients={state.patients}
              onCreate={() => setModal("appointment")}
              onOpenPatient={openPatient}
              onUpdateStatus={updateAppointmentStatus}
            />
          ) : null}

          {activeView === "records" ? (
            <RecordsView encounters={state.encounters} patients={state.patients} onNew={() => setModal("encounter")} onOpenPatient={openPatient} onCompleteEncounter={completeEncounter} onRelease={(id) => {
              update((current) => ({ ...current, encounters: current.encounters.map((item) => item.id === id ? { ...item, releasedToPatient: !item.releasedToPatient } : item) }));
              notify("Publication status updated.");
            }} />
          ) : null}

          {activeView === "inbox" ? (
            <InboxView threads={state.threads} patients={state.patients} selectedThread={selectedThread} onSelect={(id) => setSelectedThreadId(id)} onReply={sendReply} onOpenPatient={openPatient} onResolve={(id) => {
              update((current) => ({ ...current, threads: current.threads.map((thread) => thread.id === id ? { ...thread, status: "Resolved" } : thread) }));
              notify("Conversation marked resolved.");
            }} onAssign={(id) => {
              update((current) => ({ ...current, threads: current.threads.map((thread) => thread.id === id ? { ...thread, status: "Assigned", assignedTo: "Alex Morgan" } : thread) }));
              notify("Conversation assigned to you.");
            }} />
          ) : null}

          {activeView === "follow-ups" ? (
            <FollowUpsView tasks={state.followUps} patients={state.patients} onNew={() => setModal("task")} onOpenPatient={openPatient} onUpdateStatus={updateTaskStatus} />
          ) : null}

          {activeView === "medication-reviews" ? (
            <MedicationReviewsView medications={state.medications} patients={state.patients} threads={state.threads} onOpenPatient={openPatient} onMarkReviewed={(id) => {
              update((current) => ({ ...current, medications: current.medications.map((item) => item.id === id ? { ...item, reviewStatus: "Reviewed" } : item) }));
              notify("Medication review marked complete in the demo.");
            }} onCreateTask={() => setModal("task")} onDispense={updateDispensingStatus} onToggleRelease={(id) => {
              update((current) => ({ ...current, medications: current.medications.map((item) => item.id === id ? { ...item, releasedToPatient: !item.releasedToPatient } : item) }));
              notify("Medication visibility updated in the demo.");
            }} />
          ) : null}

          {activeView === "institution" ? (
            <InstitutionView onInvite={() => setModal("staff")} />
          ) : null}

          {activeView === "settings" ? (
            <SettingsView onReset={() => { reset(); notify("Demo data restored to its original state."); }} />
          ) : null}
        </div>
      </main>

      <nav className="workspace-mobile-nav" aria-label="Institution app navigation">
        {[
          { key: "overview" as ViewKey, label: "Home", icon: Activity },
          { key: "patients" as ViewKey, label: "Patients", icon: Users },
          { key: "appointments" as ViewKey, label: "Visits", icon: CalendarDays },
          { key: "records" as ViewKey, label: "Records", icon: FileHeart },
          { key: "inbox" as ViewKey, label: "Inbox", icon: MessageSquareText },
        ].map((item) => {
          const Icon = item.icon;
          const selected = activeView === item.key || (item.key === "patients" && activeView === "patient-detail");
          return <button key={item.key} type="button" className={cx(selected && "workspace-mobile-active")} onClick={() => setView(item.key)} aria-current={selected ? "page" : undefined}>
            <Icon size={20}/><span>{item.label}</span>
            {item.key === "inbox" && unreadMessages > 0 ? <i className="workspace-mobile-dot"/> : null}
          </button>;
        })}
      </nav>

      <footer className="workspace-portal-switch">
        <span>Viewing as institution staff</span>
        <Link href="/patient"><UserRound size={15} /> Switch to patient view <ArrowUpRight size={13} /></Link>
      </footer>

      {toast ? <div className="toast-message"><CheckCircle2 size={17} />{toast}</div> : null}
      {modal === "patient" ? (
        <Modal title="Register a patient" description="Create a fictional patient profile in this local demonstration." onClose={() => setModal(null)} footer={<><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button type="submit" form="patient-form">Create profile</Button></>}>
          <form id="patient-form" className="form-grid" onSubmit={handlePatientSubmit}>
            <Field label="Full name"><TextInput name="name" placeholder="Patient full name" required autoFocus /></Field>
            <Field label="Date of birth"><TextInput name="dob" type="date" required /></Field>
            <Field label="Sex"><select name="sex" className="text-input"><option>Not specified</option><option>Female</option><option>Male</option><option>Other</option></select></Field>
            <Field label="Phone number"><TextInput name="phone" placeholder="+254 7xx xxx xxx" /></Field>
            <Field label="Email address"><TextInput name="email" type="email" placeholder="patient@example.invalid" /></Field>
            <div className="form-note full-span"><ShieldCheck size={16} /> This demo creates browser-local data only. Do not enter real patient information.</div>
          </form>
        </Modal>
      ) : null}
      {modal === "appointment" ? (
        <Modal title="Schedule an appointment" description="Add a booking to the institution calendar." onClose={() => setModal(null)} footer={<><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button type="submit" form="appointment-form">Save appointment</Button></>}>
          <form id="appointment-form" className="form-grid" onSubmit={handleAppointmentSubmit}>
            <Field label="Patient"><select name="patientId" className="text-input" required defaultValue={selectedPatientId}>{state.patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name} · {patient.mrn}</option>)}</select></Field>
            <Field label="Appointment type"><select name="type" className="text-input"><option>Consultation</option><option>Follow-up</option><option>Medication review</option><option>General review</option></select></Field>
            <Field label="Date"><TextInput name="date" type="date" required defaultValue={new Date(Date.now() + 86400000).toISOString().slice(0, 10)} /></Field>
            <Field label="Time"><TextInput name="time" type="time" required defaultValue="09:00" /></Field>
            <Field label="Clinician"><select name="clinician" className="text-input"><option>Dr. Alex Morgan</option><option>Dr. Rina Patel</option><option>Dr. W. Njeri</option></select></Field>
            <Field label="Department"><select name="department" className="text-input"><option>General Practice</option><option>Family Medicine</option><option>Outpatient</option></select></Field>
            <Field label="Duration"><select name="duration" className="text-input"><option value="30">30 minutes</option><option value="45">45 minutes</option><option value="60">60 minutes</option></select></Field>
            <Field label="Location"><TextInput name="location" defaultValue="Consultation room 1" /></Field>
            <Field label="Reason for visit" className="full-span"><TextInput name="reason" placeholder="Brief booking reason" /></Field>
          </form>
        </Modal>
      ) : null}
      {modal === "encounter" ? (
        <Modal title="Open a new encounter" description="Create a separate visit record. Clinical decisions must be documented by authorised professionals." onClose={() => setModal(null)} wide footer={<><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button type="submit" form="encounter-form">Create encounter</Button></>}>
          <form id="encounter-form" className="form-grid" onSubmit={handleEncounterSubmit}>
            <Field label="Patient"><select name="patientId" className="text-input" defaultValue={selectedPatientId}>{state.patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name} · {patient.mrn}</option>)}</select></Field>
            <Field label="Encounter type"><select name="type" className="text-input"><option>Consultation</option><option>Follow-up</option><option>Medication review</option><option>Outpatient</option></select></Field>
            <Field label="Department"><select name="department" className="text-input"><option>General Practice</option><option>Family Medicine</option><option>Outpatient</option></select></Field>
            <Field label="Responsible clinician"><select name="clinician" className="text-input"><option>Dr. Alex Morgan</option><option>Dr. Rina Patel</option><option>Dr. W. Njeri</option></select></Field>
            <Field label="Visit summary" className="full-span"><textarea name="summary" className="text-area" rows={3} required placeholder="Document the reason and context of this visit." /></Field>
            <Field label="Assessment" className="full-span"><textarea name="assessment" className="text-area" rows={2} placeholder="Authorised clinician's assessment." /></Field>
            <Field label="Plan" className="full-span"><textarea name="plan" className="text-area" rows={2} placeholder="Clinician-approved care plan." /></Field>
            <div className="form-note full-span"><ShieldCheck size={16} /> This creates an open demonstration encounter, not a signed clinical record.</div>
          </form>
        </Modal>
      ) : null}
      {modal === "prescription" ? (
        <Modal title="Create prescription record" description="Record the authorised prescriber's instructions against an existing encounter." onClose={() => setModal(null)} wide footer={<><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button type="submit" form="prescription-form">Save prescription</Button></>}>
          <form id="prescription-form" className="form-grid" onSubmit={handlePrescriptionSubmit}>
            <Field label="Patient"><select name="patientId" className="text-input" required defaultValue={selectedPatientId}>{state.patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name} · {patient.mrn}</option>)}</select></Field>
            <Field label="Linked encounter"><select name="encounterId" className="text-input" required defaultValue={state.encounters.find((item) => item.patientId === selectedPatientId)?.id ?? ""}>{state.encounters.filter((item) => item.patientId === selectedPatientId).map((encounter) => <option key={encounter.id} value={encounter.id}>{encounter.type} · {dateLabel(encounter.date)}</option>)}</select></Field>
            <Field label="Medication name"><TextInput name="name" required placeholder="Name as entered by the prescriber" /></Field>
            <Field label="Strength"><TextInput name="strength" placeholder="Prescribed strength" /></Field>
            <Field label="Dosage form"><select name="form" className="text-input"><option>Tablet</option><option>Capsule</option><option>Liquid</option><option>Cream</option><option>Inhaler</option><option>Other</option></select></Field>
            <Field label="Dose"><TextInput name="dose" placeholder="Authorised dose" /></Field>
            <Field label="Route"><select name="route" className="text-input"><option>Oral</option><option>Topical</option><option>Inhaled</option><option>Injection</option><option>Other</option></select></Field>
            <Field label="Frequency"><TextInput name="frequency" placeholder="Prescriber-entered frequency" /></Field>
            <Field label="Duration"><TextInput name="duration" placeholder="Prescriber-entered duration" /></Field>
            <Field label="Quantity"><TextInput name="quantity" placeholder="Quantity as authorised" /></Field>
            <Field label="Patient tracker time labels" className="full-span"><TextInput name="schedule" defaultValue="Morning, Evening" /><span className="field-hint">Comma-separated labels for the demonstration tracker. They do not calculate doses.</span></Field>
            <Field label="Start date"><TextInput name="startDate" type="date" defaultValue={new Date().toISOString().slice(0, 10)} /></Field>
            <Field label="End date"><TextInput name="endDate" type="date" /></Field>
            <Field label="Prescriber"><select name="prescriber" className="text-input"><option>Dr. Alex Morgan</option><option>Dr. Rina Patel</option><option>Dr. W. Njeri</option></select></Field>
            <Field label="Professional directions" className="full-span"><textarea name="directions" className="text-area" rows={3} placeholder="Enter the exact instructions supplied by the prescriber." /></Field>
            <Field label="Warnings and counselling" className="full-span"><textarea name="warnings" className="text-area" rows={2} placeholder="Enter approved counselling information, if applicable." /></Field>
            <div className="form-note full-span"><ShieldCheck size={16} /> Demo only: this form records entered content. It does not verify credentials or authorise a prescription. Use fictional data.</div>
          </form>
        </Modal>
      ) : null}
      {modal === "instruction" ? (
        <Modal title="Add care instruction" description="Create professional-authored guidance. New instructions start as internal drafts." onClose={() => setModal(null)} wide footer={<><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button type="submit" form="instruction-form">Save instruction</Button></>}>
          <form id="instruction-form" className="form-grid" onSubmit={handleInstructionSubmit}>
            <Field label="Patient"><select name="patientId" className="text-input" required defaultValue={selectedPatientId}>{state.patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name} · {patient.mrn}</option>)}</select></Field>
            <Field label="Related encounter"><select name="encounterId" className="text-input" defaultValue={state.encounters.find((item) => item.patientId === selectedPatientId)?.id ?? ""}><option value="">No linked encounter</option>{state.encounters.filter((item) => item.patientId === selectedPatientId).map((encounter) => <option key={encounter.id} value={encounter.id}>{encounter.type} · {dateLabel(encounter.date)}</option>)}</select></Field>
            <Field label="Category"><select name="category" className="text-input"><option>Medication instructions</option><option>Supplement guidance</option><option>Nutrition guidance</option><option>Exercise guidance</option><option>Self-care</option><option>Follow-up</option></select></Field>
            <Field label="Author"><select name="author" className="text-input"><option>Dr. Alex Morgan</option><option>Dr. Rina Patel</option><option>Dr. W. Njeri</option><option>Brian Kibet · Pharmacist</option><option>Meridian Care Team</option></select></Field>
            <Field label="Instruction title" className="full-span"><TextInput name="title" required placeholder="Clear title for the patient instruction" /></Field>
            <Field label="Instruction content" className="full-span"><textarea name="content" className="text-area" rows={5} required placeholder="Enter the exact professional-authored guidance." /></Field>
            <div className="form-note full-span"><ShieldCheck size={16} /> Medication, supplement and nutrition guidance must be reviewed and authorised by the appropriate professional before it is released. This demo does not verify credentials.</div>
          </form>
        </Modal>
      ) : null}
      {modal === "staff" ? (
        <Modal title="Invite a team member" description="Add a staff invitation to the local institution demo." onClose={() => setModal(null)} footer={<><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button type="submit" form="staff-form">Create invitation</Button></>}>
          <form id="staff-form" className="form-grid" onSubmit={handleStaffSubmit}>
            <Field label="Full name"><TextInput name="name" required placeholder="Team member name" /></Field>
            <Field label="Email"><TextInput name="email" type="email" required placeholder="name@example.invalid" /></Field>
            <Field label="Role"><select name="role" className="text-input"><option>Clinician</option><option>Nurse</option><option>Pharmacist</option><option>Receptionist</option><option>Institution administrator</option></select></Field>
            <Field label="Department"><select name="department" className="text-input"><option>General Practice</option><option>Family Medicine</option><option>Outpatient</option><option>Pharmacy</option><option>Front Office</option></select></Field>
            <div className="form-note full-span"><ShieldCheck size={16} /> This is a local demo invitation. It does not create an account or send email.</div>
          </form>
        </Modal>
      ) : null}
      {modal === "task" ? (
        <Modal title="Create a follow-up task" description="Assign a clear next action to a responsible team member." onClose={() => setModal(null)} footer={<><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button type="submit" form="task-form">Assign task</Button></>}>
          <form id="task-form" className="form-grid" onSubmit={handleTaskSubmit}>
            <Field label="Patient"><select name="patientId" className="text-input" defaultValue={selectedPatientId}>{state.patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name}</option>)}</select></Field>
            <Field label="Task title"><TextInput name="title" required placeholder="What needs to happen?" /></Field>
            <Field label="Assigned to"><select name="owner" className="text-input"><option>Dr. Morgan</option><option>Dr. Patel</option><option>Reception</option><option>Care team</option><option>Pharmacy</option></select></Field>
            <Field label="Due date"><TextInput name="dueDate" type="date" required defaultValue={new Date(Date.now() + 86400000).toISOString().slice(0, 10)} /></Field>
            <Field label="Priority"><select name="priority" className="text-input"><option>Routine</option><option>High</option><option>Urgent</option></select></Field>
            <Field label="Description" className="full-span"><textarea name="description" className="text-area" rows={3} placeholder="Add context for the assigned team member." /></Field>
            <label className="form-checkbox-row full-span"><input type="checkbox" name="patientVisible" value="yes" /><span><strong>Share this reminder with the patient</strong><small>Only share appropriate patient-facing reminders. Internal staff tasks remain private.</small></span></label>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}

function OverviewView({
  patients, appointments, threads, followUps, encounters, medications, onNavigate, onNewAppointment, onNewPatient, onOpenPatient, onOpenThread, onOpenFollowUps, onUpdateAppointment,
}: {
  patients: Patient[];
  appointments: Appointment[];
  threads: MessageThread[];
  followUps: FollowUpTask[];
  encounters: Encounter[];
  medications: Medication[];
  onNavigate: (view: ViewKey) => void;
  onNewAppointment: () => void;
  onNewPatient: () => void;
  onOpenPatient: (id: string) => void;
  onOpenThread: (id: string) => void;
  onOpenFollowUps: () => void;
  onUpdateAppointment: (id: string, status: Appointment["status"]) => void;
}) {
  const upcoming = appointments.filter((appointment) => !["Completed", "Cancelled", "No-show"].includes(appointment.status)).sort((a, b) => a.startsAt.localeCompare(b.startsAt)).slice(0, 5);
  const openThreads = threads.filter((thread) => thread.status !== "Resolved").sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3);
  const openTasks = followUps.filter((task) => task.status !== "Completed").sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 4);
  return (
    <>
      <SectionHeading eyebrow="YOUR INSTITUTION AT A GLANCE" title="Care operations overview" description="A clear view of today’s care activity and the work that needs attention." action={<Button onClick={onNewAppointment}><Plus size={16} /> New appointment</Button>} />
      <div className="metric-grid">
        <MetricCard label="Active patients" value={patients.filter((patient) => patient.status !== "Archived").length.toString()} detail="Across this institution" icon={<Users size={18} />} trend="Patient directory" />
        <MetricCard label="Upcoming appointments" value={upcoming.length.toString()} detail="Next scheduled visits" icon={<CalendarCheck size={18} />} trend="View schedule" />
        <MetricCard label="Open follow-ups" value={followUps.filter((task) => task.status !== "Completed").length.toString()} detail="Tasks needing ownership" icon={<ListChecks size={18} />} trend="Review queue" tone="amber" />
        <MetricCard label="Patient conversations" value={threads.filter((thread) => thread.status !== "Resolved").length.toString()} detail="Awaiting care team action" icon={<MessageCircle size={18} />} trend="Open inbox" tone="blue" />
      </div>

      <section className="module-section" aria-label="Care operations modules">
        <div className="module-section-heading">
          <div>
            <span className="eyebrow">WORKSPACE MODULES</span>
            <h3>Everything in one place</h3>
            <p>Choose a workspace to continue managing the patient journey.</p>
          </div>
          <span className="module-section-meta">8 connected work areas</span>
        </div>
        <div className="module-card-grid">
          {[
            { key: "patients" as ViewKey, title: "Patient directory", detail: "Profiles, search and patient history", meta: `${patients.length} patient profiles`, icon: <Users size={19} /> },
            { key: "appointments" as ViewKey, title: "Appointments", detail: "Schedule, requests and visit status", meta: `${upcoming.length} upcoming visits`, icon: <CalendarDays size={19} /> },
            { key: "records" as ViewKey, title: "Medical records", detail: "Encounters and chronological records", meta: `${encounters.length} documented encounters`, icon: <FileHeart size={19} /> },
            { key: "inbox" as ViewKey, title: "Care inbox", detail: "Patient conversations and responses", meta: `${openThreads.length} active conversations`, icon: <MessageSquareText size={19} /> },
            { key: "follow-ups" as ViewKey, title: "Follow-up queue", detail: "Assigned actions and due dates", meta: `${openTasks.length} open follow-up tasks`, icon: <ListChecks size={19} /> },
            { key: "medication-reviews" as ViewKey, title: "Medication reviews", detail: "Patient-reported concerns for review", meta: `${medications.filter((item) => item.reviewStatus === "Review requested").length} review requests`, icon: <Pill size={19} /> },
            { key: "institution" as ViewKey, title: "Institution", detail: "Facility details, departments and staff", meta: "Facility workspace", icon: <Building2 size={19} /> },
            { key: "settings" as ViewKey, title: "Settings", detail: "Workspace preferences and controls", meta: "Personal preferences", icon: <Settings size={19} /> },
          ].map((module) => (
            <button key={module.key} type="button" className="module-card" onClick={() => onNavigate(module.key)}>
              <span className="module-card-icon">{module.icon}</span>
              <span className="module-card-content">
                <strong>{module.title}</strong>
                <small>{module.detail}</small>
                <em>{module.meta}</em>
              </span>
              <span className="module-card-arrow"><ArrowUpRight size={17} /></span>
            </button>
          ))}
        </div>
      </section>

      <div className="dashboard-grid dashboard-grid-main">
        <Panel className="dashboard-panel">
          <div className="panel-heading">
            <div><h3>Upcoming appointments</h3><p>Your next scheduled patient visits</p></div>
            <button className="text-action" onClick={onNewAppointment}>Add appointment <Plus size={14} /></button>
          </div>
          <div className="appointment-list">
            {upcoming.map((appointment) => {
              const patient = patients.find((item) => item.id === appointment.patientId);
              return (
                <div className="appointment-row" key={appointment.id}>
                  <div className="appointment-time"><strong>{timeLabel(appointment.startsAt)}</strong><span>{dateLabel(appointment.startsAt, { weekday: "short", month: "short", day: "numeric" })}</span></div>
                  <div className="appointment-person"><Avatar name={patient?.name ?? "Patient"} size="sm" /><div><strong>{patient?.name}</strong><span>{appointment.type} · {appointment.department}</span></div></div>
                  <div className="appointment-clinician"><strong>{appointment.clinician}</strong><span>{appointment.location}</span></div>
                  <Badge tone={statusTone(appointment.status)}>{appointment.status}</Badge>
                  <button className="row-more" onClick={() => onOpenPatient(appointment.patientId)} aria-label={`Open ${patient?.name} profile`}><ArrowRight size={16} /></button>
                </div>
              );
            })}
            {upcoming.length === 0 ? <EmptyState title="No upcoming appointments" description="Appointments created by your team will appear here." action={<Button size="sm" onClick={onNewAppointment}>Schedule a visit</Button>} /> : null}
          </div>
        </Panel>

        <Panel className="dashboard-panel">
          <div className="panel-heading">
            <div><h3>Care team inbox</h3><p>Recent patient conversations</p></div>
            <button className="text-action" onClick={() => openThreadsFirst(onOpenThread, openThreads)}>View inbox <ArrowRight size={14} /></button>
          </div>
          <div className="inbox-preview-list">
            {openThreads.map((thread) => (
              <button key={thread.id} className="inbox-preview-row" onClick={() => onOpenThread(thread.id)}>
                <Avatar name={patientName(patients, thread.patientId)} size="sm" />
                <span className="inbox-preview-copy"><strong>{patientName(patients, thread.patientId)}</strong><span>{thread.subject}</span><small>{thread.category} · {timeLabel(thread.updatedAt)}</small></span>
                <Badge tone={statusTone(thread.status)}>{thread.status}</Badge>
              </button>
            ))}
            {openThreads.length === 0 ? <EmptyState title="Inbox is clear" description="New patient questions will appear here." /> : null}
          </div>
          <div className="inbox-note"><ShieldCheck size={15} /> Clinical questions should be answered by an appropriately qualified team member.</div>
        </Panel>
      </div>

      <div className="dashboard-grid dashboard-grid-bottom">
        <Panel className="dashboard-panel">
          <div className="panel-heading">
            <div><h3>Follow-up queue</h3><p>Assigned actions that need attention</p></div>
            <button className="text-action" onClick={onOpenFollowUps}>View all <ArrowRight size={14} /></button>
          </div>
          <div className="task-list">
            {openTasks.map((task) => (
              <div className="task-row" key={task.id}>
                <span className={cx("task-priority-dot", task.priority.toLowerCase())} />
                <div className="task-copy"><strong>{task.title}</strong><span>{patientName(patients, task.patientId)} · {task.owner}</span></div>
                <div className="task-due"><strong>{dateLabel(task.dueDate, { month: "short", day: "numeric" })}</strong><small>{task.priority} priority</small></div>
              </div>
            ))}
            {openTasks.length === 0 ? <EmptyState title="No open tasks" description="Follow-up actions will appear here." /> : null}
          </div>
        </Panel>
        <Panel className="dashboard-panel operations-panel">
          <div className="panel-heading"><div><h3>At a glance</h3><p>Current workspace activity</p></div><SlidersHorizontal size={17} /></div>
          <div className="operation-stat"><span className="operation-icon"><FileText size={17} /></span><div><strong>{appointments.filter((item) => item.status === "Completed").length}</strong><span>Appointments completed</span></div><span className="operation-period">Recorded</span></div>
          <div className="operation-stat"><span className="operation-icon teal"><Users size={17} /></span><div><strong>{patients.filter((item) => item.status === "Follow-up").length}</strong><span>Patients marked for follow-up</span></div><span className="operation-period">Current</span></div>
          <div className="operation-stat"><span className="operation-icon violet"><Pill size={17} /></span><div><strong>{threads.filter((thread) => thread.category === "Medication question" && thread.status !== "Resolved").length}</strong><span>Medication questions open</span></div><span className="operation-period">Current</span></div>
          <div className="quick-actions">
            <Button variant="secondary" size="sm" onClick={onNewPatient}><UserRoundPlus size={15} /> Register patient</Button>
            <Button variant="secondary" size="sm" onClick={onNewAppointment}><CalendarClock size={15} /> Book appointment</Button>
          </div>
        </Panel>
      </div>
    </>
  );
}

function openThreadsFirst(onOpen: (id: string) => void, threads: MessageThread[]) {
  if (threads[0]) onOpen(threads[0].id);
}

function MetricCard({ label, value, detail, icon, trend, tone = "default" }: { label: string; value: string; detail: string; icon: ReactNode; trend: string; tone?: "default" | "amber" | "blue" }) {
  return (
    <Panel className={cx("metric-card", `metric-${tone}`)}>
      <div className="metric-card-top"><span>{label}</span><span className="metric-icon">{icon}</span></div>
      <div className="metric-value">{value}</div>
      <div className="metric-card-bottom"><span>{detail}</span><span>{trend}</span></div>
    </Panel>
  );
}

function PatientsView({ patients, search, onOpenPatient, onAdd }: { patients: Patient[]; search: string; onOpenPatient: (id: string) => void; onAdd: () => void }) {
  const [filter, setFilter] = useState("All patients");
  const filtered = patients.filter((patient) => {
    const matchesQuery = `${patient.name} ${patient.mrn} ${patient.phone}`.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "All patients" || patient.status === filter;
    return matchesQuery && matchesFilter;
  });
  return (
    <>
      <SectionHeading eyebrow="PATIENT DIRECTORY" title="Patients" description="Patient profiles registered with Meridian Health Centre." action={<Button onClick={onAdd}><Plus size={16} /> Register patient</Button>} />
      <Panel className="table-panel">
        <div className="table-toolbar">
          <div className="toolbar-tabs">
            {["All patients", "Active", "Follow-up", "Archived"].map((item) => <button key={item} className={cx("toolbar-tab", filter === item && "toolbar-tab-active")} onClick={() => setFilter(item)}>{item}<span>{item === "All patients" ? patients.length : patients.filter((patient) => patient.status === item).length}</span></button>)}
          </div>
          <div className="toolbar-right"><Badge tone="neutral">{filtered.length} records</Badge><Button size="sm" variant="secondary" onClick={() => downloadCsv("medplus-patients-demo.csv", [
            ["Name", "MRN", "Date of birth", "Phone", "Email", "Status"],
            ...filtered.map((patient) => [patient.name, patient.mrn, patient.dateOfBirth, patient.phone, patient.email, patient.status]),
          ])}><Download size={14} /> Export CSV</Button></div>
        </div>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead><tr><th>Patient</th><th>MRN</th><th>Contact</th><th>Last visit</th><th>Next appointment</th><th>Status</th><th /></tr></thead>
            <tbody>
              {filtered.map((patient) => (
                <tr key={patient.id} onClick={() => onOpenPatient(patient.id)} className="clickable-row">
                  <td><div className="table-person"><Avatar name={patient.name} size="sm" /><span><strong>{patient.name}</strong><small>{patient.sex} · {patient.dateOfBirth ? dateLabel(patient.dateOfBirth, { year: "numeric" }) : "DOB not recorded"}</small></span></div></td>
                  <td className="mono-cell">{patient.mrn}</td>
                  <td><span className="table-main">{patient.phone || "—"}</span><small className="table-sub">{patient.email || "No email"}</small></td>
                  <td>{patient.lastVisit === "No visits yet" ? patient.lastVisit : dateLabel(patient.lastVisit, { month: "short", day: "numeric", year: "numeric" })}</td>
                  <td>{patient.status === "Follow-up" ? <span className="table-sub">Follow-up required</span> : "See schedule"}</td>
                  <td><Badge tone={statusTone(patient.status)}>{patient.status}</Badge></td>
                  <td><ChevronRight size={17} className="muted-icon" /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 ? <EmptyState title="No matching patients" description="Try another search or change the patient filter." /> : null}
        </div>
        <div className="table-footer"><span>Showing {filtered.length} of {patients.length} patient profiles</span><span>Patient information is fictional demonstration data.</span></div>
      </Panel>
    </>
  );
}

function PatientDetailView({
  patient, encounters, appointments, medications, careInstructions, threads, onBack, onNewEncounter, onNewPrescription, onNewInstruction, onNewAppointment, onNewTask, onRelease, onToggleMedicationRelease, onToggleInstructionRelease, onCompleteEncounter,
}: {
  patient: Patient;
  encounters: Encounter[];
  appointments: Appointment[];
  medications: DemoStateMedication[];
  careInstructions: CareInstruction[];
  threads: MessageThread[];
  onBack: () => void;
  onNewEncounter: () => void;
  onNewPrescription: () => void;
  onNewInstruction: () => void;
  onNewAppointment: () => void;
  onNewTask: () => void;
  onRelease: (id: string) => void;
  onToggleMedicationRelease: (id: string) => void;
  onToggleInstructionRelease: (id: string) => void;
  onCompleteEncounter: (id: string) => void;
}) {
  type Tab = "overview" | "history" | "medications" | "care" | "appointments" | "communication";
  const [tab, setTab] = useState<Tab>("overview");
  const nextAppointment = appointments.filter((item) => !["Completed", "Cancelled"].includes(item.status)).sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  return (
    <>
      <div className="back-link-row"><button onClick={onBack} className="back-link"><ChevronLeft size={16} /> Back to patients</button><span className="profile-context">Patient profile · {patient.mrn}</span></div>
      <Panel className="patient-profile-hero">
        <div className="profile-hero-main"><Avatar name={patient.name} size="lg" /><div><div className="profile-name-row"><h1>{patient.name}</h1><Badge tone={statusTone(patient.status)}>{patient.status}</Badge></div><div className="profile-subline"><span>{patient.mrn}</span><span>·</span><span>{patient.sex}</span><span>·</span><span>{patient.dateOfBirth ? dateLabel(patient.dateOfBirth) : "DOB not recorded"}</span></div><div className="profile-contactline"><span><MessageCircle size={14} /> {patient.phone || "No phone"}</span><span><MapPin size={14} /> Meridian Health Centre</span></div></div></div>
        <div className="profile-hero-actions"><Button variant="secondary" size="sm" onClick={onNewTask}><ListChecks size={15} /> Add follow-up</Button><Button size="sm" onClick={onNewEncounter}><Plus size={15} /> New encounter</Button></div>
      </Panel>
      <div className="profile-tabs">{([{ key: "overview", label: "Overview" }, { key: "history", label: "Health timeline" }, { key: "medications", label: "Medications" }, { key: "care", label: "Care instructions" }, { key: "appointments", label: "Appointments" }, { key: "communication", label: "Communication" }] as Array<{ key: Tab; label: string }>).map((item) => <button key={item.key} className={cx("profile-tab", tab === item.key && "profile-tab-active")} onClick={() => setTab(item.key)}>{item.label}</button>)}</div>

      {tab === "overview" ? (
        <div className="profile-overview-grid">
          <Panel className="detail-panel">
            <div className="panel-heading"><div><h3>Patient information</h3><p>Identity and contact information</p></div><UserRound size={18} /></div>
            <div className="detail-fields">
              <DetailField label="Full name" value={patient.name} /><DetailField label="Date of birth" value={patient.dateOfBirth ? dateLabel(patient.dateOfBirth) : "Not recorded"} /><DetailField label="Phone number" value={patient.phone || "Not recorded"} /><DetailField label="Email" value={patient.email || "Not recorded"} /><DetailField label="Blood group" value={patient.bloodGroup} /><DetailField label="Registered" value={dateLabel(patient.registeredAt)} /><DetailField label="Next of kin" value={patient.nextOfKin || "Not recorded"} /><DetailField label="Emergency contact" value={patient.emergencyPhone || "Not recorded"} />
            </div>
            <div className="allergy-banner"><AlertCircle size={17} /><div><strong>Allergy information</strong><span>{patient.allergies.length ? patient.allergies.join(", ") : "No allergies recorded in this demo profile."}</span></div></div>
          </Panel>
          <div className="profile-side-stack">
            <Panel className="detail-panel">
              <div className="panel-heading"><div><h3>Next appointment</h3><p>Upcoming booking</p></div><CalendarDays size={18} /></div>
              {nextAppointment ? <div className="next-appointment-card"><span className="appointment-date-block"><strong>{new Date(nextAppointment.startsAt).toLocaleDateString("en-KE", { day: "2-digit" })}</strong><small>{new Date(nextAppointment.startsAt).toLocaleDateString("en-KE", { month: "short" })}</small></span><div><strong>{nextAppointment.type}</strong><span>{dateLabel(nextAppointment.startsAt, { weekday: "long", month: "long", day: "numeric" })} · {timeLabel(nextAppointment.startsAt)}</span><small>{nextAppointment.clinician} · {nextAppointment.department}</small></div></div> : <EmptyState title="No upcoming visit" description="Schedule an appointment for this patient." action={<Button size="sm" onClick={onNewAppointment}>Book appointment</Button>} />}
              <Button size="sm" variant="secondary" className="button-full" onClick={onNewAppointment}><CalendarClock size={15} /> Schedule appointment</Button>
            </Panel>
            <Panel className="detail-panel">
              <div className="panel-heading"><div><h3>Current care</h3><p>Active medication records</p></div><Pill size={18} /></div>
              {medications.length ? medications.map((medication) => <div className="medication-mini" key={medication.id}><div className="medication-mini-icon"><Pill size={16} /></div><div><strong>{medication.name}</strong><span>{medication.displayStrength}</span></div><Badge tone={statusTone(medication.status)}>{medication.status}</Badge></div>) : <p className="muted-paragraph">No medication records in this profile.</p>}
            </Panel>
          </div>
          <Panel className="detail-panel profile-recent">
            <div className="panel-heading"><div><h3>Recent encounters</h3><p>Latest documented visits</p></div><button className="text-action" onClick={() => setTab("history")}>View timeline <ArrowRight size={14} /></button></div>
            {encounters.slice(0, 3).map((encounter) => <EncounterRow encounter={encounter} key={encounter.id} onComplete={onCompleteEncounter} />)}
            {encounters.length === 0 ? <EmptyState title="No encounters yet" description="Start a new encounter to build the patient's health timeline." action={<Button size="sm" onClick={onNewEncounter}>Create encounter</Button>} /> : null}
          </Panel>
        </div>
      ) : null}

      {tab === "history" ? <Panel className="detail-panel"><div className="panel-heading"><div><h3>Health timeline</h3><p>Each encounter remains a separate record.</p></div><Button size="sm" onClick={onNewEncounter}><Plus size={15} /> New encounter</Button></div><div className="timeline-list">{encounters.sort((a, b) => b.date.localeCompare(a.date)).map((encounter) => <EncounterRow encounter={encounter} key={encounter.id} showRelease onRelease={onRelease} onComplete={onCompleteEncounter} />)}</div>{encounters.length === 0 ? <EmptyState title="No history available" description="Encounters will appear here when created." /> : null}</Panel> : null}

      {tab === "medications" ? <Panel className="detail-panel"><div className="panel-heading"><div><h3>Medication records</h3><p>Prescriptions and dispensing information for this patient.</p></div><div className="profile-hero-actions"><Badge tone="neutral">{medications.length} records</Badge><Button size="sm" onClick={onNewPrescription}><Plus size={14} /> New prescription</Button></div></div>{medications.map((medication) => <div className="medication-record-row" key={medication.id}><div className="medication-mini-icon"><Pill size={17} /></div><div className="medication-record-main"><strong>{medication.name}</strong><span>{medication.displayStrength}</span><small>{medication.directions}</small><small>{[medication.dose && `Dose: ${medication.dose}`, medication.route && `Route: ${medication.route}`, medication.frequency && `Frequency: ${medication.frequency}`, medication.duration && `Duration: ${medication.duration}`].filter(Boolean).join(" · ")}</small></div><div className="medication-record-meta"><Badge tone={statusTone(medication.status)}>{medication.status}</Badge><span>{medication.pharmacyStatus}</span><small>Prescriber: {medication.prescriber}</small><button className="text-action" onClick={() => onToggleMedicationRelease(medication.id)}>{medication.releasedToPatient ? "Hide from patient" : "Release to patient"}</button></div></div>)}{medications.length === 0 ? <EmptyState title="No medication records" description="Authorised medication records will appear here." /> : null}</Panel> : null}

      {tab === "care" ? <Panel className="detail-panel"><div className="panel-heading"><div><h3>Care instructions</h3><p>Professional-authored instructions. Patient visibility is controlled separately.</p></div><Button size="sm" onClick={onNewInstruction}><Plus size={14} /> Add instruction</Button></div>{careInstructions.map((instruction) => <div className="care-instruction-row" key={instruction.id}><div className="communication-icon"><FileHeart size={17} /></div><div className="care-instruction-copy"><strong>{instruction.title}</strong><span>{instruction.category} · {instruction.author} · {dateLabel(instruction.createdAt)}</span><p>{instruction.content}</p></div><div className="care-instruction-actions"><Badge tone={instruction.releasedToPatient ? "green" : "neutral"}>{instruction.releasedToPatient ? "Released" : "Internal draft"}</Badge><button className="text-action" onClick={() => onToggleInstructionRelease(instruction.id)}>{instruction.releasedToPatient ? "Hide" : "Release"}</button></div></div>)}{careInstructions.length === 0 ? <EmptyState title="No care instructions yet" description="Add a professional-authored instruction or guidance record for this patient." action={<Button size="sm" onClick={onNewInstruction}>Add instruction</Button>} /> : null}</Panel> : null}

      {tab === "appointments" ? <Panel className="detail-panel"><div className="panel-heading"><div><h3>Appointments</h3><p>Scheduled and previous visits.</p></div><Button size="sm" onClick={onNewAppointment}><Plus size={15} /> Add appointment</Button></div>{appointments.sort((a, b) => b.startsAt.localeCompare(a.startsAt)).map((appointment) => <div className="calendar-item" key={appointment.id}><span className="calendar-item-date">{dateLabel(appointment.startsAt, { month: "short", day: "numeric" })}</span><span className="calendar-item-time">{timeLabel(appointment.startsAt)}</span><div><strong>{appointment.type}</strong><small>{appointment.clinician} · {appointment.location}</small></div><Badge tone={statusTone(appointment.status)}>{appointment.status}</Badge></div>)}{appointments.length === 0 ? <EmptyState title="No appointments" description="There are no bookings for this patient yet." /> : null}</Panel> : null}

      {tab === "communication" ? <Panel className="detail-panel"><div className="panel-heading"><div><h3>Patient communication</h3><p>Conversation history and requests.</p></div><MessageSquareText size={18} /></div>{threads.map((thread) => <div className="communication-row" key={thread.id}><div className="communication-icon"><MessageCircle size={17} /></div><div><strong>{thread.subject}</strong><span>{thread.category} · {dateLabel(thread.updatedAt)}</span><small>{thread.messages.at(-1)?.body}</small></div><Badge tone={statusTone(thread.status)}>{thread.status}</Badge></div>)}{threads.length === 0 ? <EmptyState title="No conversations" description="Patient messages will appear here." /> : null}</Panel> : null}
    </>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return <div className="detail-field"><span>{label}</span><strong>{value}</strong></div>;
}

type DemoStateMedication = import("@/lib/demo-data").Medication;

function EncounterRow({ encounter, showRelease = false, onRelease, onComplete }: { encounter: Encounter; showRelease?: boolean; onRelease?: (id: string) => void; onComplete?: (id: string) => void }) {
  return (
    <div className="encounter-row">
      <div className="encounter-date"><strong>{new Date(encounter.date).toLocaleDateString("en-KE", { day: "2-digit" })}</strong><span>{new Date(encounter.date).toLocaleDateString("en-KE", { month: "short" })}</span></div>
      <div className="encounter-copy"><strong>{encounter.type} <span>· {encounter.department}</span></strong><p>{encounter.summary}</p><small>{encounter.institution} · {encounter.clinician} · {timeLabel(encounter.date)}</small></div>
      <Badge tone={statusTone(encounter.status)}>{encounter.status}</Badge>
      {showRelease && onRelease ? <button className="text-action release-action" onClick={() => onRelease(encounter.id)}>{encounter.releasedToPatient ? "Hide from patient" : "Release to patient"}</button> : null}
      {onComplete && encounter.status !== "Completed" ? <button className="text-action release-action" onClick={() => onComplete(encounter.id)}>Mark complete</button> : null}
    </div>
  );
}

function AppointmentsView({ appointments, patients, onCreate, onOpenPatient, onUpdateStatus }: { appointments: Appointment[]; patients: Patient[]; onCreate: () => void; onOpenPatient: (id: string) => void; onUpdateStatus: (id: string, status: Appointment["status"]) => void }) {
  const [statusFilter, setStatusFilter] = useState("All");
  const [layout, setLayout] = useState<"list" | "calendar">("list");
  const sorted = [...appointments].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const filtered = sorted.filter((appointment) => statusFilter === "All" || appointment.status === statusFilter);
  return (
    <>
      <SectionHeading eyebrow="SCHEDULE MANAGEMENT" title="Appointments" description="Manage patient bookings, attendance and follow-up visits." action={<Button onClick={onCreate}><Plus size={16} /> New appointment</Button>} />
      <div className="appointment-summary-row"><Panel className="appointment-summary"><CalendarDays size={19} /><div><strong>{appointments.filter((item) => item.status !== "Cancelled").length}</strong><span>Total bookings</span></div></Panel><Panel className="appointment-summary"><CheckCircle2 size={19} /><div><strong>{appointments.filter((item) => item.status === "Completed").length}</strong><span>Completed</span></div></Panel><Panel className="appointment-summary"><Clock3 size={19} /><div><strong>{appointments.filter((item) => item.status === "Requested").length}</strong><span>Awaiting confirmation</span></div></Panel><Panel className="appointment-summary"><Users size={19} /><div><strong>{new Set(appointments.map((item) => item.patientId)).size}</strong><span>Patients booked</span></div></Panel></div>
      <Panel className="table-panel">
        <div className="table-toolbar"><div className="toolbar-tabs">{["All", "Confirmed", "Requested", "Checked in", "Completed"].map((item) => <button key={item} className={cx("toolbar-tab", statusFilter === item && "toolbar-tab-active")} onClick={() => setStatusFilter(item)}>{item}</button>)}</div><div className="toolbar-right"><div className="view-switch"><button className={layout === "list" ? "view-switch-active" : ""} onClick={() => setLayout("list")}>List</button><button className={layout === "calendar" ? "view-switch-active" : ""} onClick={() => setLayout("calendar")}>Calendar</button></div><Badge tone="neutral">{filtered.length} shown</Badge></div></div>
        {layout === "list" ? <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Date & time</th><th>Patient</th><th>Appointment</th><th>Clinician</th><th>Location</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map((appointment) => { const patient = patients.find((item) => item.id === appointment.patientId); return <tr key={appointment.id}><td><strong className="table-main">{dateLabel(appointment.startsAt, { month: "short", day: "numeric" })}</strong><small className="table-sub">{timeLabel(appointment.startsAt)}</small></td><td><button className="table-link" onClick={() => onOpenPatient(appointment.patientId)}>{patient?.name ?? "Unknown"}</button><small className="table-sub">{patient?.mrn}</small></td><td><span className="table-main">{appointment.type}</span><small className="table-sub">{appointment.reason}</small></td><td>{appointment.clinician}</td><td>{appointment.location}</td><td><Badge tone={statusTone(appointment.status)}>{appointment.status}</Badge></td><td><select className="table-select" aria-label="Update appointment status" value={appointment.status} onChange={(event) => onUpdateStatus(appointment.id, event.target.value as Appointment["status"])}><option>Confirmed</option><option>Checked in</option><option>Completed</option><option>Cancelled</option><option>No-show</option></select></td></tr>; })}</tbody></table>{filtered.length === 0 ? <EmptyState title="No appointments found" description="Change the selected status filter or create a booking." /> : null}</div> : <div className="calendar-preview"><div className="calendar-preview-header"><div><span className="eyebrow">SCHEDULE PREVIEW</span><h3>Upcoming visits</h3></div><Badge tone="neutral">Chronological view</Badge></div>{filtered.map((appointment) => <div className="calendar-item" key={appointment.id}><span className="calendar-item-date">{dateLabel(appointment.startsAt, { weekday: "short", day: "numeric", month: "short" })}</span><span className="calendar-item-time">{timeLabel(appointment.startsAt)}</span><div><strong>{patientName(patients, appointment.patientId)}</strong><small>{appointment.type} · {appointment.clinician}</small></div><Badge tone={statusTone(appointment.status)}>{appointment.status}</Badge></div>)}</div>}
        <div className="table-footer"><span>{filtered.length} appointments</span><span>Local demonstration data · No external calendar integration</span></div>
      </Panel>
    </>
  );
}

function RecordsView({ encounters, patients, onNew, onOpenPatient, onRelease, onCompleteEncounter }: { encounters: Encounter[]; patients: Patient[]; onNew: () => void; onOpenPatient: (id: string) => void; onRelease: (id: string) => void; onCompleteEncounter: (id: string) => void }) {
  const [filter, setFilter] = useState("All records");
  const [query, setQuery] = useState("");
  const filtered = [...encounters].sort((a, b) => b.date.localeCompare(a.date)).filter((encounter) => {
    const matchesStatus = filter === "All records" || (filter === "Released to patient" ? encounter.releasedToPatient : !encounter.releasedToPatient);
    const matchesQuery = `${patientName(patients, encounter.patientId)} ${encounter.summary} ${encounter.clinician}`.toLowerCase().includes(query.toLowerCase());
    return matchesStatus && matchesQuery;
  });
  return (
    <>
      <SectionHeading eyebrow="CLINICAL DOCUMENTATION" title="Medical records" description="Review encounter records while preserving their source, author and history." action={<Button onClick={onNew}><Plus size={16} /> New encounter</Button>} />
      <Panel className="table-panel">
        <div className="table-toolbar"><div className="toolbar-tabs">{["All records", "Released to patient", "Internal only"].map((item) => <button className={cx("toolbar-tab", filter === item && "toolbar-tab-active")} key={item} onClick={() => setFilter(item)}>{item}</button>)}</div><label className="table-search"><Search size={15} /><input placeholder="Search records…" value={query} onChange={(event) => setQuery(event.target.value)} /></label></div>
        <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Encounter</th><th>Patient</th><th>Date</th><th>Institution / department</th><th>Clinician</th><th>Status</th><th>Patient access</th><th>Workflow</th></tr></thead><tbody>{filtered.map((encounter) => <tr key={encounter.id}><td><span className="table-main">{encounter.type}</span><small className="table-sub">{encounter.id.toUpperCase()}</small></td><td><button className="table-link" onClick={() => onOpenPatient(encounter.patientId)}>{patientName(patients, encounter.patientId)}</button><small className="table-sub">{patientMrn(patients, encounter.patientId)}</small></td><td>{dateLabel(encounter.date)}</td><td><span className="table-main">{encounter.institution}</span><small className="table-sub">{encounter.department}</small></td><td>{encounter.clinician}</td><td><Badge tone={statusTone(encounter.status)}>{encounter.status}</Badge></td><td><Badge tone={encounter.releasedToPatient ? "green" : "neutral"}>{encounter.releasedToPatient ? "Released" : "Internal"}</Badge></td><td><button className="text-action" onClick={() => onRelease(encounter.id)}>{encounter.releasedToPatient ? "Revoke" : "Release"}</button></td><td>{encounter.status === "Completed" ? <Badge tone="green">Complete</Badge> : <button className="text-action" onClick={() => onCompleteEncounter(encounter.id)}>Mark complete</button>}</td></tr>)}</tbody></table>{filtered.length === 0 ? <EmptyState title="No records match" description="Try another search term or adjust the access filter." /> : null}</div>
        <div className="table-footer"><span>{filtered.length} encounter records</span><span>Signed clinical records are not silently overwritten in this prototype.</span></div>
      </Panel>
    </>
  );
}

function InboxView({ threads, patients, selectedThread, onSelect, onReply, onOpenPatient, onResolve, onAssign }: {
  threads: MessageThread[]; patients: Patient[]; selectedThread?: MessageThread;
  onSelect: (id: string) => void; onReply: (event: FormEvent<HTMLFormElement>) => void;
  onOpenPatient: (id: string) => void; onResolve: (id: string) => void; onAssign: (id: string) => void;
}) {
  const [filter, setFilter] = useState("All");
  const filtered = threads.filter((thread) => filter === "All" || thread.category === filter);
  const current = selectedThread && filtered.some((thread) => thread.id === selectedThread.id) ? selectedThread : filtered[0];
  return (
    <>
      <SectionHeading eyebrow="PATIENT COMMUNICATION" title="Care inbox" description="Manage conversations and route questions to the right team." />
      <Panel className="inbox-workspace">
        <aside className="inbox-list">
          <div className="inbox-list-header"><h3>Conversations</h3><Badge tone="neutral">{threads.length}</Badge></div>
          <div className="inbox-filter-list">{["All", "Medication question", "Appointment", "Follow-up", "Feedback"].map((item) => <button key={item} className={cx(filter === item && "inbox-filter-active")} onClick={() => setFilter(item)}>{item}</button>)}</div>
          <div className="thread-list">{filtered.map((thread) => <button key={thread.id} className={cx("thread-list-item", current?.id === thread.id && "thread-list-item-active")} onClick={() => onSelect(thread.id)}><div className="thread-list-top"><Avatar name={patientName(patients, thread.patientId)} size="sm" /><span className="thread-list-person"><strong>{patientName(patients, thread.patientId)}</strong><small>{timeLabel(thread.updatedAt)}</small></span></div><strong className="thread-list-subject">{thread.subject}</strong><span className="thread-list-preview">{thread.messages.at(-1)?.body}</span><div className="thread-list-bottom"><Badge tone={statusTone(thread.status)}>{thread.status}</Badge><small>{thread.category}</small></div></button>)}</div>
          {filtered.length === 0 ? <EmptyState title="No conversations" description="No messages in this category." /> : null}
        </aside>
        <section className="conversation-panel">
          {current ? <>
            <header className="conversation-header"><div className="conversation-heading-person"><Avatar name={patientName(patients, current.patientId)} /><div><strong>{patientName(patients, current.patientId)}</strong><span>{patientMrn(patients, current.patientId)} · {current.category}</span></div></div><div className="conversation-actions"><Button size="sm" variant="secondary" onClick={() => onAssign(current.id)}>Assign to me</Button><Button size="sm" variant="secondary" onClick={() => onResolve(current.id)}><Check size={15} /> Resolve</Button><IconButton label="Open patient profile" onClick={() => onOpenPatient(current.patientId)}><ArrowUpRight size={17} /></IconButton></div></header>
            <div className="conversation-context"><span><strong>Subject</strong> {current.subject}</span><span><strong>Assigned to</strong> {current.assignedTo}</span><span><strong>Status</strong> <Badge tone={statusTone(current.status)}>{current.status}</Badge></span></div>
            <div className="message-history">{current.messages.map((message) => <div className={cx("chat-message", message.sender === "Care team" && "chat-message-outgoing")} key={message.id}><span className="chat-message-author">{message.senderName}</span><div className="chat-message-bubble">{message.body}</div><small>{dateLabel(message.sentAt, { month: "short", day: "numeric" })} · {timeLabel(message.sentAt)}</small></div>)}</div>
            <form className="reply-composer" onSubmit={onReply}><label className="reply-input-wrap"><textarea name="reply" rows={2} placeholder="Write a response…" required aria-label="Write a response" /><span>Messages are part of the patient communication history.</span></label><Button type="submit"><Send size={15} /> Send reply</Button></form>
            <div className="clinical-message-warning"><ShieldCheck size={15} /> Clinical questions must be answered by an appropriately qualified professional. This demo does not deliver emergency care.</div>
          </> : <EmptyState title="Select a conversation" description="Choose a patient message from the list to view the conversation." />}
        </section>
      </Panel>
    </>
  );
}

function FollowUpsView({ tasks, patients, onNew, onOpenPatient, onUpdateStatus }: { tasks: FollowUpTask[]; patients: Patient[]; onNew: () => void; onOpenPatient: (id: string) => void; onUpdateStatus: (id: string, status: FollowUpTask["status"]) => void }) {
  const [filter, setFilter] = useState("Open");
  const filtered = [...tasks].sort((a, b) => a.dueDate.localeCompare(b.dueDate)).filter((task) => filter === "All" || task.status === filter);
  return (
    <>
      <SectionHeading eyebrow="CARE COORDINATION" title="Follow-ups" description="Every pending action has an owner, due date and status." action={<Button onClick={onNew}><Plus size={16} /> Create task</Button>} />
      <div className="task-summary-grid"><MetricCard label="Open" value={tasks.filter((task) => task.status === "Open").length.toString()} detail="Not yet started" icon={<Clock3 size={18} />} trend="Needs ownership" tone="amber" /><MetricCard label="In progress" value={tasks.filter((task) => task.status === "In progress").length.toString()} detail="Being actioned" icon={<Activity size={18} />} trend="Assigned work" tone="blue" /><MetricCard label="Completed" value={tasks.filter((task) => task.status === "Completed").length.toString()} detail="Outcome recorded" icon={<CheckCircle2 size={18} />} trend="Closed tasks" /></div>
      <Panel className="table-panel"><div className="table-toolbar"><div className="toolbar-tabs">{["Open", "In progress", "Completed", "All"].map((item) => <button key={item} className={cx("toolbar-tab", filter === item && "toolbar-tab-active")} onClick={() => setFilter(item)}>{item}</button>)}</div><Badge tone="neutral">{filtered.length} tasks</Badge></div><div className="followup-list">{filtered.map((task) => <div className="followup-row" key={task.id}><div className={cx("task-priority-marker", task.priority.toLowerCase())} /><div className="followup-main"><strong>{task.title}</strong><span>{patientName(patients, task.patientId)} · {patientMrn(patients, task.patientId)}</span><small>{task.description}</small></div><div className="followup-owner"><span>Assigned to</span><strong>{task.owner}</strong></div><div className="followup-due"><span>Due date</span><strong>{dateLabel(task.dueDate, { month: "short", day: "numeric", year: "numeric" })}</strong><Badge tone={task.priority === "Urgent" ? "red" : task.priority === "High" ? "amber" : "neutral"}>{task.priority}</Badge></div><div className="followup-actions"><button className="text-action" onClick={() => onOpenPatient(task.patientId)}>Patient <ArrowUpRight size={13} /></button><select className="table-select" aria-label="Update task status" value={task.status} onChange={(event) => onUpdateStatus(task.id, event.target.value as FollowUpTask["status"])}><option>Open</option><option>In progress</option><option>Completed</option></select></div></div>)}{filtered.length === 0 ? <EmptyState title="Nothing in this queue" description="Tasks in this status will appear here." action={<Button size="sm" onClick={onNew}>Create task</Button>} /> : null}</div></Panel>
    </>
  );
}

function MedicationReviewsView({ medications, patients, threads, onOpenPatient, onMarkReviewed, onCreateTask, onDispense, onToggleRelease }: { medications: DemoStateMedication[]; patients: Patient[]; threads: MessageThread[]; onOpenPatient: (id: string) => void; onMarkReviewed: (id: string) => void; onCreateTask: () => void; onDispense: (id: string) => void; onToggleRelease: (id: string) => void }) {
  const needsReview = medications.filter((medication) => medication.reviewStatus === "Review requested");
  const questions = threads.filter((thread) => thread.category === "Medication question" && thread.status !== "Resolved");
  return (
    <>
      <SectionHeading eyebrow="MEDICATION OVERSIGHT" title="Medication reviews" description="Coordinate patient-reported concerns with the appropriate clinical team." action={<Button variant="secondary" onClick={onCreateTask}><Plus size={15} /> Create review task</Button>} />
      <div className="notice-card"><ShieldCheck size={18} /><div><strong>Clinical safety boundary</strong><span>Med+ organises prescription records and patient questions. It does not recommend medicines, supplements, dosage changes or treatment decisions.</span></div></div>
      <div className="medication-review-grid">
        <Panel className="review-queue-panel"><div className="panel-heading"><div><h3>Medication register</h3><p>Prescription records, pharmacy hand-off and professional review.</p></div><Badge tone="amber">{needsReview.length} flagged</Badge></div>{medications.map((medication) => <div className="review-item" key={medication.id}><div className="medication-mini-icon"><Pill size={17} /></div><div className="review-item-copy"><strong>{medication.name}</strong><span>{patientName(patients, medication.patientId)}</span><small>{medication.displayStrength}</small><small>Pharmacy: {medication.pharmacyStatus}</small></div><div className="review-item-actions"><Button size="sm" variant="secondary" onClick={() => onOpenPatient(medication.patientId)}>Open patient</Button>{medication.pharmacyStatus === "Pending" ? <Button size="sm" variant="secondary" onClick={() => onDispense(medication.id)}>Record dispensed</Button> : <Badge tone="green">{medication.pharmacyStatus}</Badge>}<Button size="sm" variant="ghost" onClick={() => onToggleRelease(medication.id)}>{medication.releasedToPatient ? "Hide from patient" : "Release to patient"}</Button>{medication.reviewStatus === "Review requested" ? <Button size="sm" onClick={() => onMarkReviewed(medication.id)}>Mark reviewed</Button> : <Badge tone="neutral">{medication.reviewStatus}</Badge>}</div></div>)}{medications.length === 0 ? <EmptyState title="No medication records" description="Medication records linked to encounters will appear here." /> : null}</Panel>
        <Panel className="review-queue-panel"><div className="panel-heading"><div><h3>Medication questions</h3><p>Open conversations that may need clinical attention</p></div><Badge tone="blue">{questions.length}</Badge></div>{questions.map((thread) => <div className="review-question" key={thread.id}><Avatar name={patientName(patients, thread.patientId)} size="sm" /><div><strong>{patientName(patients, thread.patientId)}</strong><span>{thread.subject}</span><small>{thread.messages.at(-1)?.body}</small></div><Badge tone={statusTone(thread.status)}>{thread.status}</Badge></div>)}{questions.length === 0 ? <EmptyState title="No open questions" description="Medication questions from patients appear here." /> : null}</Panel>
      </div>
      <Panel className="detail-panel review-guidance"><h3>Professional guidance records</h3><p>Where a clinician or pharmacist adds medication, supplement or nutrition guidance, it should be stored as a dated, attributable instruction and shown to the patient only when released. A patient question does not authorise Med+ to generate a recommendation.</p><div className="guidance-points"><span><CheckCircle2 size={15} /> Professional author and role</span><span><CheckCircle2 size={15} /> Date and encounter reference</span><span><CheckCircle2 size={15} /> Patient release status</span></div></Panel>
    </>
  );
}

function InstitutionView({ onInvite }: { onInvite: () => void }) {
  const { state, update } = useDemoStore();
  const [tab, setTab] = useState("Staff");
  return (
    <>
      <SectionHeading eyebrow="FACILITY ADMINISTRATION" title="Institution" description="Manage the facility profile, departments and authorised team members." action={<Button onClick={onInvite}><UserRoundPlus size={16} /> Invite staff</Button>} />
      <Panel className="institution-profile-panel"><div className="institution-profile-mark"><Building2 size={28} /></div><div className="institution-profile-copy"><span className="eyebrow">REGISTERED DEMONSTRATION FACILITY</span><h2>{DEMO_INSTITUTION.name}</h2><p>{DEMO_INSTITUTION.address} · {DEMO_INSTITUTION.registration}</p><div className="institution-contact"><span>{DEMO_INSTITUTION.phone}</span><span>{DEMO_INSTITUTION.email}</span></div></div><Badge tone="green">Active demo</Badge></Panel>
      <div className="institution-stat-grid"><MetricCard label="Team members" value={state.staff.length.toString()} detail="Across all departments" icon={<Users size={18} />} trend="Current roster" /><MetricCard label="Departments" value={state.departments.length.toString()} detail="Configured services" icon={<Building2 size={18} />} trend="Current setup" /><MetricCard label="Active patients" value={state.patients.length.toString()} detail="Registered at facility" icon={<HeartPulse size={18} />} trend="Demo directory" /></div>
      <Panel className="table-panel"><div className="table-toolbar"><div className="toolbar-tabs">{["Staff", "Departments"].map((item) => <button key={item} className={cx("toolbar-tab", tab === item && "toolbar-tab-active")} onClick={() => setTab(item)}>{item}</button>)}</div>{tab === "Staff" ? <Button size="sm" variant="secondary" onClick={onInvite}><Plus size={14} /> Invite member</Button> : null}</div>
        {tab === "Staff" ? <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Team member</th><th>Role</th><th>Department</th><th>Work email</th><th>Status</th><th /></tr></thead><tbody>{state.staff.map((member) => <tr key={member.id}><td><div className="table-person"><Avatar name={member.name} size="sm" /><span><strong>{member.name}</strong><small>Institution team</small></span></div></td><td>{member.role}</td><td>{member.department}</td><td>{member.email}</td><td><Badge tone={statusTone(member.status)}>{member.status}</Badge></td><td><IconButton label="Change staff status" onClick={() => update((current) => ({ ...current, staff: current.staff.map((staff) => staff.id === member.id ? { ...staff, status: staff.status === "Active" ? "Inactive" : "Active" } : staff) }))}><MoreHorizontal size={17} /></IconButton></td></tr>)}</tbody></table></div> : <div className="department-grid">{state.departments.map((department) => <div className="department-card" key={department.id}><div className="department-card-icon"><Building2 size={18} /></div><div><strong>{department.name}</strong><span>Department lead · {department.lead}</span><small>{department.staffCount} assigned team members</small></div><Badge tone={statusTone(department.status)}>{department.status}</Badge></div>)}</div>}
        <div className="table-footer"><span>Institution workspace configuration</span><span>Changes here are stored in this browser only.</span></div>
      </Panel>
      <Panel className="role-reminder"><ShieldCheck size={18} /><div><strong>Role-based responsibility</strong><p>Clinicians document clinical decisions, pharmacists record dispensing and counselling, nurses record nursing observations, and reception staff manage registration and appointments. The demonstration does not enforce production-grade identity or access control.</p></div></Panel>
    </>
  );
}

function SettingsView({ onReset }: { onReset: () => void }) {
  const [toggles, setToggles] = useState({ reminders: true, inbox: true, compact: false, highContrast: false });
  const toggle = (key: keyof typeof toggles) => setToggles((current) => ({ ...current, [key]: !current[key] }));
  return (
    <>
      <SectionHeading eyebrow="WORKSPACE PREFERENCES" title="Settings" description="Personal preferences for the current demonstration workspace." />
      <div className={cx("settings-layout", toggles.compact && "settings-compact", toggles.highContrast && "settings-high-contrast")}>
        <Panel className="settings-panel"><div className="settings-panel-heading"><div className="settings-icon"><UserRound size={18} /></div><div><h3>Personal profile</h3><p>Signed-in demonstration user</p></div></div><div className="settings-profile-row"><Avatar name="Alex Morgan" size="lg" /><div><strong>Alex Morgan</strong><span>Clinician · General Practice</span><small>alex.morgan@meridian.example</small></div><Badge tone="blue">Demo user</Badge></div><div className="settings-form-grid"><DetailField label="Institution" value={DEMO_INSTITUTION.name} /><DetailField label="Workspace role" value="Clinician" /><DetailField label="Department" value="General Practice" /><DetailField label="Environment" value="Local demo" /></div></Panel>
        <Panel className="settings-panel"><div className="settings-panel-heading"><div className="settings-icon"><Bell size={18} /></div><div><h3>Notifications</h3><p>Choose which workspace updates are visible.</p></div></div><SettingToggle label="Appointment updates" description="Show appointment status and schedule updates." checked={toggles.reminders} onClick={() => toggle("reminders")} /><SettingToggle label="Inbox notifications" description="Show new patient conversation indicators." checked={toggles.inbox} onClick={() => toggle("inbox")} /></Panel>
        <Panel className="settings-panel"><div className="settings-panel-heading"><div className="settings-icon"><SlidersHorizontal size={18} /></div><div><h3>Display preferences</h3><p>Adjust the demonstration interface.</p></div></div><SettingToggle label="Compact tables" description="Use a denser row spacing in data tables." checked={toggles.compact} onClick={() => toggle("compact")} /><SettingToggle label="High contrast" description="Increase contrast for navigation and borders." checked={toggles.highContrast} onClick={() => toggle("highContrast")} /></Panel>
        <Panel className="settings-panel settings-danger"><div className="settings-panel-heading"><div className="settings-icon"><AlertCircle size={18} /></div><div><h3>Demo data</h3><p>Restore the original fictional seed records on this browser.</p></div></div><div className="reset-row"><div><strong>Reset demonstration workspace</strong><span>This clears local changes and restores the initial demo data.</span></div><Button variant="danger" onClick={() => { if (window.confirm("Reset this browser's Med+ demonstration data to the original fictional records?")) onReset(); }}>Reset demo data</Button></div></Panel>
      </div>
    </>
  );
}

function SettingToggle({ label, description, checked, onClick }: { label: string; description: string; checked: boolean; onClick: () => void }) {
  return <button className="setting-toggle-row" onClick={onClick} aria-pressed={checked}><span><strong>{label}</strong><small>{description}</small></span><span className={cx("toggle-switch", checked && "toggle-on")}><i /></span></button>;
}

