"use client";

import { useState, type FormEvent, type CSSProperties } from "react";
import Link from "next/link";
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, CalendarDays,
  CalendarHeart, CalendarPlus, Check, CheckCircle2, ChevronDown, ChevronRight,
  Clock3, FileHeart, FileText, HeartPulse, Home, Info, ListChecks, Mail,
  MessageCircle, MessageSquareText, Pill, Plus, Send, ShieldCheck, Sparkles,
  UserRound, Volume2, X, Accessibility, CircleHelp, ClipboardCheck, Stethoscope,
  AlertCircle, Settings, Phone, MapPin, CalendarCheck, MoreHorizontal,
} from "lucide-react";
import {
  DEMO_INSTITUTION,
  type Appointment,
  type CareInstruction,
  type DoseStatus,
  type MessageThread,
  type Patient,
} from "@/lib/demo-data";
import { makeDemoId, useDemoStore } from "@/lib/demo-store";
import { Avatar, Badge, Button, EmptyState, Field, IconButton, Modal, Panel, SectionHeading, TextInput } from "@/components/ui";
import { Brand, DemoNotice } from "@/components/brand";

type PatientTab = "home" | "records" | "care" | "appointments" | "messages" | "profile";
const navItems: Array<{ key: PatientTab; label: string; icon: typeof Home }> = [
  { key: "home", label: "Home", icon: Home },
  { key: "records", label: "Health records", icon: FileHeart },
  { key: "care", label: "My care", icon: HeartPulse },
  { key: "appointments", label: "Appointments", icon: CalendarDays },
  { key: "messages", label: "Messages", icon: MessageSquareText },
  { key: "profile", label: "Profile", icon: UserRound },
];

