import { Activity, ArrowRight, Apple, HeartPulse, Pill, ShieldCheck } from "lucide-react";
import type { CareInstruction } from "@/lib/demo-data";

const sections = [
  {
    title: "Food & nourishment",
    description: "Find out which foods and drinks support your recovery and fit your care plan.",
    category: "Nutrition guidance",
    icon: Apple,
    question: "Hello, could you share food and nutrition guidance for my recovery?",
    empty: "No food guidance has been shared with you yet.",
  },
  {
    title: "Movement & exercise",
    description: "Know what movement is appropriate for you and when to rest.",
    category: "Exercise guidance",
    icon: Activity,
    question: "Hello, could you recommend safe movement and exercise for my recovery?",
    empty: "No exercise guidance has been shared with you yet.",
  },
  {
    title: "Supplements",
    description: "Check with your care team before taking supplements; they can interact with medicines.",
    category: "Supplement guidance",
    icon: Pill,
    question: "Hello, could we discuss whether any supplements are appropriate for my recovery and safe with my medicines?",
    empty: "No supplement guidance has been shared with you yet.",
  },
] as const;

export function PatientRoutine({ instructions, onAsk }: { instructions: CareInstruction[]; onAsk: (question: string) => void }) {
  const otherInstructions = instructions.filter((instruction) => !sections.some((section) => section.category === instruction.category));

  return <div className="patient-routine">
    <div className="m-patient-page-heading"><span className="m-overline">CARE BEYOND THE CLINIC</span><h1>My routine</h1><p>Small steps for your recovery, with guidance from your care team.</p></div>
    <div className="routine-intro"><span className="routine-intro-icon"><HeartPulse size={22} /></span><div><strong>Recovery looks different for everyone.</strong><p>Your care team can help you make a plan that fits your health and your life.</p></div></div>
    <div className="routine-sections">
      {sections.map((section) => {
        const Icon = section.icon;
        const items = instructions.filter((instruction) => instruction.category === section.category);
        return <section className="routine-card" key={section.category}>
          <div className="routine-card-heading"><span className="routine-card-icon"><Icon size={20} /></span><div><h2>{section.title}</h2><p>{section.description}</p></div></div>
          {items.length ? <div className="routine-instructions">{items.map((instruction) => <article key={instruction.id}><strong>{instruction.title}</strong><p>{instruction.content}</p><small>Shared by {instruction.author} · {new Date(instruction.createdAt).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</small></article>)}</div> : <p className="routine-empty">{section.empty}</p>}
          <button className="routine-ask" onClick={() => onAsk(section.question)}>Ask your care team <ArrowRight size={15} /></button>
        </section>;
      })}
    </div>
    {otherInstructions.length ? <section className="routine-other"><div className="m-patient-section-title"><div><span className="m-overline">FROM YOUR CARE TEAM</span><h2>Other care guidance</h2></div></div>{otherInstructions.map((instruction) => <article className="m-instruction-row" key={instruction.id}><span>{instruction.category}</span><strong>{instruction.title}</strong><p>{instruction.content}</p><small>{instruction.author} · {new Date(instruction.createdAt).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</small></article>)}</section> : null}
    <div className="routine-safety"><ShieldCheck size={18} /><span>Only follow advice that is right for you. Ask your clinician before changing activity or starting a supplement. Demo messages are not sent to a care team.</span></div>
  </div>;
}
