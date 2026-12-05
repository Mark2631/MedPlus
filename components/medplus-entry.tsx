"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, FileText, HeartPulse, MessageCircle, ShieldCheck, Stethoscope } from "lucide-react";
import { Brand } from "@/components/brand";

type Role = "institution" | "patient" | null;

export function MedplusEntry() {
  const [role, setRole] = useState<Role>(null);

  return (
    <main className="m-entry">
      <header className="m-entry-header">
        <Brand />
        <span className="m-entry-environment"><span /> Interactive demo</span>
      </header>

      <div className="m-entry-layout">
        <section className="m-entry-intro">
          <span className="m-entry-eyebrow"><span /> CARE, CONNECTED</span>
          <h1>Healthcare doesn&apos;t end at the <em>hospital door.</em></h1>
          <p className="m-entry-lede">A more connected way for patients and care teams to stay informed, keep in touch, and move forward together.</p>

          <div className="m-connection-card" aria-label="The connected care journey">
            <div className="m-connection-top"><span>THE CARE CONNECTION</span><span>BETTER TOGETHER</span></div>
            <div className="m-connection-people">
              <div><span className="m-connection-icon"><Stethoscope size={22} /></span><strong>Care team</strong><small>Document &amp; share</small></div>
              <span className="m-connection-line"><span><ArrowRight size={16} /></span></span>
              <div><span className="m-connection-icon"><HeartPulse size={22} /></span><strong>Patient</strong><small>Understand &amp; follow up</small></div>
            </div>
            <div className="m-connection-footer"><span><FileText size={15} /> Shared information</span><span><MessageCircle size={15} /> Ongoing conversation</span></div>
          </div>
          <p className="m-entry-caption">A little more clarity. A lot more continuity.</p>
        </section>

        <section className="m-entry-panel" aria-labelledby="m-entry-title">
          <div className="m-entry-panel-head">
            <span className="m-overline">WELCOME TO MED+</span>
            <span className="m-demo-mark">DEMO MODE</span>
          </div>
          <h2 id="m-entry-title">Care starts here.</h2>
          <p className="m-entry-panel-copy">Choose a perspective to explore how Med+ keeps care connected.</p>

          <div className="m-role-options">
            <button type="button" className={"m-role-option " + (role === "patient" ? "is-active" : "")} onClick={() => setRole("patient")} aria-pressed={role === "patient"}>
              <span className="m-role-icon patient"><HeartPulse size={22} /></span>
              <span><strong>I&apos;m a patient</strong><small>My records, care and conversations</small></span>
              <ArrowRight className="m-role-arrow" size={18} />
            </button>
            <button type="button" className={"m-role-option " + (role === "institution" ? "is-active" : "")} onClick={() => setRole("institution")} aria-pressed={role === "institution"}>
              <span className="m-role-icon"><Building2 size={22} /></span>
              <span><strong>I&apos;m a care provider</strong><small>Patients, records and follow-ups</small></span>
              <ArrowRight className="m-role-arrow" size={18} />
            </button>
          </div>

          {role ? (
            <div className="m-entry-selection">
              <div className="m-selection-institution">
                <span className="m-selection-icon">{role === "patient" ? <HeartPulse size={18} /> : <Stethoscope size={18} />}</span>
                <span><strong>{role === "patient" ? "Amina Example" : "Meridian Health Centre"}</strong><small>{role === "patient" ? "Demo patient · Meridian Health Centre" : "Demo institution · Meru, Kenya"}</small></span>
              </div>
              <Link className="m-primary-action" href={role === "patient" ? "/patient" : "/workspace"}>
                {role === "patient" ? "Explore patient space" : "Explore institution workspace"} <ArrowRight size={17} />
              </Link>
            </div>
          ) : <p className="m-entry-help">No account needed to explore the demo.</p>}

          <div className="m-entry-disclaimer"><ShieldCheck size={18} /><span><strong>A safe space to explore</strong>All records are fictional and saved in this browser. Do not enter real patient information.</span></div>
        </section>
      </div>

      <footer className="m-entry-footer">
        <span>Med+ · Care that stays connected</span>
        <span>Prototype · Not for clinical use</span>
      </footer>
    </main>
  );
}