const cx = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(" ");
const formatDate = (value: string, options: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric" }) => new Date(value).toLocaleDateString("en-KE", options);
const formatTime = (value: string) => new Date(value).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" });
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
const getSlotDate = (slot: string) => {
  const date = new Date();
  const evening = slot.toLowerCase().includes("even");
  date.setHours(evening ? 20 : 8, 0, 0, 0);
  return date.toISOString();
};
const patientStatusTone = (status: string): "neutral" | "green" | "amber" | "blue" => {
  if (["Confirmed", "Completed", "Taken", "Active"].includes(status)) return "green";
  if (["Requested", "Missed", "Pending"].includes(status)) return "amber";
  if (["Checked in", "Assigned"].includes(status)) return "blue";
  return "neutral";
};

export function PatientApp() {
  const { state, update, ready } = useDemoStore();
  const [activeTab, setActiveTab] = useState<PatientTab>("home");
  const [showBooking, setShowBooking] = useState(false);
  const [showAccessibility, setShowAccessibility] = useState(false);
  const [fontScale, setFontScale] = useState(1);
  const [highContrast, setHighContrast] = useState(false);
  const [toast, setToast] = useState("");
  const [profileSaved, setProfileSaved] = useState(false);

  const patient = state.patients.find((item) => item.id === "pat-amina") ?? state.patients[0];
  const appointments = state.appointments.filter((item) => item.patientId === patient.id).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const upcoming = appointments.filter((item) => !["Completed", "Cancelled", "No-show"].includes(item.status));
  const nextAppointment = upcoming[0];
  const medications = state.medications.filter((item) => item.patientId === patient.id && item.status === "Active" && item.releasedToPatient);
  const encounters = state.encounters.filter((item) => item.patientId === patient.id && item.releasedToPatient).sort((a, b) => b.date.localeCompare(a.date));
  const threads = state.threads.filter((item) => item.patientId === patient.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const tasks = state.followUps.filter((item) => item.patientId === patient.id && item.status !== "Completed" && item.patientVisible === true);
  const unreadMessages = threads.reduce((sum, thread) => sum + thread.messages.filter((message) => message.sender === "Care team" && !message.read).length, 0);

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  };

  const logDose = (medicationId: string, slot: string, status: DoseStatus) => {
    const scheduledFor = getSlotDate(slot);
    update((current) => {
      const existing = current.doseLogs.find((log) =>
        log.medicationId === medicationId
        && new Date(log.scheduledFor).getTime() >= startOfToday()
        && new Date(log.scheduledFor).getTime() < startOfToday() + 86400000
        && log.scheduledFor.slice(0, 10) === scheduledFor.slice(0, 10)
        && ((slot.toLowerCase().includes("even") && new Date(log.scheduledFor).getHours() >= 12)
          || (!slot.toLowerCase().includes("even") && new Date(log.scheduledFor).getHours() < 12)),
      );
      const doseLogs = existing
        ? current.doseLogs.map((log) => log.id === existing.id ? { ...log, status, loggedAt: new Date().toISOString() } : log)
        : [...current.doseLogs, {
            id: makeDemoId("dose"),
            medicationId,
            patientId: patient.id,
            scheduledFor,
            status,
            loggedAt: new Date().toISOString(),
            note: "Patient-reported entry.",
          }];

      if (status !== "Missed") return { ...current, doseLogs };

      const medication = current.medications.find((item) => item.id === medicationId);
      const alreadyQueued = current.followUps.some((task) =>
        task.patientId === patient.id
        && task.title === "Review patient-reported medication entry"
        && task.status !== "Completed",
      );
      const followUps = alreadyQueued ? current.followUps : [
        ...current.followUps,
        {
          id: makeDemoId("task"),
          patientId: patient.id,
          encounterId: medication?.encounterId,
          title: "Review patient-reported medication entry",
          description: "A patient reported a missed medication check-in. Review the context and decide whether contact is appropriate.",
          owner: "Care team",
          dueDate: new Date().toISOString().slice(0, 10),
          priority: "Routine" as const,
          status: "Open" as const,
        },
      ];
      const medications = current.medications.map((item) => item.id === medicationId
        ? { ...item, reviewStatus: "Review requested" as const }
        : item);
      return { ...current, doseLogs, followUps, medications };
    });
    notify(`Dose marked ${status.toLowerCase()} in your care log.`);
  };

  const handleBooking = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const date = String(form.get("date") ?? "");
    const time = String(form.get("time") ?? "");
    if (!date || !time) return;
    const appointment: Appointment = {
      id: makeDemoId("apt"),
      patientId: patient.id,
      startsAt: new Date(`${date}T${time}`).toISOString(),
      durationMinutes: 30,
      clinician: String(form.get("clinician") ?? "Dr. Alex Morgan"),
      department: String(form.get("department") ?? "General Practice"),
      type: String(form.get("type") ?? "Consultation"),
      reason: String(form.get("reason") ?? "Patient appointment request"),
      status: "Requested",
      location: "To be confirmed by the institution",
    };
    update((current) => ({ ...current, appointments: [...current.appointments, appointment].sort((a, b) => a.startsAt.localeCompare(b.startsAt)) }));
    setShowBooking(false);
    setActiveTab("appointments");
    notify("Appointment request sent to the institution.");
  };

  const sendPatientMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = String(form.get("message") ?? "").trim();
    if (!body) return;
    update((current) => {
      const existing = current.threads.find((thread) => thread.patientId === patient.id && thread.status !== "Resolved");
      if (existing) {
        return {
          ...current,
          threads: current.threads.map((thread) => thread.id === existing.id ? {
            ...thread,
            status: "Open",
            updatedAt: new Date().toISOString(),
            messages: [...thread.messages, { id: makeDemoId("msg"), sender: "Patient", senderName: patient.name, body, sentAt: new Date().toISOString(), read: false }],
          } : thread),
        };
      }
      const thread: MessageThread = {
        id: makeDemoId("thread"),
        patientId: patient.id,
        subject: "New question from patient",
        category: "Other",
        status: "Open",
        assignedTo: "Care team",
        updatedAt: new Date().toISOString(),
        messages: [{ id: makeDemoId("msg"), sender: "Patient", senderName: patient.name, body, sentAt: new Date().toISOString(), read: false }],
      };
      return { ...current, threads: [thread, ...current.threads] };
    });
    event.currentTarget.reset();
    notify("Your message has been sent to the care team.");
  };

  const markCareMessagesRead = (threadId: string) => {
    update((current) => ({
      ...current,
      threads: current.threads.map((thread) => thread.id === threadId ? {
        ...thread,
        messages: thread.messages.map((message) => message.sender === "Care team" ? { ...message, read: true } : message),
      } : thread),
    }));
  };

  const handleProfileSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    update((current) => ({
      ...current,
      patients: current.patients.map((item) => item.id === patient.id ? {
        ...item,
        phone: String(form.get("phone") ?? ""),
        email: String(form.get("email") ?? ""),
        nextOfKin: String(form.get("nextOfKin") ?? ""),
        emergencyPhone: String(form.get("emergencyPhone") ?? ""),
      } : item),
    }));
    setProfileSaved(true);
    notify("Profile changes saved in this browser demo.");
  };

  if (!ready) return <div className="app-loading"><Brand /><span>Preparing your patient portal…</span></div>;

  return (
    <div className={cx("patient-shell", highContrast && "patient-high-contrast")} style={{ "--patient-scale": fontScale } as CSSProperties}>
      <header className="patient-header">
        <div className="patient-header-inner">
          <Brand href="/" />
          <nav className="patient-desktop-nav" aria-label="Patient navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return <button key={item.key} className={cx("patient-nav-item", activeTab === item.key && "patient-nav-active")} onClick={() => setActiveTab(item.key)}><Icon size={16} />{item.label}{item.key === "messages" && unreadMessages > 0 ? <span className="patient-nav-unread" /> : null}</button>;
            })}
          </nav>
          <div className="patient-header-actions">
            <button className="accessibility-trigger" onClick={() => setShowAccessibility(true)}><Accessibility size={17} /><span>Accessibility</span></button>
            <button className="patient-notification" onClick={() => setActiveTab("messages")} aria-label="Open messages"><Bell size={18} />{unreadMessages > 0 ? <i /> : null}</button>
            <button className="patient-user-button" onClick={() => setActiveTab("profile")}><Avatar name={patient.name} size="sm" /><ChevronDown size={14} /></button>
          </div>
        </div>
      </header>

      <div className="patient-page-wrap">
        <div className="patient-page-topline"><DemoNotice /><span><ShieldCheck size={14} /> Your information is shown from a fictional demo record.</span></div>
        {activeTab === "home" ? (
          <PatientHome patient={patient} nextAppointment={nextAppointment} medications={medications} doseLogs={state.doseLogs} tasks={tasks} threads={threads} onNavigate={setActiveTab} onBook={() => setShowBooking(true)} onLogDose={logDose} onOpenMessage={(threadId) => { markCareMessagesRead(threadId); setActiveTab("messages"); }} />
        ) : null}
        {activeTab === "records" ? <PatientRecords encounters={encounters} medications={state.medications.filter((item) => item.patientId === patient.id && item.releasedToPatient)} /> : null}
        {activeTab === "care" ? <PatientCare medications={medications} careInstructions={state.careInstructions.filter((item) => item.patientId === patient.id && item.releasedToPatient)} doseLogs={state.doseLogs} onLogDose={logDose} onNavigate={setActiveTab} /> : null}
        {activeTab === "appointments" ? <PatientAppointments appointments={appointments} onBook={() => setShowBooking(true)} /> : null}
        {activeTab === "messages" ? <PatientMessages threads={threads} onSend={sendPatientMessage} onRead={markCareMessagesRead} /> : null}
        {activeTab === "profile" ? <PatientProfile patient={patient} onSave={handleProfileSave} saved={profileSaved} onAccessibility={() => setShowAccessibility(true)} /> : null}
        <footer className="patient-footer"><span>Med+ · Care that continues beyond the visit.</span><span>For non-emergency communication only. Contact local emergency services for urgent help.</span></footer>
      </div>

      <nav className="patient-mobile-nav" aria-label="Patient navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return <button key={item.key} className={cx(activeTab === item.key && "patient-mobile-active")} onClick={() => setActiveTab(item.key)}><Icon size={19} /><span>{item.key === "records" ? "Records" : item.key === "appointments" ? "Visits" : item.key === "messages" ? "Messages" : item.label}</span>{item.key === "messages" && unreadMessages > 0 ? <i /> : null}</button>;
        })}
      </nav>

      {showBooking ? <Modal title="Request an appointment" description="Your request will be sent to the institution for confirmation." onClose={() => setShowBooking(false)} footer={<><Button variant="secondary" onClick={() => setShowBooking(false)}>Cancel</Button><Button type="submit" form="patient-booking-form">Send request</Button></>}>
        <form id="patient-booking-form" className="form-grid" onSubmit={handleBooking}>
          <Field label="Appointment type"><select name="type" className="text-input"><option>General review</option><option>Follow-up</option><option>Medication review</option><option>Consultation</option></select></Field>
          <Field label="Preferred clinician"><select name="clinician" className="text-input"><option>Dr. Alex Morgan</option><option>Dr. Rina Patel</option><option>No preference</option></select></Field>
          <Field label="Preferred date"><TextInput name="date" type="date" required min={new Date().toISOString().slice(0, 10)} /></Field>
          <Field label="Preferred time"><select name="time" className="text-input"><option value="09:00">Morning · 9:00 AM</option><option value="10:30">Morning · 10:30 AM</option><option value="13:00">Afternoon · 1:00 PM</option><option value="15:00">Afternoon · 3:00 PM</option></select></Field>
          <Field label="Department"><select name="department" className="text-input"><option>General Practice</option><option>Family Medicine</option><option>Outpatient</option></select></Field>
          <Field label="Reason for request" className="full-span"><textarea name="reason" className="text-area" rows={3} placeholder="Briefly tell the institution what the appointment is for." /></Field>
          <div className="form-note full-span"><Info size={16} /> This is a request, not a confirmed booking. The institution will need to confirm availability.</div>
        </form>
      </Modal> : null}

      {showAccessibility ? <Modal title="Accessibility preferences" description="Adjust the patient portal to make information easier to use." onClose={() => setShowAccessibility(false)} footer={<Button onClick={() => setShowAccessibility(false)}>Done</Button>}>
        <div className="accessibility-controls">
          <div className="accessibility-control-row"><div><strong>Text size</strong><span>Adjust the size of patient-facing text.</span></div><div className="font-controls"><button onClick={() => setFontScale((scale) => Math.max(0.9, Number((scale - 0.05).toFixed(2))))} aria-label="Decrease text size">A−</button><span>{Math.round(fontScale * 100)}%</span><button onClick={() => setFontScale((scale) => Math.min(1.2, Number((scale + 0.05).toFixed(2))))} aria-label="Increase text size">A+</button></div></div>
          <div className="accessibility-control-row"><div><strong>High contrast</strong><span>Increase contrast between text and surfaces.</span></div><button className={cx("toggle-switch", highContrast && "toggle-on")} onClick={() => setHighContrast((value) => !value)} aria-pressed={highContrast}><i /></button></div>
          <div className="accessibility-info"><Volume2 size={17} /><span>Screen readers can access labelled controls and content. Read-aloud support for selected care instructions is planned for a later release.</span></div>
        </div>
      </Modal> : null}

      {toast ? <div className="toast-message"><CheckCircle2 size={17} />{toast}</div> : null}
    </div>
  );
}

