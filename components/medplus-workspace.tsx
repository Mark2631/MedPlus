"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Activity, ArrowLeft, ArrowRight, Bell, CalendarClock, Check, ChevronRight,
  ClipboardList, FileText, Filter, Inbox, MessageSquareText, MoreHorizontal,
  Search, Send, ShieldCheck, Users, X,
} from "lucide-react";
import {
  DEMO_INSTITUTION,
  type DemoState,
  type FollowUpTask,
  type MessageThread,
  type Patient,
} from "@/lib/demo-data";
import { makeDemoId, useDemoStore } from "@/lib/demo-store";
import { Brand } from "@/components/brand";

type StaffView = "queue" | "patients" | "records" | "messages" | "patient";
type QueueKind = "Message" | "Follow-up" | "Appointment" | "Record" | "Prescription";
type QueueItem = {
  id: string;
  kind: QueueKind;
  patientId: string;
  title: string;
  detail: string;
  owner: string;
  due: string;
  dueSort: number;
  priority: "Urgent" | "High" | "Routine";
  status: string;
};
type QueueFilter = "All items" | "Messages" | "Follow-ups" | "Records" | "Appointments";
const CURRENT_STAFF = "Lucy Mutua";
const CURRENT_ROLE = "Nurse";
const PORTAL_PATIENT_ID = "pat-amina";

const cx = (...values: Array<string | false | null | undefined>) => values.filter(Boolean).join(" ");
const dateKey = (date: Date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
};
const formatDateTime = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-KE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
};
const patientFor = (patients: Patient[], id: string) => patients.find((patient) => patient.id === id);
const shortName = (name: string) => name.split(" ").slice(0, 2).join(" ");

