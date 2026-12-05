"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowRight, CalendarDays, Check, ChevronRight, Clock3, FileText,
  HeartPulse, Home, MessageCircle, MessageSquareText, Pill, Send, ShieldCheck,
} from "lucide-react";
import {
  DEMO_INSTITUTION,
  type Appointment,
  type DoseStatus,
  type MessageThread,
  type Patient,
} from "@/lib/demo-data";
import { makeDemoId, useDemoStore } from "@/lib/demo-store";
import { Brand } from "@/components/brand";

type PatientTab = "home" | "records" | "care" | "appointments" | "messages";
const PORTAL_PATIENT_ID = "pat-amina";
const patientTabs: Array<{ key: PatientTab; label: string; icon: typeof Home }> = [
  { key: "home", label: "Home", icon: Home },
  { key: "records", label: "Records", icon: FileText },
  { key: "care", label: "My care", icon: HeartPulse },
  { key: "appointments", label: "Visits", icon: CalendarDays },
  { key: "messages", label: "Messages", icon: MessageSquareText },
];
const cx = (...values: Array<string | false | null | undefined>) => values.filter(Boolean).join(" ");
const formatDate = (value: string, options: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-KE", options);
};
const formatTime = (value: string) => new Date(value).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" });
const patientFor = (patients: Patient[], id: string) => patients.find((patient) => patient.id === id);

function PatientStatus({ children, tone = "neutral" }: { children: string; tone?: "neutral" | "green" | "amber" | "blue" }) {
  return <span className={"m-patient-status " + tone}><i />{children}</span>;
}