function PatientHome({
  patient, nextAppointment, medications, doseLogs, tasks, threads, onNavigate, onBook, onLogDose, onOpenMessage,
}: {
  patient: Patient;
  nextAppointment?: Appointment;
  medications: DemoStateMedication[];
  doseLogs: DemoStateDoseLog[];
  tasks: DemoStateTask[];
  threads: MessageThread[];
  onNavigate: (tab: PatientTab) => void;
  onBook: () => void;
  onLogDose: (medicationId: string, slot: string, status: DoseStatus) => void;
  onOpenMessage: (threadId: string) => void;
}) {
  const currentLogs = doseLogs.filter((log) => log.patientId === patient.id && new Date(log.scheduledFor).getTime() >= startOfToday() && new Date(log.scheduledFor).getTime() < startOfToday() + 86400000);
  const totalDoses = medications.reduce((sum, medication) => sum + medication.schedule.length, 0);
  const loggedDoses = currentLogs.filter((log) => log.status === "Taken").length;
  const latestThread = threads[0];
  return (
    <>
      <section className="patient-welcome">
        <div><span className="eyebrow">YOUR HEALTH SPACE</span><h1>Good morning, {patient.name.split(" ")[0]}.</h1><p>Your health information and next steps, organised in one place.</p></div>
        <div className="patient-welcome-mark"><HeartPulse size={30} /><span>Care, connected.</span></div>
      </section>
      <div className="patient-home-grid">
        <Panel className="patient-next-appointment">
          <div className="patient-panel-kicker"><span>NEXT APPOINTMENT</span><Badge tone={nextAppointment ? patientStatusTone(nextAppointment.status) : "neutral"}>{nextAppointment?.status ?? "No booking"}</Badge></div>
          {nextAppointment ? <><div className="patient-appointment-title"><div className="patient-calendar-symbol"><CalendarDays size={21} /></div><div><h2>{nextAppointment.type}</h2><p>{nextAppointment.department} · {nextAppointment.clinician}</p></div></div><div className="patient-appointment-details"><span><CalendarDays size={15} /> {formatDate(nextAppointment.startsAt, { weekday: "long", month: "long", day: "numeric" })}</span><span><Clock3 size={15} /> {formatTime(nextAppointment.startsAt)}</span><span><MapPin size={15} /> {nextAppointment.location}</span></div><div className="patient-appointment-footer"><span>At {DEMO_INSTITUTION.name}</span><button onClick={() => onNavigate("appointments")}>View appointment <ArrowRight size={15} /></button></div></> : <div className="patient-empty-appointment"><h2>No upcoming appointment</h2><p>Request a visit with your healthcare institution.</p><Button onClick={onBook}><CalendarPlus size={16} /> Request appointment</Button></div>}
        </Panel>

        <Panel className="patient-care-summary">
          <div className="patient-panel-heading"><div><span className="eyebrow">TODAY'S CARE</span><h3>Medication check-in</h3></div><span className="patient-soft-icon"><Pill size={19} /></span></div>
          {medications.length ? <><div className="care-progress-number"><strong>{loggedDoses}</strong><span>of {totalDoses} scheduled doses logged today</span></div><div className="care-progress-track"><span style={{ width: `${totalDoses ? Math.min(100, (loggedDoses / totalDoses) * 100) : 0}%` }} /></div><p className="care-progress-caption">Your progress is based on the entries you record.</p><button className="patient-inline-link" onClick={() => onNavigate("care")}>Open medication tracker <ArrowRight size={15} /></button></> : <EmptyState title="No active medication plan" description="Your care team will add instructions here when relevant." />}
        </Panel>
      </div>

      <div className="patient-home-lower">
        <Panel className="patient-home-medications">
          <div className="patient-section-heading"><div><span className="eyebrow">YOUR CARE PLAN</span><h3>Medication plan</h3><p>Instructions supplied by your care team.</p></div><button className="patient-inline-link" onClick={() => onNavigate("care")}>View all <ArrowRight size={15} /></button></div>
          {medications.slice(0, 2).map((medication) => <MedicationCheckIn key={medication.id} medication={medication} logs={doseLogs.filter((log) => log.medicationId === medication.id)} onLogDose={onLogDose} compact />)}
          {medications.length === 0 ? <EmptyState title="Nothing to track right now" description="When a care professional releases a medication plan, it will appear here." /> : null}
          <div className="patient-safety-caption"><ShieldCheck size={14} /> Medications and instructions are displayed as recorded by your care team.</div>
        </Panel>
        <div className="patient-home-side">
          <Panel className="patient-care-team-card">
            <div className="patient-section-heading"><div><span className="eyebrow">CARE TEAM</span><h3>Stay connected</h3></div><span className="patient-soft-icon"><MessageCircle size={18} /></span></div>
            {latestThread ? <div className="patient-latest-message"><div className="patient-message-from"><Avatar name={DEMO_INSTITUTION.name} size="sm" /><div><strong>{DEMO_INSTITUTION.name}</strong><span>{formatDate(latestThread.updatedAt, { month: "short", day: "numeric" })}</span></div></div><p>{latestThread.messages.at(-1)?.body}</p><button className="patient-inline-link" onClick={() => onOpenMessage(latestThread.id)}>Open conversation <ArrowRight size={15} /></button></div> : <EmptyState title="No messages yet" description="Your care team's messages will appear here." />}
          </Panel>
          <Panel className="patient-followup-card">
            <div className="patient-section-heading"><div><span className="eyebrow">NEXT STEPS</span><h3>Follow-up reminders</h3></div><span className="patient-soft-icon"><ListChecks size={18} /></span></div>
            {tasks.length ? tasks.slice(0, 2).map((task) => <div className="patient-next-step" key={task.id}><span className="patient-step-dot" /><div><strong>{task.title}</strong><small>{formatDate(task.dueDate, { month: "short", day: "numeric" })} · Your care team</small></div></div>) : <p className="patient-muted">No pending follow-up reminders.</p>}
            <button className="patient-inline-link" onClick={() => onNavigate("appointments")}>View your appointments <ArrowRight size={15} /></button>
          </Panel>
        </div>
      </div>
      <div className="patient-home-quicklinks">
        <button onClick={() => onNavigate("records")}><span><FileHeart size={18} /></span><div><strong>Health records</strong><small>Review your released medical history</small></div><ChevronRight size={17} /></button>
        <button onClick={() => onNavigate("appointments")}><span><CalendarDays size={18} /></span><div><strong>Appointments</strong><small>Manage your upcoming visits</small></div><ChevronRight size={17} /></button>
        <button onClick={() => onNavigate("messages")}><span><MessageSquareText size={18} /></span><div><strong>Messages</strong><small>Contact your healthcare team</small></div><ChevronRight size={17} /></button>
      </div>
    </>
  );
}