function buildQueue(state: DemoState): QueueItem[] {
  const items: QueueItem[] = [];
  const now = Date.now();

  state.threads.forEach((thread) => {
    const latest = thread.messages[thread.messages.length - 1];
    if (latest?.sender !== "Patient" || thread.status === "Resolved") return;
    items.push({
      id: "message-" + thread.id,
      kind: "Message",
      patientId: thread.patientId,
      title: thread.subject,
      detail: latest.body,
      owner: thread.assignedTo || "Unassigned",
      due: "Waiting for response",
      dueSort: now - new Date(latest.sentAt).getTime(),
      priority: thread.category === "Medication question" ? "High" : "Routine",
      status: "Awaiting reply",
    });
  });

  state.followUps.forEach((task) => {
    if (task.status === "Completed") return;
    const dueSort = new Date(task.dueDate + "T12:00:00").getTime();
    items.push({
      id: "task-" + task.id,
      kind: "Follow-up",
      patientId: task.patientId,
      title: task.title,
      detail: task.description,
      owner: task.owner || "Unassigned",
      due: formatDate(task.dueDate),
      dueSort,
      priority: task.priority,
      status: task.status,
    });
  });

  state.appointments.forEach((appointment) => {
    if (appointment.status !== "Requested") return;
    items.push({
      id: "appointment-" + appointment.id,
      kind: "Appointment",
      patientId: appointment.patientId,
      title: appointment.type + " request",
      detail: appointment.reason + " · " + appointment.department,
      owner: "Front office",
      due: formatDateTime(appointment.startsAt),
      dueSort: new Date(appointment.startsAt).getTime(),
      priority: "Routine",
      status: "Needs confirmation",
    });
  });

  state.encounters.forEach((encounter) => {
    if (encounter.institution !== DEMO_INSTITUTION.name || encounter.status === "Completed" || encounter.releasedToPatient) return;
    items.push({
      id: "record-" + encounter.id,
      kind: "Record",
      patientId: encounter.patientId,
      title: encounter.type + " awaiting clinician review",
      detail: encounter.department + " · " + encounter.clinician,
      owner: encounter.clinician,
      due: "Internal record",
      dueSort: now + 86400000,
      priority: "Routine",
      status: encounter.status,
    });
  });

  state.medications.forEach((medication) => {
    if (medication.releasedToPatient || medication.status !== "Active") return;
    const encounter = state.encounters.find((item) => item.id === medication.encounterId);
    if (!encounter || encounter.institution !== DEMO_INSTITUTION.name) return;
    items.push({
      id: "prescription-" + medication.id,
      kind: "Prescription",
      patientId: medication.patientId,
      title: "Prescription not yet released",
      detail: medication.name + " · " + medication.displayStrength,
      owner: medication.prescriber,
      due: "Release after review",
      dueSort: now + 172800000,
      priority: "Routine",
      status: "Internal",
    });
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const bucket = (item: QueueItem) => {
    if (item.kind === "Follow-up" && item.dueSort < today.getTime()) return 0;
    if (item.kind === "Follow-up" && item.dueSort < today.getTime() + 86400000) return 1;
    if (!item.owner || item.owner === "Unassigned") return 2;
    return 3;
  };
  const rank = { Urgent: 0, High: 1, Routine: 2 };
  return items.sort((a, b) => bucket(a) - bucket(b) || rank[a.priority] - rank[b.priority] || a.dueSort - b.dueSort);
}

function Status({ children, tone = "neutral" }: { children: string; tone?: "neutral" | "green" | "amber" | "red" | "blue" }) {
  return <span className={"m-status " + tone}><i />{children}</span>;
}

function Empty({ title, copy }: { title: string; copy: string }) {
  return <div className="m-empty"><span><Inbox size={18} /></span><strong>{title}</strong><p>{copy}</p></div>;
}

export function MedplusWorkspace() {
  const { state, update, ready } = useDemoStore();
  const [view, setView] = useState<StaffView>("queue");
  const [queueFilter, setQueueFilter] = useState<QueueFilter>("All items");
  const [assignedFilter, setAssignedFilter] = useState<"all" | "mine" | "unassigned">("all");
  const [search, setSearch] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState(PORTAL_PATIENT_ID);
  const [selectedThreadId, setSelectedThreadId] = useState("thread-1");
  const [reply, setReply] = useState("");
  const [toast, setToast] = useState("");

  const selectedPatient = state.patients.find((patient) => patient.id === selectedPatientId) ?? state.patients[0];
  const selectedThread = state.threads.find((thread) => thread.id === selectedThreadId) ?? state.threads[0];
  const queue = useMemo(() => buildQueue(state), [state]);
  const filteredQueue = queue.filter((item) => {
    const kindMatches = queueFilter === "All items"
      || (queueFilter === "Messages" && item.kind === "Message")
      || (queueFilter === "Follow-ups" && item.kind === "Follow-up")
      || (queueFilter === "Records" && (item.kind === "Record" || item.kind === "Prescription"))
      || (queueFilter === "Appointments" && item.kind === "Appointment");
    const ownerMatches = assignedFilter === "all"
      || (assignedFilter === "mine" && item.owner === CURRENT_STAFF)
      || (assignedFilter === "unassigned" && (!item.owner || item.owner === "Unassigned"));
    const searchMatches = !search.trim() || (item.title + " " + item.detail + " " + (patientFor(state.patients, item.patientId)?.name ?? "") + " " + (patientFor(state.patients, item.patientId)?.mrn ?? "")).toLowerCase().includes(search.toLowerCase());
    return kindMatches && ownerMatches && searchMatches;
  });

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2400);
  };

  const goToQueueItem = (item: QueueItem) => {
    setSelectedPatientId(item.patientId);
    if (item.kind === "Message") {
      setSelectedThreadId(item.id.replace("message-", ""));
      setView("messages");
    } else if (item.kind === "Record" || item.kind === "Prescription") {
      setView("records");
    } else {
      setView("patient");
    }
  };

  const markTaskDone = (taskId: string) => {
    update((current) => ({
      ...current,
      followUps: current.followUps.map((task) => task.id === taskId ? { ...task, status: "Completed" } : task),
    }));
    notify("Follow-up marked complete in this demo.");
  };

  const assignThreadToMe = () => {
    if (!selectedThread) return;
    update((current) => ({
      ...current,
      threads: current.threads.map((thread) => thread.id === selectedThread.id
        ? { ...thread, assignedTo: CURRENT_STAFF, status: "Assigned", updatedAt: new Date().toISOString() }
        : thread),
    }));
    notify("Conversation assigned to you in this demo.");
  };

  const sendReply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reply.trim() || !selectedThread) return;
    const body = reply.trim();
    update((current) => ({
      ...current,
      threads: current.threads.map((thread) => thread.id === selectedThread.id ? {
        ...thread,
        status: "Waiting for patient",
        assignedTo: CURRENT_STAFF,
        updatedAt: new Date().toISOString(),
        messages: [...thread.messages, {
          id: makeDemoId("msg"),
          sender: "Care team",
          senderName: CURRENT_STAFF + " · " + CURRENT_ROLE,
          body,
          sentAt: new Date().toISOString(),
          read: false,
        }],
      } : thread),
    }));
    setReply("");
    notify("Reply sent to the patient in this browser demo.");
  };

  const releaseEncounter = (encounterId: string) => {
    const encounter = state.encounters.find((item) => item.id === encounterId);
    if (!encounter || encounter.status !== "Completed") return;
    update((current) => ({
      ...current,
      encounters: current.encounters.map((item) => item.id === encounterId ? { ...item, releasedToPatient: true } : item),
    }));
    notify("Reviewed encounter released to the patient view.");
  };

  const releaseMedication = (medicationId: string) => {
    const medication = state.medications.find((item) => item.id === medicationId);
    if (!medication) return;
    update((current) => ({
      ...current,
      medications: current.medications.map((item) => item.id === medicationId ? { ...item, releasedToPatient: true } : item),
    }));
    notify("Prescription instructions released to the patient view.");
  };

  const markCareMessageRead = (threadId: string) => {
    update((current) => ({
      ...current,
      threads: current.threads.map((thread) => thread.id === threadId ? {
        ...thread,
        messages: thread.messages.map((message) => message.sender === "Patient" ? { ...message, read: true } : message),
      } : thread),
    }));
  };

  const localEncounters = state.encounters.filter((encounter) => encounter.institution === DEMO_INSTITUTION.name);
  const localMedications = state.medications.filter((medication) => {
    const encounter = state.encounters.find((item) => item.id === medication.encounterId);
    return encounter?.institution === DEMO_INSTITUTION.name;
  });
  const localThreads = [...state.threads].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const unreadCount = state.threads.reduce((count, thread) => count + thread.messages.filter((message) => message.sender === "Patient" && !message.read).length, 0);
  const todayKey = dateKey(new Date());
  const overdueCount = state.followUps.filter((task) => task.status !== "Completed" && task.dueDate < todayKey).length;

  if (!ready) return <div className="m-loading"><Brand /><span>Loading demonstration workspace…</span></div>;

  return (
    <div className="m-staff-shell">
      <aside className="m-staff-sidebar">
        <div className="m-staff-brand"><Brand href="/" /><span>INSTITUTION</span></div>
        <div className="m-facility">
          <span className="m-facility-mark"><span>M</span></span>
          <span><strong>{DEMO_INSTITUTION.name}</strong><small>Meru, Kenya</small></span>
          <MoreHorizontal size={17} />
        </div>
        <div className="m-sidebar-caption">CARE COORDINATION</div>
        <nav className="m-staff-nav" aria-label="Institution workspace">
          <button className={cx(view === "queue" && "active")} onClick={() => setView("queue")}><Inbox size={18} /><span>Work queue</span>{queue.length > 0 ? <b>{queue.length}</b> : null}</button>
          <button className={cx((view === "patients" || view === "patient") && "active")} onClick={() => setView("patients")}><Users size={18} /><span>Patients</span></button>
          <button className={cx(view === "records" && "active")} onClick={() => setView("records")}><FileText size={18} /><span>Records</span></button>
          <button className={cx(view === "messages" && "active")} onClick={() => setView("messages")}><MessageSquareText size={18} /><span>Messages</span>{unreadCount > 0 ? <b>{unreadCount}</b> : null}</button>
          <button className={cx(view === "queue" && queueFilter === "Follow-ups" && "active")} onClick={() => { setQueueFilter("Follow-ups"); setView("queue"); }}><CalendarClock size={18} /><span>Follow-ups</span></button>
        </nav>
        <div className="m-sidebar-bottom">
          <div className="m-sidebar-rule" />
          <div className="m-staff-user"><span className="m-user-avatar">LM</span><span><strong>{CURRENT_STAFF}</strong><small>{CURRENT_ROLE} · Outpatient</small></span><MoreHorizontal size={16} /></div>
          <div className="m-sidebar-demo"><ShieldCheck size={13} /> Fictional training data</div>
        </div>
      </aside>

      <div className="m-staff-main">
        <header className="m-staff-topbar">
          <div className="m-mobile-topbar-brand"><Brand compact href="/" /></div>
          <div className="m-crumb"><span>{DEMO_INSTITUTION.shortName}</span><ChevronRight size={13} /><strong>{view === "queue" ? "Work queue" : view === "patients" ? "Patients" : view === "patient" ? "Patient profile" : view === "records" ? "Records" : "Messages"}</strong></div>
          <div className="m-topbar-actions">
            <label className="m-search"><Search size={16} /><input value={search} onChange={(event) => { setSearch(event.target.value); if (view !== "queue" && event.target.value) setView("queue"); }} placeholder="Search queue or patient" /></label>
            <button className="m-icon-action" aria-label="Open messages" onClick={() => setView("messages")}><Bell size={18} />{unreadCount > 0 ? <i /> : null}</button>
            <span className="m-topbar-divider" />
            <span className="m-top-user"><span className="m-user-avatar">LM</span><span><strong>{CURRENT_STAFF}</strong><small>{CURRENT_ROLE}</small></span></span>
          </div>
        </header>

        <main className="m-staff-content">
          <div className="m-context-line"><span><i /> DEMO WORKSPACE · {DEMO_INSTITUTION.name}</span><span>{new Date().toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span></div>

          {view === "queue" ? (
            <>
              <div className="m-page-heading">
                <div><span className="m-overline">CARE COORDINATION</span><h1>Work queue</h1><p>Items that need attention, a response or a clear next step.</p></div>
                <div className="m-queue-heading-side"><span className="m-queue-count">{filteredQueue.length} <small>items shown</small></span><span className="m-queue-alert">{overdueCount} overdue follow-ups</span></div>
              </div>
              <div className="m-queue-controls">
                <div className="m-filter-tabs">
                  {(["All items", "Messages", "Follow-ups", "Records", "Appointments"] as QueueFilter[]).map((filter) => (
                    <button key={filter} className={queueFilter === filter ? "selected" : ""} onClick={() => setQueueFilter(filter)}>{filter}<span>{filter === "All items" ? queue.length : queue.filter((item) => filter === "Messages" ? item.kind === "Message" : filter === "Follow-ups" ? item.kind === "Follow-up" : filter === "Records" ? item.kind === "Record" || item.kind === "Prescription" : item.kind === "Appointment").length}</span></button>
                  ))}
                </div>
                <label className="m-native-filter"><Filter size={14} /><select value={assignedFilter} onChange={(event) => setAssignedFilter(event.target.value as typeof assignedFilter)}><option value="all">All assignments</option><option value="mine">Assigned to me</option><option value="unassigned">Unassigned</option></select></label>
              </div>
              <div className="m-queue-summary">
                <span><b className="m-dot red" /> Urgent / high priority first</span>
                <span><b className="m-dot amber" /> Due date order within priority</span>
                <span><b className="m-dot grey" /> Institution-local records only</span>
              </div>
              <div className="m-table-wrap">
                <table className="m-data-table">
                  <thead><tr><th>Patient</th><th>Needs attention</th><th>Assigned to</th><th>Due / age</th><th>Status</th><th><span className="m-sr-only">Action</span></th></tr></thead>
                  <tbody>
                    {filteredQueue.map((item) => {
                      const patient = patientFor(state.patients, item.patientId);
                      return <tr key={item.id}>
                        <td><button className="m-patient-cell" onClick={() => { setSelectedPatientId(item.patientId); setView("patient"); }}><span className="m-row-avatar">{(patient?.name ?? "?").split(" ").map((part) => part[0]).slice(0, 2).join("")}</span><span><strong>{patient?.name ?? "Unknown patient"}</strong><small>{patient?.mrn ?? "No MRN"}</small></span></button></td>
                        <td><div className="m-queue-item-copy"><span className="m-kind">{item.kind}</span><strong>{item.title}</strong><small>{item.detail}</small></div></td>
                        <td className="m-owner-cell">{item.owner}</td>
                        <td className="m-due-cell">{item.due}</td>
                        <td><Status tone={item.priority === "Urgent" ? "red" : item.priority === "High" ? "amber" : item.kind === "Message" ? "blue" : "neutral"}>{item.status}</Status></td>
                        <td><button className="m-open-row" onClick={() => goToQueueItem(item)}>Open <ArrowRight size={14} /></button></td>
                      </tr>;
                    })}
                  </tbody>
                </table>
                {filteredQueue.length === 0 ? <Empty title="Nothing in this view" copy="Items will appear here when a patient message, follow-up or record needs attention." /> : null}
              </div>
              <div className="m-queue-footnote">The queue groups communication and follow-up work. It does not make clinical assessments or prioritise emergencies.</div>
            </>
          ) : null}

          {view === "patients" ? (
            <>
              <div className="m-page-heading"><div><span className="m-overline">INSTITUTION DIRECTORY</span><h1>Patients</h1><p>Patient profiles registered at {DEMO_INSTITUTION.name}.</p></div><span className="m-record-count">{state.patients.length} demo profiles</span></div>
              <div className="m-table-wrap">
                <table className="m-data-table m-patient-table">
                  <thead><tr><th>Patient</th><th>Institution MRN</th><th>Last visit</th><th>Care status</th><th /></tr></thead>
                  <tbody>{state.patients.filter((patient) => !search.trim() || (patient.name + " " + patient.mrn).toLowerCase().includes(search.toLowerCase())).map((patient) => (
                    <tr key={patient.id}>
                      <td><button className="m-patient-cell" onClick={() => { setSelectedPatientId(patient.id); setView("patient"); }}><span className="m-row-avatar">{patient.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span><span><strong>{patient.name}</strong><small>{patient.sex} · {patient.dateOfBirth ? formatDate(patient.dateOfBirth) : "DOB not recorded"}</small></span></button></td>
                      <td className="m-mrn">{patient.mrn}</td>
                      <td>{patient.lastVisit}</td>
                      <td><Status tone={patient.status === "Follow-up" ? "amber" : "green"}>{patient.status}</Status></td>
                      <td><button className="m-open-row" onClick={() => { setSelectedPatientId(patient.id); setView("patient"); }}>Open profile <ArrowRight size={14} /></button></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
              <p className="m-privacy-inline"><ShieldCheck size={14} /> This directory is restricted to the selected demonstration institution.</p>
            </>
          ) : null}

          {view === "patient" && selectedPatient ? (
            <>
              <button className="m-back-link" onClick={() => setView("patients")}><ArrowLeft size={15} /> All patients</button>
              <div className="m-patient-header">
                <span className="m-profile-avatar">{selectedPatient.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>
                <div className="m-profile-primary"><span className="m-overline">PATIENT PROFILE · {DEMO_INSTITUTION.shortName.toUpperCase()}</span><h1>{selectedPatient.name}</h1><p><span className="m-mrn">{selectedPatient.mrn}</span><i /> {selectedPatient.sex} <i /> {selectedPatient.dateOfBirth ? formatDate(selectedPatient.dateOfBirth) : "DOB not recorded"}</p></div>
                <Status tone={selectedPatient.status === "Follow-up" ? "amber" : "green"}>{selectedPatient.status}</Status>
              </div>
              <div className="m-patient-facts">
                <div><span>Phone</span><strong>{selectedPatient.phone || "Not recorded"}</strong></div>
                <div><span>Allergy record</span><strong>{selectedPatient.allergies.join(", ") || "No entry recorded"}</strong></div>
                <div><span>Last visit</span><strong>{selectedPatient.lastVisit}</strong></div>
                <div><span>Institution</span><strong>{DEMO_INSTITUTION.name}</strong></div>
              </div>
              <section className="m-section-block">
                <div className="m-section-head"><div><h2>Care timeline</h2><p>Records created at this institution, including internal records.</p></div></div>
                <div className="m-timeline">
                  {localEncounters.filter((encounter) => encounter.patientId === selectedPatient.id).sort((a, b) => b.date.localeCompare(a.date)).map((encounter) => (
                    <article className="m-timeline-item" key={encounter.id}>
                      <span className="m-timeline-marker" />
                      <div className="m-timeline-date">{formatDate(encounter.date)}</div>
                      <div className="m-timeline-body">
                        <div className="m-timeline-title"><strong>{encounter.type}</strong><Status tone={encounter.releasedToPatient ? "green" : "amber"}>{encounter.releasedToPatient ? "Released to patient" : "Internal record"}</Status></div>
                        <p>{encounter.summary}</p>
                        <small>{encounter.department} · {encounter.clinician}</small>
                        {!encounter.releasedToPatient && encounter.status === "Completed" ? <button className="m-text-action" onClick={() => releaseEncounter(encounter.id)}>Release approved summary <ArrowRight size={14} /></button> : null}
                        {!encounter.releasedToPatient && encounter.status !== "Completed" ? <small className="m-internal-note">Awaiting clinician completion. Not available to the patient.</small> : null}
                      </div>
                    </article>
                  ))}
                  {localEncounters.filter((encounter) => encounter.patientId === selectedPatient.id).length === 0 ? <Empty title="No encounters recorded" copy="Institution-created encounters will appear here." /> : null}
                </div>
              </section>
              <section className="m-section-block">
                <div className="m-section-head"><div><h2>Follow-up actions</h2><p>Open tasks assigned to the care team.</p></div></div>
                <div className="m-task-list">{state.followUps.filter((task) => task.patientId === selectedPatient.id && task.status !== "Completed").map((task) => <div className="m-task-row" key={task.id}><span><strong>{task.title}</strong><small>{task.description} · Assigned to {task.owner} · Due {formatDate(task.dueDate)}</small></span><Status tone={task.priority === "High" ? "amber" : "neutral"}>{task.status}</Status><button className="m-text-action" onClick={() => markTaskDone(task.id)}>Mark done <Check size={14} /></button></div>)}{state.followUps.filter((task) => task.patientId === selectedPatient.id && task.status !== "Completed").length === 0 ? <p className="m-muted">No open follow-up tasks.</p> : null}</div>
              </section>
            </>
          ) : null}

          {view === "records" ? (
            <>
              <div className="m-page-heading"><div><span className="m-overline">CLINICAL RECORDS</span><h1>Records</h1><p>Encounter information stays within this institution until it is explicitly released.</p></div><span className="m-record-count">{localEncounters.length} encounters</span></div>
              <div className="m-record-policy"><ShieldCheck size={17} /><span><strong>Release is deliberate.</strong> Internal notes are not visible in the patient app. Only a completed, reviewed encounter can be released in this demonstration.</span></div>
              <div className="m-record-list">
                {localEncounters.slice().sort((a, b) => b.date.localeCompare(a.date)).map((encounter) => {
                  const patient = patientFor(state.patients, encounter.patientId);
                  return <article className="m-record-row" key={encounter.id}>
                    <div className="m-record-date">{formatDate(encounter.date)}</div>
                    <div className="m-record-main"><span className="m-kind">{encounter.type}</span><strong>{patient?.name ?? "Unknown patient"} <small>{patient?.mrn ?? ""}</small></strong><p>{encounter.summary}</p><small>{encounter.department} · {encounter.clinician}</small></div>
                    <div className="m-record-state"><Status tone={encounter.releasedToPatient ? "green" : encounter.status === "Completed" ? "amber" : "neutral"}>{encounter.releasedToPatient ? "Released" : encounter.status === "Completed" ? "Ready for release" : "Internal"}</Status>{!encounter.releasedToPatient && encounter.status === "Completed" ? <button className="m-outline-action" onClick={() => releaseEncounter(encounter.id)}>Release to patient</button> : null}</div>
                  </article>;
                })}
                {localEncounters.length === 0 ? <Empty title="No records" copy="New encounter records will appear after a clinical visit." /> : null}
              </div>
              <section className="m-section-block">
                <div className="m-section-head"><div><h2>Prescriptions</h2><p>Prescription and pharmacy states are tracked separately.</p></div></div>
                <div className="m-prescription-list">
                  {localMedications.map((medication) => <div className="m-prescription-row" key={medication.id}><span><strong>{patientFor(state.patients, medication.patientId)?.name ?? "Unknown patient"}</strong><small>{medication.name} · {medication.displayStrength}</small></span><span><Status tone={medication.pharmacyStatus === "Dispensed" ? "green" : "amber"}>{medication.pharmacyStatus}</Status><small>{medication.releasedToPatient ? "Released to patient" : "Not released"}</small>{!medication.releasedToPatient ? <button className="m-text-action" onClick={() => releaseMedication(medication.id)}>Release instructions <ArrowRight size={13} /></button> : null}</span></div>)}
                  {localMedications.length === 0 ? <p className="m-muted">No prescription records in this institution.</p> : null}
                </div>
              </section>
            </>
          ) : null}

          {view === "messages" ? (
            <>
              <div className="m-page-heading"><div><span className="m-overline">PATIENT COMMUNICATION</span><h1>Messages</h1><p>Institution-scoped conversations requiring a human response.</p></div><span className="m-record-count">{localThreads.length} conversations</span></div>
              <div className="m-inbox-layout">
                <aside className="m-thread-list">
                  {localThreads.map((thread) => {
                    const patient = patientFor(state.patients, thread.patientId);
                    const latest = thread.messages[thread.messages.length - 1];
                    return <button key={thread.id} className={cx("m-thread-choice", selectedThread?.id === thread.id && "active")} onClick={() => { setSelectedThreadId(thread.id); markCareMessageRead(thread.id); }}>
                      <span className="m-row-avatar">{(patient?.name ?? "?").split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>
                      <span className="m-thread-choice-copy"><strong>{patient?.name ?? "Unknown patient"}</strong><small>{thread.subject}</small><span>{latest?.body ?? "No message content"}</span></span>
                      {latest?.sender === "Patient" && !latest.read ? <i className="m-unread-dot" /> : null}
                    </button>;
                  })}
                  {localThreads.length === 0 ? <Empty title="No conversations" copy="Patient messages will appear in this inbox." /> : null}
                </aside>
                <section className="m-conversation">
                  {selectedThread ? <>
                    <header className="m-conversation-head">
                      <div><strong>{patientFor(state.patients, selectedThread.patientId)?.name ?? "Unknown patient"}</strong><small>{patientFor(state.patients, selectedThread.patientId)?.mrn} · {selectedThread.subject}</small></div>
                      <div><Status tone={selectedThread.status === "Resolved" ? "green" : "amber"}>{selectedThread.status}</Status><button className="m-outline-action" onClick={assignThreadToMe}>{selectedThread.assignedTo === CURRENT_STAFF ? "Assigned to you" : "Assign to me"}</button></div>
                    </header>
                    <div className="m-message-history">
                      {selectedThread.messages.map((message) => <article key={message.id} className={cx("m-message", message.sender === "Care team" && "from-team")}><span>{message.sender === "Patient" ? selectedThread.messages[0]?.senderName ?? "Patient" : message.senderName}</span><p>{message.body}</p><small>{formatDateTime(message.sentAt)}{message.sender === "Patient" ? " · Patient message" : ""}</small></article>)}
                    </div>
                    <form className="m-reply-form" onSubmit={sendReply}>
                      <label htmlFor="m-reply">Reply to patient</label>
                      <textarea id="m-reply" rows={3} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Write a clear, non-diagnostic response…" required />
                      <div><span>Responses are sent as the care team. Do not provide unapproved clinical advice.</span><button className="m-primary-action compact" type="submit" disabled={!reply.trim()}>Send reply <Send size={15} /></button></div>
                    </form>
                  </> : <Empty title="Select a conversation" copy="Choose a patient thread to view and respond." />}
                </section>
              </div>
            </>
          ) : null}

          <footer className="m-staff-footer"><span>Med⁺ · Demonstration build</span><span>Fictional records · Browser-local state · Not for clinical use</span></footer>
        </main>
      </div>
      <nav className="m-staff-bottom-nav" aria-label="Institution navigation">
        <button className={cx(view === "queue" && queueFilter !== "Follow-ups" && "active")} onClick={() => { setQueueFilter("All items"); setView("queue"); }}><Inbox /><small>Queue</small></button>
        <button className={cx((view === "patients" || view === "patient") && "active")} onClick={() => setView("patients")}><Users /><small>Patients</small></button>
        <button className={cx(view === "records" && "active")} onClick={() => setView("records")}><FileText /><small>Records</small></button>
        <button className={cx(view === "messages" && "active")} onClick={() => setView("messages")}><MessageSquareText /><small>Messages</small></button>
        <button className={cx(view === "queue" && queueFilter === "Follow-ups" && "active")} onClick={() => { setQueueFilter("Follow-ups"); setView("queue"); }}><CalendarClock /><small>Follow-ups</small></button>
      </nav>
      {toast ? <div className="m-toast" role="status">{toast}</div> : null}
    </div>
  );
}
