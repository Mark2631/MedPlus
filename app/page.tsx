"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight, ArrowUpRight, CalendarDays, FileHeart, HeartPulse,
  MessageSquareText, ShieldCheck, Users,
} from "lucide-react";
import { Brand, DemoNotice } from "@/components/brand";

export default function HomePage() {
  const [role, setRole] = useState<"institution" | "patient" | null>(null);
  const [institution, setInstitution] = useState("Meridian Health Centre");
  return (
    <main className="launch-page">
      <header className="launch-header">
        <Brand />
        <div className="launch-header-right"><span>Connected healthcare workspace</span><span className="launch-status"><i /> Connected care platform</span></div>
      </header>
      <section className="launch-hero">
        <div className="launch-hero-copy">
          <span className="eyebrow">CARE THAT CONTINUES</span>
          <h1>Every visit.<br /><em>One clear next step.</em></h1>
          <p>Bring patient records, appointments, care instructions and follow-up work into one connected experience for healthcare teams and the people they care for.</p>
          <div className="role-entry">
            <span className="eyebrow">GET STARTED</span>
            <h2>How will you use Med⁺?</h2>
            <p>Choose the space that matches your role. Both sides are connected to the same care journey.</p>
            <div className="role-choice-grid">
              <button type="button" className={`role-choice ${role === "institution" ? "role-choice-active" : ""}`} onClick={() => setRole("institution")}>
                <span className="role-choice-icon"><Users size={21}/></span><strong>I'm an institution</strong><small>Manage patients, visits, records and follow-up care</small><i>{role === "institution" ? "Selected" : "Select workspace"}</i>
              </button>
              <button type="button" className={`role-choice ${role === "patient" ? "role-choice-active" : ""}`} onClick={() => setRole("patient")}>
                <span className="role-choice-icon"><HeartPulse size={21}/></span><strong>I'm a patient</strong><small>View your care, records, appointments and messages</small><i>{role === "patient" ? "Selected" : "Select patient app"}</i>
              </button>
            </div>
            {role === "patient" ? <div className="institution-select-panel">
              <label htmlFor="institution-select">Choose your healthcare institution</label>
              <select id="institution-select" value={institution} onChange={(event) => setInstitution(event.target.value)}>
                <option value="Meridian Health Centre">Meridian Health Centre · Meru</option>
              </select>
              <small>One participating institution is available in this preview.</small>
              <Link href="/patient" className="button button-primary button-lg">Continue to patient app <ArrowRight size={17}/></Link>
            </div> : null}
            {role === "institution" ? <div className="institution-select-panel">
              <div><strong>Meridian Health Centre</strong><small>Institution workspace · Meru, Kenya</small></div>
              <Link href="/workspace" className="button button-primary button-lg">Continue to institution workspace <ArrowRight size={17}/></Link>
            </div> : null}
          </div>
          <DemoNotice />
        </div>
        <div className="launch-hero-visual" aria-label="Med plus product overview">
          <div className="launch-window">
            <div className="launch-window-top"><span /><span /><span /><small>Meridian Health Centre</small><i /></div>
            <div className="launch-window-body">
              <div className="launch-window-sidebar"><div className="launch-mini-logo">M+</div><i /><i /><i /><i /><i /><i /></div>
              <div className="launch-window-main">
                <div className="launch-window-title"><span>Overview</span><small>Tuesday · Meridian Health Centre</small></div>
                <div className="launch-mini-metrics"><span><small>Patients</small><strong>128</strong></span><span><small>Appointments</small><strong>14</strong></span><span><small>Follow-ups</small><strong>09</strong></span></div>
                <div className="launch-mini-rows"><div><small>UPCOMING APPOINTMENTS</small><b /><b /><b /><b /></div><div><small>CARE TEAM INBOX</small><b /><b /><b /></div></div>
              </div>
            </div>
          </div>
          <div className="launch-floating-card"><span><HeartPulse size={17} /></span><div><strong>Care, connected</strong><small>Provider and patient in sync</small></div><ShieldCheck size={17} /></div>
        </div>
      </section>
      <section className="launch-portals">
        <div className="launch-section-heading"><div><span className="eyebrow">TWO EXPERIENCES · ONE PLATFORM</span><h2>Choose your workspace</h2><p>Each experience is designed around what its user needs to do.</p></div></div>
        <div className="portal-choice-grid">
          <Link href="/workspace" className="portal-choice-card">
            <div className="portal-choice-icon institution"><Users size={22} /></div>
            <span className="eyebrow">FOR HEALTHCARE TEAMS</span>
            <h3>Institution workspace</h3>
            <p>Manage patient profiles, appointments, clinical encounters, medication reviews, communication and follow-up tasks.</p>
            <div className="portal-feature-list"><span><CalendarDays size={15} /> Appointment coordination</span><span><FileHeart size={15} /> Patient records and encounters</span><span><MessageSquareText size={15} /> Care team inbox</span></div>
            <strong className="portal-open-link">Enter workspace <ArrowRight size={16} /></strong>
          </Link>
          <Link href="/patient" className="portal-choice-card">
            <div className="portal-choice-icon patient"><HeartPulse size={22} /></div>
            <span className="eyebrow">FOR PATIENTS</span>
            <h3>Patient application</h3>
            <p>View released health records, follow care instructions, track medication check-ins, manage appointments and message the care team.</p>
            <div className="portal-feature-list"><span><FileHeart size={15} /> Your health timeline</span><span><HeartPulse size={15} /> Medication check-ins</span><span><MessageSquareText size={15} /> Direct care communication</span></div>
            <strong className="portal-open-link">Enter patient app <ArrowRight size={16} /></strong>
          </Link>
        </div>
      </section>
      <section className="launch-principles">
        <div><span className="eyebrow">THE MED+ PRINCIPLE</span><h2>Care does not stop<br />at the clinic door.</h2></div>
        <div className="launch-principle-copy"><p>Med+ keeps the patient journey organised across visits. Healthcare teams maintain attributable records and follow-up actions. Patients can access the information released to them and stay connected to their care team.</p><span><ShieldCheck size={16} /> Designed around professional accountability and patient access.</span></div>
      </section>
      <footer className="launch-footer"><Brand compact /><span>Med+ · Patient continuity platform</span><span>Illustrative sample records are used in this environment.</span></footer>
    </main>
  );
}