type DemoStateMedication = import("@/lib/demo-data").Medication;
type DemoStateDoseLog = import("@/lib/demo-data").DoseLog;
type DemoStateTask = import("@/lib/demo-data").FollowUpTask;

function MedicationCheckIn({ medication, logs, onLogDose, compact = false }: { medication: DemoStateMedication; logs: DemoStateDoseLog[]; onLogDose: (medicationId: string, slot: string, status: DoseStatus) => void; compact?: boolean }) {
  const today = logs.filter((log) => new Date(log.scheduledFor).getTime() >= startOfToday() && new Date(log.scheduledFor).getTime() < startOfToday() + 86400000);
  return (
    <div className={cx("medication-checkin", compact && "medication-checkin-compact")}>
      <div className="medication-checkin-top"><span className="medication-checkin-icon"><Pill size={18} /></span><div><strong>{medication.name}</strong><span>{medication.displayStrength}</span></div><Badge tone={patientStatusTone(medication.status)}>{medication.status}</Badge></div>
      <p className="medication-checkin-directions">{medication.directions}</p>
      <div className="medication-slots">{medication.schedule.map((slot) => {
        const match = today.find((log) => (slot.toLowerCase().includes("even") ? new Date(log.scheduledFor).getHours() >= 12 : new Date(log.scheduledFor).getHours() < 12));
        return <div className="medication-slot" key={slot}><div><span className="medication-slot-dot" /><strong>{slot}</strong>{match ? <Badge tone={patientStatusTone(match.status)}>{match.status}</Badge> : <Badge tone="neutral">Not logged</Badge>}</div><div className="medication-slot-actions"><button className={cx(match?.status === "Taken" && "dose-selected")} onClick={() => onLogDose(medication.id, slot, "Taken")}><Check size={14} /> Taken</button><button className={cx(match?.status === "Missed" && "dose-selected-missed")} onClick={() => onLogDose(medication.id, slot, "Missed")}>Missed</button></div></div>;
      })}</div>
      <div className="medication-logging-note"><Info size={13} /> Your entries are self-reported and do not verify that a medicine was taken.</div>
    </div>
  );
}

