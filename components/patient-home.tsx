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

function MedicineCheckIn({ medications, doseStatus, logDose, navigate }: Pick<Props, "medications" | "doseStatus" | "logDose" | "navigate">) {
  const doses = medications.flatMap((medication) => medication.schedule.map((slot) => ({ medication, slot })));
  const checked = doses.filter(({ medication, slot }) => doseStatus(medication.id, slot) === "Taken").length;

  return <section className="home-panel home-medicines" aria-labelledby="home-medicines-title">
    <div className="home-panel-heading">
      <div><span className="home-kicker">A LITTLE AT A TIME</span><h2 id="home-medicines-title">Your medicines today</h2><p>Keep track of the doses in your care plan.</p></div>
      {doses.length > 0 && <span className="home-count">{checked} of {doses.length} taken</span>}
    </div>
    {doses.length ? <div className="home-dose-list">{doses.map(({ medication, slot }) => {
      const status = doseStatus(medication.id, slot);
      return <article className="home-dose" key={`${medication.id}-${slot}`}>
        <span className="home-dose-icon" aria-hidden="true"><Pill size={19} /></span>
        <div className="home-dose-copy"><strong>{medication.name}</strong><span>{medication.displayStrength} · {slot}</span><small>{status ? `Reported ${status.toLowerCase()}` : "Not checked in yet"}</small></div>
        <button className={status === "Taken" ? "home-dose-button is-taken" : "home-dose-button"} onClick={() => logDose(medication.id, slot, "Taken")} aria-label={`${status === "Taken" ? "Reported taken" : "Mark taken"}: ${medication.name}, ${slot}`} disabled={status === "Taken"}><Check size={16} aria-hidden="true" />{status === "Taken" ? "Taken" : "Mark taken"}</button>
      </article>;
    })}</div> : <p className="home-empty">No active medicines have been shared with you yet.</p>}
    <div className="home-panel-footer"><p>Check-ins are self-reported. This demo does not send reminders.</p><button onClick={() => navigate("care")}>View medicine details <ArrowRight size={16} aria-hidden="true" /></button></div>
  </section>;
}

function NextVisit({ appointment, navigate }: { appointment?: Appointment; navigate: Props["navigate"] }) {
  const date = appointment ? new Date(appointment.startsAt) : null;
  return <section className="home-panel home-visit" aria-labelledby="home-visit-title">
    <div className="home-visit-top"><span className="home-kicker">YOUR NEXT VISIT</span><span className="home-visit-icon" aria-hidden="true"><CalendarDays size={20} /></span></div>
    {appointment && date ? <><h2 id="home-visit-title">{date.toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "short" })}</h2><p className="home-visit-time">{date.toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })} · {appointment.status}</p><div className="home-visit-detail"><strong>{appointment.type}</strong><span>{appointment.clinician}</span><span>{appointment.location}</span></div></> : <><h2 id="home-visit-title">Nothing scheduled yet</h2><p className="home-visit-time">Your upcoming visits will appear here.</p></>}
    <button className="home-panel-link" onClick={() => navigate("appointments")}>View appointments <ArrowRight size={16} aria-hidden="true" /></button>
  </section>;
}

export function PatientHome({ patient, medications, nextAppointment, unreadCount, doseStatus, logDose, navigate }: Props) {
  return <div className="patient-home">
    <header className="home-welcome"><div><span className="home-kicker">YOUR SPACE FOR BETTER CARE</span><h1>Good to see you, {patient.name.split(" ")[0]}.</h1><p>Everything you need for your care, right here.</p></div><span className="home-date">{new Date().toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long" })}</span></header>
    <div className="home-layout"><div className="home-main">
      <div className="home-section-heading"><div><span className="home-kicker">YOUR CARE AT A GLANCE</span><h2>Let’s take it day by day.</h2></div></div>
      <MedicineCheckIn medications={medications} doseStatus={doseStatus} logDose={logDose} navigate={navigate} />
      <section className="home-explore" aria-labelledby="home-explore-title"><div className="home-section-heading"><div><span className="home-kicker">HERE WHEN YOU NEED IT</span><h2 id="home-explore-title">More ways to care for you</h2></div></div><div className="home-quick-links">
        <button onClick={() => navigate("routine")}><span className="home-quick-icon" aria-hidden="true"><HeartPulse size={21} /></span><span><strong>Your daily routine</strong><small>Care guidance for every day</small></span><ChevronRight size={19} aria-hidden="true" /></button>
        <button onClick={() => navigate("messages")}><span className="home-quick-icon" aria-hidden="true"><MessageCircle size={21} /></span><span><strong>Messages</strong><small>{unreadCount ? `${unreadCount} unread ${unreadCount === 1 ? "message" : "messages"}` : "Ask a non-urgent question"}</small></span><ChevronRight size={19} aria-hidden="true" /></button>
      </div></section>
    </div><aside className="home-side"><NextVisit appointment={nextAppointment} navigate={navigate} /><section className="home-help"><span className="home-help-icon" aria-hidden="true"><MessageCircle size={20} /></span><div><h2>Questions between visits?</h2><p>Use demo messages to explore how you could connect with your care team.</p><button onClick={() => navigate("messages")}>Open messages <ArrowRight size={16} aria-hidden="true" /></button></div></section></aside></div>
    <p className="home-demo-note">Demo only · Fictional information is stored in this browser. Not for medical use.</p>
  </div>;
}
