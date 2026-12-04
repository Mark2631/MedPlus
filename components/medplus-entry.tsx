"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, HeartPulse, MapPin, ShieldCheck, Stethoscope } from "lucide-react";
import { Brand } from "@/components/brand";

type Role = "institution" | "patient" | null;

export function MedplusEntry() {
  const [role, setRole] = useState<Role>(null);
  const [institution, setInstitution] = useState("meridian");
  const [patient, setPatient] = useState("amina");

  return (
    <main className="m-entry">
      <header className="m-entry-header">
        <Brand />
        <span className="m-entry-environment"><span /> Demonstration environment</span>
      </header>

      <div className="m-entry-layout">
        <section className="m-entry-intro">
          <span className="m-overline">CONNECTED CARE · MERU, KENYA</span>
          <h1>Care continues<br /><em>between visits.</em></h1>
          <p className="m-entry-lede">Med⁺ keeps patients and care teams connected around the next action — a record to release, a question to answer, or a follow-up to complete.</p>

          <div className="m-entry-principles">
            <div><span className="m-step-number">01</span><p><strong>One shared care journey</strong><small>Institution and patient views use the same demonstration records.</small></p></div>
            <div><span className="m-step-number">02</span><p><strong>Information released with intent</strong><small>Only institution-approved information appears in the patient view.</small></p></div>
            <div><span className="m-step-number">03</span><p><strong>Coordination, not diagnosis</strong><small>Med⁺ organises actions and communication. Clinical decisions stay with professionals.</small></p></div>
          </div>
        </section>

        <section className="m-entry-panel" aria-labelledby="m-entry-title">
          <div className="m-entry-panel-head">
            <span className="m-overline">OPEN A WORKSPACE</span>
            <span className="m-demo-mark">SAMPLE DATA</span>
          </div>
          <h2 id="m-entry-title">How will you use Med⁺?</h2>
          <p className="m-entry-panel-copy">Choose a view to explore the connected care workflow.</p>

          <div className="m-role-options">
            <button type="button" className={"m-role-option " + (role === "institution" ? "is-active" : "")} onClick={() => setRole("institution")} aria-pressed={role === "institution"}>
              <span className="m-role-icon"><Building2 size={20} /></span>
              <span><strong>Healthcare institution</strong><small>Coordinate patient follow-ups, records and messages.</small></span>
              <span className="m-radio">{role === "institution" ? <i /> : null}</span>
            </button>
            <button type="button" className={"m-role-option " + (role === "patient" ? "is-active" : "")} onClick={() => setRole("patient")} aria-pressed={role === "patient"}>
              <span className="m-role-icon patient"><HeartPulse size={20} /></span>
              <span><strong>Patient</strong><small>View released information and contact your care team.</small></span>
              <span className="m-radio">{role === "patient" ? <i /> : null}</span>
            </button>
          </div>

          {role === "institution" ? (
            <div className="m-entry-selection">
              <div className="m-selection-institution">
                <span className="m-selection-icon"><Stethoscope size={18} /></span>
                <span><strong>Meridian Health Centre</strong><small><MapPin size={12} /> Meru, Kenya · Demonstration institution</small></span>
              </div>
              <Link className="m-primary-action" href="/workspace">Open institution workspace <ArrowRight size={17} /></Link>
            </div>
          ) : null}

          {role === "patient" ? (
            <div className="m-entry-selection">
              <label className="m-field-label" htmlFor="m-institution">Healthcare institution</label>
              <div className="m-select-wrap">
                <Building2 size={16} />
                <select id="m-institution" value={institution} onChange={(event) => setInstitution(event.target.value)}>
                  <option value="meridian">Meridian Health Centre · Meru</option>
                </select>
              </div>
              <label className="m-field-label" htmlFor="m-patient">Demo patient profile</label>
              <div className="m-select-wrap">
                <HeartPulse size={16} />
                <select id="m-patient" value={patient} onChange={(event) => setPatient(event.target.value)}>
                  <option value="amina">Amina Example · MHC-000124</option>
                </select>
              </div>
              <Link className="m-primary-action" href="/patient">Open patient app <ArrowRight size={17} /></Link>
            </div>
          ) : null}

          {!role ? <p className="m-entry-help">No sign-up or password is required. Select a workspace to continue.</p> : null}

          <div className="m-entry-disclaimer"><ShieldCheck size={15} /><span>All people and records in this environment are fictional. Do not enter real patient information.</span></div>
        </section>
      </div>

      <footer className="m-entry-footer">
        <Brand compact />
        <span>Care coordination for the moments between visits.</span>
        <span>Prototype · Not for clinical use</span>
      </footer>
    </main>
  );
}