function PatientRecords({ encounters, medications }: { encounters: DemoStateEncounter[]; medications: DemoStateMedication[] }) {
  const [showMedication, setShowMedication] = useState(false);
  return (
    <>
      <section className="patient-page-heading"><span className="eyebrow">YOUR HEALTH INFORMATION</span><h1>Health records</h1><p>Review the health information your healthcare team has released to you.</p></section>
      <div className="patient-record-summary"><Panel><FileHeart size={20} /><div><strong>{encounters.length}</strong><span>Released encounters</span></div></Panel><Panel><Pill size={20} /><div><strong>{medications.length}</strong><span>Medication records</span></div></Panel><Panel><ShieldCheck size={20} /><div><strong>Private</strong><span>Shown to your linked account</span></div></Panel></div>
      <Panel className="patient-record-panel"><div className="patient-section-heading"><div><h3>Health timeline</h3><p>Visits from your linked healthcare institutions.</p></div><Badge tone="neutral">{encounters.length} visits</Badge></div>
        <div className="patient-record-timeline">{encounters.map((encounter) => <article className="patient-record-item" key={encounter.id}><div className="patient-record-date"><strong>{new Date(encounter.date).toLocaleDateString("en-KE", { day: "2-digit" })}</strong><span>{new Date(encounter.date).toLocaleDateString("en-KE", { month: "short" })}</span></div><div className="patient-record-dotline" /><div className="patient-record-content"><div className="patient-record-top"><div><span className="eyebrow">{encounter.institution}</span><h3>{encounter.type}</h3><p>{encounter.department} · {encounter.clinician}</p></div><Badge tone={patientStatusTone(encounter.status)}>{encounter.status}</Badge></div><p className="patient-record-summary-text">{encounter.summary}</p><div className="patient-record-details"><div><strong>Assessment</strong><p>{encounter.assessment}</p></div><div><strong>Care plan</strong><p>{encounter.plan}</p></div></div><span className="patient-record-release"><ShieldCheck size={13} /> Released by the institution</span></div></article>)}
          {encounters.length === 0 ? <EmptyState title="No released records yet" description="When your institution makes a record available, it will appear in this timeline." /> : null}
        </div>
      </Panel>
      <Panel className="patient-record-panel"><button className="patient-accordion-trigger" onClick={() => setShowMedication((value) => !value)}><span><Pill size={18} /><strong>Medication records</strong><small>{medications.length} records</small></span><ChevronDown className={showMedication ? "rotate-chevron" : ""} size={18} /></button>{showMedication ? medications.map((medication) => <div className="patient-medication-history" key={medication.id}><strong>{medication.name}</strong><span>{medication.displayStrength}</span><p>{medication.directions}</p><small>Prescriber: {medication.prescriber} · Pharmacy: {medication.pharmacyStatus}</small></div>) : null}</Panel>
    </>
  );
}