export function MedplusPatient() {
  const { state, update, ready } = useDemoStore();
  const [tab, setTab] = useState<PatientTab>("home");
  const [selectedThreadId, setSelectedThreadId] = useState("thread-1");
  const [message, setMessage] = useState("");
  const [toast, setToast] = useState("");

  const patient = patientFor(state.patients, PORTAL_PATIENT_ID) ?? state.patients[0];
  const localEncounters = state.encounters
    .filter((encounter) => encounter.patientId === patient.id && encounter.institution === DEMO_INSTITUTION.name && encounter.releasedToPatient)
    .sort((a, b) => b.date.localeCompare(a.date));
  const medications = state.medications.filter((medication) => medication.patientId === patient.id && medication.status === "Active" && medication.releasedToPatient);
  const instructions = state.careInstructions.filter((instruction) => instruction.patientId === patient.id && instruction.releasedToPatient);
  const appointments = state.appointments
    .filter((appointment) => appointment.patientId === patient.id)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const upcoming = appointments.filter((appointment) => !["Completed", "Cancelled", "No-show"].includes(appointment.status) && new Date(appointment.startsAt).getTime() >= Date.now() - 86400000);
  const threads = state.threads.filter((thread) => thread.patientId === patient.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const selectedThread = threads.find((thread) => thread.id === selectedThreadId) ?? threads[0];
  const unreadCount = threads.reduce((count, thread) => count + thread.messages.filter((item) => item.sender === "Care team" && !item.read).length, 0);
  const nextAppointment = upcoming[0];

  const notify = (text: string) => {
    setToast(text);
    window.setTimeout(() => setToast(""), 2300);
  };

  const doseLogFor = (medicationId: string, slot: string) => {
    const today = new Date();
    return state.doseLogs.find((log) => {
      if (log.patientId !== patient.id || log.medicationId !== medicationId) return false;
      const scheduled = new Date(log.scheduledFor);
      return scheduled.toDateString() === today.toDateString()
        && (slot.toLowerCase().includes("even") ? scheduled.getHours() >= 12 : scheduled.getHours() < 12);
    });
  };

  const logDose = (medicationId: string, slot: string, status: DoseStatus) => {
    const scheduled = new Date();
    scheduled.setHours(slot.toLowerCase().includes("even") ? 20 : 8, 0, 0, 0);
    update((current) => {
      const existing = current.doseLogs.find((log) => {
        if (log.medicationId !== medicationId || log.patientId !== patient.id) return false;
        const logDate = new Date(log.scheduledFor);
        return logDate.toDateString() === scheduled.toDateString()
          && (slot.toLowerCase().includes("even") ? logDate.getHours() >= 12 : logDate.getHours() < 12);
      });
      const doseLogs = existing
        ? current.doseLogs.map((log) => log.id === existing.id ? { ...log, status, loggedAt: new Date().toISOString(), note: "Patient-reported entry." } : log)
        : [...current.doseLogs, {
            id: makeDemoId("dose"),
            medicationId,
            patientId: patient.id,
            scheduledFor: scheduled.toISOString(),
            status,
            loggedAt: new Date().toISOString(),
            note: "Patient-reported entry.",
          }];

      if (status !== "Missed") return { ...current, doseLogs };

      const openReview = current.followUps.some((task) =>
        task.patientId === patient.id
        && task.title === "Review patient-reported medication concern"
        && task.status !== "Completed",
      );
      const followUps = openReview ? current.followUps : [...current.followUps, {
        id: makeDemoId("task"),
        patientId: patient.id,
        encounterId: current.medications.find((item) => item.id === medicationId)?.encounterId,
        title: "Review patient-reported medication concern",
        description: "A patient has reported a missed medication check-in. A care professional should review the context and decide whether follow-up is required.",
        owner: "Care team",
        dueDate: new Date().toLocaleDateString("en-CA"),
        priority: "Routine" as const,
        status: "Open" as const,
        patientVisible: false,
      }];
      const nextMedications = current.medications.map((item) => item.id === medicationId ? { ...item, reviewStatus: "Review requested" as const } : item);
      return { ...current, doseLogs, followUps, medications: nextMedications };
    });
    notify(status === "Missed" ? "Your report was saved and routed for care-team review." : "Your self-reported check-in was saved.");
  };

  const sendMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = message.trim();
    if (!body) return;

    update((current) => {
      const openThread = current.threads.find((thread) => thread.patientId === patient.id && thread.status !== "Resolved");
      if (openThread) {
        return {
          ...current,
          threads: current.threads.map((thread) => thread.id === openThread.id ? {
            ...thread,
            status: "Open",
            updatedAt: new Date().toISOString(),
            messages: [...thread.messages, {
              id: makeDemoId("msg"),
              sender: "Patient",
              senderName: patient.name,
              body,
              sentAt: new Date().toISOString(),
              read: false,
            }],
          } : thread),
        };
      }

      const nextThread: MessageThread = {
        id: makeDemoId("thread"),
        patientId: patient.id,
        subject: "Question from patient",
        category: "Other",
        status: "Open",
        assignedTo: "Care team",
        updatedAt: new Date().toISOString(),
        messages: [{
          id: makeDemoId("msg"),
          sender: "Patient",
          senderName: patient.name,
          body,
          sentAt: new Date().toISOString(),
          read: false,
        }],
      };
      return { ...current, threads: [nextThread, ...current.threads] };
    });

    setMessage("");
    setTab("messages");
    notify("Your message was sent to the care team.");
  };

  const markThreadRead = (threadId: string) => {
    setSelectedThreadId(threadId);
    update((current) => ({
      ...current,
      threads: current.threads.map((thread) => thread.id === threadId ? {
        ...thread,
        messages: thread.messages.map((item) => item.sender === "Care team" ? { ...item, read: true } : item),
      } : thread),
    }));
  };

  if (!ready || !patient) return <div className="m-loading"><Brand /><span>Loading your demonstration app…</span></div>;

  return (
    <div className="m-patient-shell">
      <header className="m-patient-header">
        <div className="m-patient-header-inner">
          <Brand href="/" />
          <div className="m-patient-header-right">
            <span className="m-patient-facility">{DEMO_INSTITUTION.name}<small>Meru, Kenya</small></span>
            <span className="m-patient-avatar">{patient.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>
          </div>
        </div>
      </header>

      <main className="m-patient-content">
        <div className="m-patient-context"><span><i /> DEMO PATIENT SPACE</span><span>Linked to {DEMO_INSTITUTION.shortName}</span></div>

        {tab === "home" ? (
          <>
            <div className="m-patient-welcome">
              <div><span className="m-overline">YOUR CARE, IN ONE PLACE</span><h1>Hello, {patient.name.split(" ")[0]}</h1><p>Here is what is happening with your care.</p></div>
              <span className="m-patient-date">{new Date().toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long" })}</span>
            </div>

            <section className="m-patient-quick-grid" aria-label="Your health categories">
              <button className="m-patient-category-card" onClick={() => setTab("records")}><span className="m-category-icon"><FileText size={20} /></span><span className="m-category-copy"><strong>Health records</strong><small>Released visit summaries and medical history.</small><em>{localEncounters.length} records</em></span><ArrowRight className="m-category-arrow" size={17} /></button>
              <button className="m-patient-category-card" onClick={() => setTab("care")}><span className="m-category-icon"><HeartPulse size={20} /></span><span className="m-category-copy"><strong>My care</strong><small>Medication instructions and care-plan updates.</small><em>{medications.length} active medications</em></span><ArrowRight className="m-category-arrow" size={17} /></button>
              <button className="m-patient-category-card" onClick={() => setTab("appointments")}><span className="m-category-icon"><CalendarDays size={20} /></span><span className="m-category-copy"><strong>Appointments</strong><small>Upcoming visits, schedules and visit history.</small><em>{upcoming.length} upcoming</em></span><ArrowRight className="m-category-arrow" size={17} /></button>
              <button className="m-patient-category-card" onClick={() => setTab("messages")}><span className="m-category-icon"><MessageSquareText size={20} /></span><span className="m-category-copy"><strong>Care team messages</strong><small>Questions and updates from your institution.</small><em>{unreadCount ? unreadCount + " unread" : "Your inbox"}</em></span><ArrowRight className="m-category-arrow" size={17} /></button>
            </section>

            <section className="m-patient-section">
              <div className="m-patient-section-title"><div><span className="m-overline">NEXT VISIT</span><h2>Appointment</h2></div><button onClick={() => setTab("appointments")}>All visits <ArrowRight size={14} /></button></div>
              {nextAppointment ? <div className="m-next-visit">
                <div className="m-visit-date"><strong>{new Date(nextAppointment.startsAt).toLocaleDateString("en-KE", { day: "2-digit" })}</strong><span>{new Date(nextAppointment.startsAt).toLocaleDateString("en-KE", { month: "short" })}</span></div>
                <div className="m-visit-detail"><strong>{nextAppointment.type}</strong><span>{nextAppointment.department} · {nextAppointment.clinician}</span><small>{formatTime(nextAppointment.startsAt)} · {nextAppointment.location}</small></div>
                <PatientStatus tone={nextAppointment.status === "Confirmed" ? "green" : "amber"}>{nextAppointment.status}</PatientStatus>
              </div> : <p className="m-patient-empty-inline">There are no upcoming appointments in this demo profile.</p>}
            </section>

            <section className="m-patient-section">
              <div className="m-patient-section-title"><div><span className="m-overline">RELEASED BY YOUR CARE TEAM</span><h2>Medication instructions</h2></div><button onClick={() => setTab("care")}>View care <ArrowRight size={14} /></button></div>
              {medications.length ? <div className="m-medication-list">{medications.slice(0, 2).map((medication) => (
                <article className="m-medication-row" key={medication.id}>
                  <span className="m-medication-icon"><Pill size={18} /></span>
                  <div className="m-medication-copy"><strong>{medication.name}</strong><span>{medication.displayStrength}</span><p>{medication.directions}</p><small>Prescribed by {medication.prescriber} · {medication.frequency || "Schedule recorded by clinician"}</small></div>
                  <span className="m-release-label"><ShieldCheck size={13} /> Released</span>
                  <div className="m-dose-actions">{medication.schedule.map((slot) => <div key={slot}><span>{slot}</span><button onClick={() => logDose(medication.id, slot, "Taken")} className={doseLogFor(medication.id, slot)?.status === "Taken" ? "done" : ""} aria-label={"Report " + slot + " dose taken"}><Check size={14} /> Taken</button><button onClick={() => logDose(medication.id, slot, "Missed")} className={doseLogFor(medication.id, slot)?.status === "Missed" ? "missed" : ""}>Missed</button></div>)}</div>
                  <small className="m-reported-note">Medication check-ins are reported by you; they do not verify ingestion.</small>
                </article>
              ))}</div> : <p className="m-patient-empty-inline">No active medication instructions have been released to this profile.</p>}
            </section>

            <section className="m-patient-section">
              <div className="m-patient-section-title"><div><span className="m-overline">CARE TEAM COMMUNICATION</span><h2>Recent messages</h2></div><button onClick={() => setTab("messages")}>Open inbox <ArrowRight size={14} /></button></div>
              {threads.length ? threads.slice(0, 2).map((thread) => {
                const latest = thread.messages[thread.messages.length - 1];
                return <button className="m-home-message" key={thread.id} onClick={() => { setSelectedThreadId(thread.id); setTab("messages"); }}><span className="m-message-mark"><MessageCircle size={17} /></span><span><strong>{thread.subject}</strong><small>{latest?.body}</small></span><span className="m-message-time">{latest ? formatDate(latest.sentAt, { day: "numeric", month: "short" }) : ""}<ChevronRight size={15} /></span></button>;
              }) : <p className="m-patient-empty-inline">Messages from your care team will appear here.</p>}
            </section>

            <div className="m-patient-info-strip"><ShieldCheck size={16} /><span>Your care information is shown only after it is released by {DEMO_INSTITUTION.name}.</span></div>
          </>
        ) : null}

        {tab === "records" ? (
          <>
            <div className="m-patient-page-heading"><span className="m-overline">YOUR HEALTH INFORMATION</span><h1>Health records</h1><p>Only records released to you by {DEMO_INSTITUTION.name} appear here.</p></div>
            <div className="m-release-summary"><span><strong>{localEncounters.length}</strong><small>Released encounters</small></span><span><strong>{medications.length}</strong><small>Prescription records</small></span><span><strong>{instructions.length}</strong><small>Care instructions</small></span></div>
            <section className="m-patient-section">
              <div className="m-patient-section-title"><div><span className="m-overline">CHRONOLOGICAL VIEW</span><h2>Visit history</h2></div></div>
              <div className="m-patient-timeline">
                {localEncounters.map((encounter) => <article key={encounter.id} className="m-patient-timeline-item">
                  <div className="m-patient-timeline-date">{formatDate(encounter.date, { day: "numeric", month: "short" })}</div>
                  <span className="m-patient-timeline-marker" />
                  <div className="m-patient-timeline-copy"><div><strong>{encounter.type}</strong><PatientStatus tone="green">Released to you</PatientStatus></div><span>{encounter.department} · {encounter.clinician}</span><p>{encounter.summary}</p><details><summary>View released details</summary><div className="m-release-note"><ShieldCheck size={13} /><span>Only the visit summary approved for patient release is shown here.</span></div></details></div>
                </article>)}
                {!localEncounters.length ? <p className="m-patient-empty-inline">No records have been released to you yet.</p> : null}
              </div>
            </section>
            <section className="m-patient-section">
              <div className="m-patient-section-title"><div><span className="m-overline">PRESCRIBED BY YOUR CARE TEAM</span><h2>Medication records</h2></div></div>
              {medications.map((medication) => <div className="m-record-medication" key={medication.id}><strong>{medication.name}</strong><span>{medication.displayStrength}</span><p>{medication.directions}</p><small>Prescriber: {medication.prescriber} · Dispensing status: {medication.pharmacyStatus}</small></div>)}
              {!medications.length ? <p className="m-patient-empty-inline">No prescription records have been released to this profile.</p> : null}
            </section>
          </>
        ) : null}

        {tab === "care" ? (
          <>
            <div className="m-patient-page-heading"><span className="m-overline">YOUR CARE PLAN</span><h1>My care</h1><p>Use this space to review and report against instructions provided by your care team.</p></div>
            <div className="m-patient-info-strip"><ShieldCheck size={16} /><span>Med⁺ does not change prescriptions or provide independent medical advice. Contact your care team if an instruction is unclear.</span></div>
            <section className="m-patient-section">
              <div className="m-patient-section-title"><div><span className="m-overline">PATIENT-REPORTED CHECK-INS</span><h2>Medication log</h2></div></div>
              {medications.map((medication) => <article className="m-care-medication" key={medication.id}>
                <div className="m-care-medication-heading"><span className="m-medication-icon"><Pill size={18} /></span><span><strong>{medication.name}</strong><small>{medication.displayStrength} · {medication.frequency || "Schedule on file"}</small></span><PatientStatus tone="green">Active</PatientStatus></div>
                <p>{medication.directions}</p>
                <div className="m-care-dose-list">{medication.schedule.map((slot) => {
                  const log = doseLogFor(medication.id, slot);
                  return <div key={slot}><span><strong>{slot}</strong><small>{log ? "Reported by you · " + log.status : "No check-in recorded"}</small></span><div><button className={log?.status === "Taken" ? "done" : ""} onClick={() => logDose(medication.id, slot, "Taken")}><Check size={13} /> Taken</button><button className={log?.status === "Missed" ? "missed" : ""} onClick={() => logDose(medication.id, slot, "Missed")}>Missed</button><button className={log?.status === "Skipped" ? "done" : ""} onClick={() => logDose(medication.id, slot, "Skipped")}>Skipped</button></div></div>;
                })}</div>
                <small className="m-reported-note">Each log entry is self-reported. It is not proof that medication was taken.</small>
              </article>)}
              {!medications.length ? <p className="m-patient-empty-inline">Your care team has not released an active medication plan.</p> : null}
            </section>
            <section className="m-patient-section">
              <div className="m-patient-section-title"><div><span className="m-overline">APPROVED INFORMATION</span><h2>Care instructions</h2></div></div>
              {instructions.map((instruction) => <article className="m-instruction-row" key={instruction.id}><span>{instruction.category}</span><strong>{instruction.title}</strong><p>{instruction.content}</p><small>{instruction.author} · {formatDate(instruction.createdAt)}</small></article>)}
              {!instructions.length ? <p className="m-patient-empty-inline">No additional instructions have been released to you.</p> : null}
            </section>
          </>
        ) : null}

        {tab === "appointments" ? (
          <>
            <div className="m-patient-page-heading"><span className="m-overline">YOUR VISITS</span><h1>Appointments</h1><p>Appointments scheduled by your healthcare institution.</p></div>
            <section className="m-patient-section">
              <div className="m-patient-section-title"><div><span className="m-overline">UPCOMING</span><h2>Next visits</h2></div></div>
              {upcoming.map((appointment) => <PatientAppointment key={appointment.id} appointment={appointment} />)}
              {!upcoming.length ? <p className="m-patient-empty-inline">No upcoming appointments are listed.</p> : null}
            </section>
            <section className="m-patient-section">
              <div className="m-patient-section-title"><div><span className="m-overline">HISTORY</span><h2>Previous visits</h2></div></div>
              {appointments.filter((item) => ["Completed", "Cancelled", "No-show"].includes(item.status)).map((appointment) => <PatientAppointment key={appointment.id} appointment={appointment} />)}
            </section>
            <div className="m-patient-info-strip"><CalendarDays size={16} /><span>To ask about changing an appointment, send a message to your institution. Appointment requests are handled by staff.</span><button onClick={() => setTab("messages")}>Message care team <ArrowRight size={14} /></button></div>
          </>
        ) : null}

        {tab === "messages" ? (
          <>
            <div className="m-patient-page-heading"><span className="m-overline">YOUR CARE TEAM</span><h1>Messages</h1><p>Send non-emergency questions to {DEMO_INSTITUTION.name}.</p></div>
            <div className="m-patient-inbox">
              <aside className="m-patient-thread-list">
                {threads.map((thread) => {
                  const latest = thread.messages[thread.messages.length - 1];
                  return <button key={thread.id} className={cx(selectedThread?.id === thread.id && "active")} onClick={() => markThreadRead(thread.id)}><span className="m-message-mark"><MessageCircle size={16} /></span><span><strong>{thread.subject}</strong><small>{latest?.body}</small></span><i>{formatDate(thread.updatedAt, { day: "numeric", month: "short" })}</i></button>;
                })}
                {!threads.length ? <p className="m-patient-empty-inline">No conversations yet. Send a question below to start one.</p> : null}
              </aside>
              <section className="m-patient-conversation">
                {selectedThread ? <>
                  <div className="m-patient-conversation-head"><span><strong>{DEMO_INSTITUTION.name}</strong><small>{selectedThread.subject}</small></span><PatientStatus tone={selectedThread.status === "Waiting for patient" ? "blue" : "amber"}>{selectedThread.status}</PatientStatus></div>
                  <div className="m-patient-chat-history">
                    {selectedThread.messages.map((item) => <article key={item.id} className={cx("m-chat-message", item.sender === "Patient" && "own")}><span>{item.sender === "Patient" ? "You" : item.senderName}</span><p>{item.body}</p><small>{formatDate(item.sentAt, { day: "numeric", month: "short" })} · {formatTime(item.sentAt)}</small></article>)}
                  </div>
                </> : <p className="m-patient-empty-inline">Start a conversation with your institution.</p>}
                <form className="m-patient-composer" onSubmit={sendMessage}>
                  <label htmlFor="m-patient-message">New message</label>
                  <textarea id="m-patient-message" rows={3} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Write a non-emergency question…" required />
                  <div><span>Do not use messages for urgent symptoms or emergencies.</span><button className="m-primary-action compact" type="submit" disabled={!message.trim()}>Send message <Send size={14} /></button></div>
                </form>
              </section>
            </div>
          </>
        ) : null}

        <footer className="m-patient-footer"><span>Med⁺ · Patient demonstration</span><span>Fictional information · Not a live medical record</span></footer>
      </main>

      <nav className="m-patient-bottom-nav" aria-label="Patient app navigation">
        {patientTabs.map((item) => {
          const Icon = item.icon;
          return <button key={item.key} className={tab === item.key ? "active" : ""} onClick={() => setTab(item.key)} aria-current={tab === item.key ? "page" : undefined}><span className="m-bottom-icon"><Icon size={19} /></span><small>{item.label}</small>{item.key === "messages" && unreadCount > 0 ? <i className="m-bottom-unread" /> : null}</button>;
        })}
      </nav>
      {toast ? <div className="m-toast" role="status">{toast}</div> : null}
    </div>
  );
}

function PatientAppointment({ appointment }: { appointment: Appointment }) {
  const tone = appointment.status === "Confirmed" ? "green" : appointment.status === "Requested" ? "amber" : "neutral";
  return <article className="m-patient-appointment"><div className="m-visit-date"><strong>{new Date(appointment.startsAt).toLocaleDateString("en-KE", { day: "2-digit" })}</strong><span>{new Date(appointment.startsAt).toLocaleDateString("en-KE", { month: "short" })}</span></div><div><strong>{appointment.type}</strong><span>{appointment.department} · {appointment.clinician}</span><small>{formatDate(appointment.startsAt)} · {formatTime(appointment.startsAt)} · {appointment.location}</small><p>{appointment.reason}</p></div><PatientStatus tone={tone}>{appointment.status}</PatientStatus></article>;
}
