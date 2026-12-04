"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Building2, HeartPulse, MapPin, ShieldCheck, Users } from "lucide-react";
import { Brand, DemoNotice } from "@/components/brand";

export default function HomePage() {
  const [role, setRole] = useState<"institution" | "patient" | null>(null);
  const [institution, setInstitution] = useState("Meridian Health Centre");

  return (
    <main className="medplus-entry">
      <header className="medplus-entry-header">
        <Brand />
        <span className="entry-demo-pill"><i /> Demo environment</span>
      </header>

      <section className="medplus-entry-content">
        <div className="entry-intro">
          <span className="entry-kicker">CONNECTED CARE</span>
          <h1>Good care continues<br/><em>between visits.</em></h1>
          <p>Choose how you want to use Med⁺. The patient and institution spaces share one connected care journey.</p>
        </div>

        <div className="entry-panel">
          <div className="entry-panel-heading">
            <div><span className="entry-kicker">GET STARTED</span><h2>Continue as</h2></div>
            <span className="entry-step">01 <i>/</i> 01</span>
          </div>
          <div className="entry-role-list">
            <button type="button" className={`entry-role ${role === "institution" ? "is-selected" : ""}`} onClick={() => setRole("institution")} aria-pressed={role === "institution"}>
              <span className="entry-role-icon"><Building2 size={21}/></span>
              <span className="entry-role-copy"><strong>Healthcare institution</strong><small>Manage patients, visits, records and follow-up care</small></span>
              <span className="entry-role-radio">{role === "institution" ? <i/> : null}</span>
            </button>
            <button type="button" className={`entry-role ${role === "patient" ? "is-selected" : ""}`} onClick={() => setRole("patient")} aria-pressed={role === "patient"}>
              <span className="entry-role-icon patient"><HeartPulse size={21}/></span>
              <span className="entry-role-copy"><strong>Patient</strong><small>View your health information and stay in touch with your care team</small></span>
              <span className="entry-role-radio">{role === "patient" ? <i/> : null}</span>
            </button>
          </div>

          {role === "patient" ? <div className="entry-continue-panel">
            <label htmlFor="institution-select">Your healthcare institution</label>
            <div className="entry-select-wrap"><Building2 size={17}/><select id="institution-select" value={institution} onChange={(event) => setInstitution(event.target.value)}><option value="Meridian Health Centre">Meridian Health Centre · Meru</option></select></div>
            <small><MapPin size={13}/> Meru, Kenya · Demo institution</small>
            <Link href="/patient" className="entry-continue">Open patient app <ArrowRight size={17}/></Link>
          </div> : null}
          {role === "institution" ? <div className="entry-continue-panel">
            <div className="entry-institution"><span className="entry-institution-icon"><Building2 size={18}/></span><span><strong>Meridian Health Centre</strong><small>Meru, Kenya · Demo workspace</small></span></div>
            <Link href="/workspace" className="entry-continue">Open institution workspace <ArrowRight size={17}/></Link>
          </div> : null}
          {!role ? <p className="entry-hint">Select a workspace to continue. No account or password is needed in this demo.</p> : null}
        </div>

        <div className="entry-trust-row"><span><ShieldCheck size={15}/> Fictional sample records</span><span>No account creation</span><span>Shared demo environment</span></div>
      </section>

      <footer className="medplus-entry-footer"><Brand compact/><span>Care that continues beyond the visit.</span><DemoNotice/></footer>
    </main>
  );
}