type DemoStateEncounter = import("@/lib/demo-data").Encounter;

type DemoStateCareInstruction = import("@/lib/demo-data").CareInstruction;

function PatientCare({ medications, careInstructions, doseLogs, onLogDose, onNavigate }: { medications: DemoStateMedication[]; careInstructions: DemoStateCareInstruction[]; doseLogs: DemoStateDoseLog[]; onLogDose: (medicationId: string, slot: string, status: DoseStatus) => void; onNavigate: (tab: PatientTab) => void }) {
  const visibleMedicationIds = new Set(medications.map((medication) => medication.id));
  const history = doseLogs.filter((log) => log.patientId === "pat-amina" && visibleMedicationIds.has(log.medicationId)).sort((a, b) => b.loggedAt.localeCompare(a.loggedAt)).slice(0, 10);
  return (
    <>
      <section className="patient-page-heading"><span className="eyebrow">YOUR CARE PLAN</span><h1>My care</h1><p>Keep track of the instructions and follow-up information shared by your care team.</p></section>
      <div className="patient-care-notice"><ShieldCheck size={18} /><div><strong>Your care instructions come from your healthcare team.</strong><span>Med+ helps you view and track those instructions. It does not change prescriptions or provide independent medical advice.</span></div></div>
      <div className="patient-care-layout">
        <div className="patient-care-main"><Panel className="patient-record-panel"><div className="patient-section-heading"><div><h3>Active medication plan</h3><p>Use the controls to record your own medication check-in.</p></div><Badge tone="neutral">{medications.length} active</Badge></div>{medications.map((medication) => <MedicationCheckIn medication={medication} logs={doseLogs.filter((log) => log.medicationId === medication.id)} onLogDose={onLogDose} key={medication.id} />)}{medications.length === 0 ? <EmptyState title="No active medication plan" description="Your institution has not released an active medication plan to this profile." /> : null}</Panel>
          <Panel className="patient-record-panel"><div className="patient-section-heading"><div><h3>Medication check-in history</h3><p>Your self-reported entries, shown by date and time.</p></div></div>{history.map((log) => { const medication = medications.find((item) => item.id === log.medicationId) ?? null; return <div className="dose-history-row" key={log.id}><span className={cx("dose-history-icon", log.status.toLowerCase())}>{log.status === "Taken" ? <Check size={15} /> : <Clock3 size={15} />}</span><div><strong>{medication?.name ?? "Medication record"}</strong><span>{formatDate(log.scheduledFor)} · {new Date(log.scheduledFor).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })}</span></div><Badge tone={patientStatusTone(log.status)}>{log.status}</Badge></div>})}{history.length === 0 ? <EmptyState title="No check-ins recorded" description="Your medication logs will appear here." /> : null}<div className="patient-safety-caption"><Info size={14} /> These entries represent what you reported in the app. They are not a clinical assessment of treatment progress.</div></Panel>
        </div>
        <aside className="patient-care-aside">
          <Panel className="care-instructions-panel">
            <span className="patient-soft-icon"><ClipboardCheck size={19} /></span>
            <h3>Instructions from your care team</h3>
            <p>Only guidance released by your healthcare institution is shown here.</p>
            {careInstructions.map((instruction) => <div className="patient-instruction-item" key={instruction.id}><span>{instruction.category}</span><strong>{instruction.title}</strong><p>{instruction.content}</p><small>{instruction.author} · {formatDate(instruction.createdAt, { month: "short", day: "numeric" })}</small></div>)}
            {careInstructions.length === 0 ? <p className="patient-muted">No additional care instructions have been released to you.</p> : null}
            <div className="patient-instruction-safety"><ShieldCheck size={14} /> Medication, supplement and nutrition guidance should be followed as provided by your qualified care professional. Contact them if you need clarification.</div>
          </Panel>
          <Panel className="care-instructions-panel"><span className="patient-soft-icon"><CalendarHeart size={19} /></span><h3>Keep your next review in view</h3><p>Appointments and follow-up information are kept together so you can find the next step.</p><button className="patient-inline-link" onClick={() => onNavigate("appointments")}>View appointments <ArrowRight size={15} /></button></Panel>
        </aside>
      </div>
    </>
  );
}

