import { ArrowRight, CalendarDays, Check, ChevronRight, HeartPulse, MessageCircle, Pill } from "lucide-react";
import type { Appointment, DoseStatus, Medication, Patient } from "@/lib/demo-data";

type Destination = "care" | "routine" | "appointments" | "messages";

type Props = {
  patient: Patient;
  medications: Medication[];
  nextAppointment?: Appointment;
  unreadCount: number;
  doseStatus: (medicationId: string, slot: string) => DoseStatus | undefined;
  logDose: (medicationId: string, slot: string, status: DoseStatus) => void;
  navigate: (destination: Destination) => void;
};

export function PatientHome({ patient, medications, nextAppointment, unreadCount, doseStatus, logDose, navigate }: Props) {
  const doses = medications.flatMap((medication) => medication.schedule.map((slot) => ({ medication, slot })));
  const checked = doses.filter(({ medication, slot }) => doseStatus(medication.id, slot) === "Taken").length;
  return <div className="patient-today">
    <div className="today-greeting"><div><span className="today-eyebrow">YOUR CARE, EVERY DAY</span><h1>Hi, {patient.name.split(" ")[0]}.</h1><p>Let’s take care of you, together.</p></div><span className="today-date">{new Date().toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long" })}</span></div>
    <div className="today-layout"><div className="today-main">
      <section className="today-card today-medicines"><div className="today-card-header"><div><span className="today-eyebrow">YOUR DAILY CHECK-IN</span><h2>Today’s medicines</h2><p>Your care plan, one step at a time.</p></div><span className="today-progress">{checked} / {doses.length} taken</span></div>
        {doses.length ? <div className="today-dose-list">{doses.map(({ medication, slot }) => { const status = doseStatus(medication.id, slot); return <article className="today-dose" key={`${medication.id}-${slot}`}><span className="today-dose-icon"><Pill size={19} /></span><div className="today-dose-copy"><strong>{medication.name}</strong><span>{slot} · {status ? `Reported ${status.toLowerCase()}` : "Not checked in"}</span></div><button className={status === "Taken" ? "today-taken is-done" : "today-taken"} onClick={() => logDose(medication.id, slot, "Taken")} aria-label={`Mark ${medication.name}, ${slot}, taken`}><Check size={16} /> {status === "Taken" ? "Taken" : "Mark taken"}</button></article>; })}</div> : <p className="today-empty">No active medicines have been shared with you yet.</p>}
        <div className="today-card-footer"><span>Check-ins are self-reported. Reminders are not active in this demo.</span><button onClick={() => navigate("care")}>Medicine details <ArrowRight size={15} /></button></div>
      </section>
      <section className="today-section"><div className="today-section-heading"><div><span className="today-eyebrow">HERE FOR YOU</span><h2>Your care, made simple</h2></div></div><div className="today-actions"><button onClick={() => navigate("appointments")}><span className="today-action-icon"><CalendarDays size={20} /></span><span><strong>Book a visit</strong><small>Request an appointment</small></span><ChevronRight size={18} /></button><button onClick={() => navigate("messages")}><span className="today-action-icon"><MessageCircle size={20} /></span><span><strong>Talk to your team</strong><small>Ask a non-urgent question{unreadCount ? ` · ${unreadCount} unread` : ""}</small></span><ChevronRight size={18} /></button><button onClick={() => navigate("routine")}><span className="today-action-icon"><HeartPulse size={20} /></span><span><strong>My daily routine</strong><small>Guidance from your care team</small></span><ChevronRight size={18} /></button></div></section>
    </div><aside className="today-side"><section className="today-card today-visit"><span className="today-eyebrow">COMING UP</span><h2>Your next visit</h2>{nextAppointment ? <><div className="today-visit-date"><CalendarDays size={20} /><strong>{new Date(nextAppointment.startsAt).toLocaleDateString("en-KE", { weekday: "short", day: "numeric", month: "short" })}</strong><span>{new Date(nextAppointment.startsAt).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })}</span></div><p>{nextAppointment.type} with {nextAppointment.clinician}</p><small>{nextAppointment.location} · {nextAppointment.status}</small></> : <p>No upcoming visits yet.</p>}<button className="today-text-link" onClick={() => navigate("appointments")}>View appointments <ArrowRight size={15} /></button></section><section className="today-support"><span className="today-support-icon"><MessageCircle size={20} /></span><div><h2>Care doesn’t stop here.</h2><p>Your team is here for the questions that come up between visits.</p><button onClick={() => navigate("messages")}>Message your care team <ArrowRight size={15} /></button></div></section></aside></div>
    <p className="today-demo-note">Demo only · Fictional information, stored in this browser. Not for medical use.</p>
  </div>;
}