function PatientAppointments({ appointments, onBook }: { appointments: Appointment[]; onBook: () => void }) {
  const upcoming = appointments.filter((item) => !["Completed", "Cancelled", "No-show"].includes(item.status));
  const past = appointments.filter((item) => ["Completed", "Cancelled", "No-show"].includes(item.status));
  return (
    <>
      <section className="patient-page-heading patient-heading-with-action"><div><span className="eyebrow">YOUR VISITS</span><h1>Appointments</h1><p>View your bookings and request another visit with your healthcare institution.</p></div><Button onClick={onBook}><CalendarPlus size={16} /> Request appointment</Button></section>
      <Panel className="patient-record-panel"><div className="patient-section-heading"><div><h3>Upcoming appointments</h3><p>Confirmed visits and requests awaiting a response.</p></div><Badge tone="neutral">{upcoming.length}</Badge></div>{upcoming.sort((a, b) => a.startsAt.localeCompare(b.startsAt)).map((appointment) => <AppointmentCard key={appointment.id} appointment={appointment} />)}{upcoming.length === 0 ? <EmptyState title="No upcoming visits" description="You can request an appointment with your institution." action={<Button size="sm" onClick={onBook}><Plus size={15} /> Request an appointment</Button>} /> : null}</Panel>
      <Panel className="patient-record-panel"><div className="patient-section-heading"><div><h3>Previous appointments</h3><p>Your past visit history.</p></div><Badge tone="neutral">{past.length}</Badge></div>{past.map((appointment) => <AppointmentCard key={appointment.id} appointment={appointment} />)}{past.length === 0 ? <p className="patient-muted">Previous appointments will appear here after they are completed.</p> : null}</Panel>
    </>
  );
}

function AppointmentCard({ appointment }: { appointment: Appointment }) {
  return <div className="patient-appointment-card"><div className="patient-appointment-card-date"><strong>{new Date(appointment.startsAt).toLocaleDateString("en-KE", { day: "2-digit" })}</strong><span>{new Date(appointment.startsAt).toLocaleDateString("en-KE", { month: "short" })}</span></div><div className="patient-appointment-card-copy"><strong>{appointment.type}</strong><span>{appointment.department} · {appointment.clinician}</span><small>{formatTime(appointment.startsAt)} · {appointment.location}</small><p>{appointment.reason}</p></div><Badge tone={patientStatusTone(appointment.status)}>{appointment.status}</Badge></div>;
}

function PatientMessages({ threads, onSend, onRead }: { threads: MessageThread[]; onSend: (event: FormEvent<HTMLFormElement>) => void; onRead: (id: string) => void }) {
  const [selectedId, setSelectedId] = useState(threads[0]?.id ?? "");
  const selected = threads.find((thread) => thread.id === selectedId) ?? threads[0];
  return (
    <>
      <section className="patient-page-heading"><span className="eyebrow">YOUR CARE TEAM</span><h1>Messages</h1><p>Send a non-emergency question to your healthcare institution.</p></section>
      <div className="patient-message-layout">
        <Panel className="patient-message-list"><div className="patient-section-heading"><div><h3>Conversations</h3><p>{threads.length} conversations</p></div></div>{threads.map((thread) => <button key={thread.id} className={cx("patient-thread-card", selected?.id === thread.id && "patient-thread-selected")} onClick={() => { setSelectedId(thread.id); onRead(thread.id); }}><div><Avatar name="Meridian Health Centre" size="sm" /><span><strong>{thread.subject}</strong><small>{formatDate(thread.updatedAt, { month: "short", day: "numeric" })}</small></span></div><p>{thread.messages.at(-1)?.body}</p><Badge tone={patientStatusTone(thread.status)}>{thread.status}</Badge></button>)}{threads.length === 0 ? <EmptyState title="No conversations yet" description="Send a message to start a conversation with the care team." /> : null}</Panel>
        <Panel className="patient-message-detail">
          {selected ? <><div className="patient-message-detail-header"><div><Avatar name="Meridian Health Centre" /><div><strong>{DEMO_INSTITUTION.name}</strong><span>{selected.subject}</span></div></div><Badge tone={patientStatusTone(selected.status)}>{selected.status}</Badge></div><div className="patient-conversation-history">{selected.messages.map((message) => <div className={cx("patient-chat-row", message.sender === "Patient" && "patient-chat-own")} key={message.id}><span>{message.sender === "Patient" ? "You" : message.senderName}</span><div>{message.body}</div><small>{formatDate(message.sentAt, { month: "short", day: "numeric" })} · {formatTime(message.sentAt)}</small></div>)}</div></> : <EmptyState title="Start a conversation" description="Send a question to your care team." />}
          <form className="patient-message-composer" onSubmit={onSend}><textarea name="message" rows={3} placeholder="Write your message to the care team…" required aria-label="Message to the care team" /><div><span>For non-emergency questions only. The team may respond during working hours.</span><Button type="submit"><Send size={15} /> Send message</Button></div></form>
          <div className="patient-safety-caption"><AlertCircle size={14} /> Do not use messages for urgent symptoms or emergencies.</div>
        </Panel>
      </div>
    </>
  );
}

function PatientProfile({ patient, onSave, saved, onAccessibility }: { patient: Patient; onSave: (event: FormEvent<HTMLFormElement>) => void; saved: boolean; onAccessibility: () => void }) {
  return (
    <>
      <section className="patient-page-heading"><span className="eyebrow">YOUR ACCOUNT</span><h1>Profile</h1><p>Review your contact information and patient portal preferences.</p></section>
      <div className="patient-profile-layout">
        <Panel className="patient-profile-card"><div className="patient-profile-banner"><div className="patient-profile-avatar"><Avatar name={patient.name} size="lg" /></div><div><h2>{patient.name}</h2><span>Patient ID · {patient.mrn}</span></div></div><div className="patient-profile-facts"><div><span>Linked institution</span><strong>{DEMO_INSTITUTION.name}</strong></div><div><span>Date of birth</span><strong>{patient.dateOfBirth ? formatDate(patient.dateOfBirth, { day: "numeric", month: "long", year: "numeric" }) : "Not recorded"}</strong></div><div><span>Blood group</span><strong>{patient.bloodGroup}</strong></div><div><span>Allergy record</span><strong>{patient.allergies.join(", ") || "None recorded"}</strong></div></div><button className="patient-profile-accessibility" onClick={onAccessibility}><Accessibility size={18} /><span><strong>Accessibility preferences</strong><small>Text size, contrast and reading settings</small></span><ChevronRight size={18} /></button></Panel>
        <Panel className="patient-profile-form"><div className="patient-section-heading"><div><h3>Contact information</h3><p>Update the contact details held in this local demo record.</p></div></div><form onSubmit={onSave} className="patient-edit-form"><Field label="Phone number"><TextInput name="phone" defaultValue={patient.phone} /></Field><Field label="Email address"><TextInput name="email" type="email" defaultValue={patient.email} /></Field><Field label="Next of kin"><TextInput name="nextOfKin" defaultValue={patient.nextOfKin} /></Field><Field label="Emergency contact number"><TextInput name="emergencyPhone" defaultValue={patient.emergencyPhone} /></Field><div className="patient-profile-form-footer"><span>{saved ? <><CheckCircle2 size={14} /> Changes saved in this browser.</> : "Changes are stored in this browser demonstration only."}</span><Button type="submit">Save changes</Button></div></form></Panel>
      </div>
      <Panel className="patient-privacy-panel"><ShieldCheck size={20} /><div><strong>Your health information matters</strong><p>This is a front-end demonstration with fictional data. It is not connected to a live healthcare institution and must not be used to store real medical information.</p></div></Panel>
    </>
  );
}
