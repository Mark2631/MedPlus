export type PatientStatus = "Active" | "Follow-up" | "Archived";
export type AppointmentStatus = "Confirmed" | "Checked in" | "Completed" | "Cancelled" | "Requested" | "No-show";
export type EncounterStatus = "Open" | "In review" | "Completed" | "Referred";
export type ThreadStatus = "Open" | "Assigned" | "Waiting for patient" | "Resolved";
export type DoseStatus = "Taken" | "Missed" | "Skipped";

export interface Patient {
  id: string;
  mrn: string;
  name: string;
  dateOfBirth: string;
  sex: string;
  phone: string;
  email: string;
  bloodGroup: string;
  allergies: string[];
  status: PatientStatus;
  registeredAt: string;
  lastVisit: string;
  nextOfKin: string;
  emergencyPhone: string;
  notes: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  startsAt: string;
  durationMinutes: number;
  clinician: string;
  department: string;
  type: string;
  reason: string;
  status: AppointmentStatus;
  location: string;
}

export interface Encounter {
  id: string;
  patientId: string;
  institution: string;
  department: string;
  clinician: string;
  date: string;
  type: string;
  summary: string;
  assessment: string;
  plan: string;
  status: EncounterStatus;
  releasedToPatient: boolean;
}

export interface Medication {
  id: string;
  patientId: string;
  encounterId: string;
  name: string;
  displayStrength: string;
  dose?: string;
  route?: string;
  frequency?: string;
  duration?: string;
  quantity?: string;
  warnings?: string;
  directions: string;
  schedule: string[];
  startDate: string;
  endDate: string;
  prescriber: string;
  pharmacyStatus: "Pending" | "Dispensed" | "Partially dispensed";
  status: "Active" | "Completed" | "On hold";
  reviewStatus: "No review" | "Review requested" | "Reviewed";
  releasedToPatient: boolean;
}

export interface DoseLog {
  id: string;
  medicationId: string;
  patientId: string;
  scheduledFor: string;
  status: DoseStatus;
  loggedAt: string;
  note?: string;
}

export interface ThreadMessage {
  id: string;
  sender: "Patient" | "Care team";
  senderName: string;
  body: string;
  sentAt: string;
  read: boolean;
}

export interface MessageThread {
  id: string;
  patientId: string;
  subject: string;
  category: "Medication question" | "Appointment" | "Follow-up" | "Feedback" | "Other";
  status: ThreadStatus;
  assignedTo: string;
  updatedAt: string;
  messages: ThreadMessage[];
}

export interface FollowUpTask {
  id: string;
  patientId: string;
  encounterId?: string;
  patientVisible?: boolean;
  title: string;
  description: string;
  owner: string;
  dueDate: string;
  priority: "Routine" | "High" | "Urgent";
  status: "Open" | "In progress" | "Completed";
}

export interface CareInstruction {
  id: string;
  patientId: string;
  encounterId?: string;
  category: "Medication instructions" | "Supplement guidance" | "Nutrition guidance" | "Exercise guidance" | "Self-care" | "Follow-up";
  title: string;
  content: string;
  author: string;
  createdAt: string;
  releasedToPatient: boolean;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  department: string;
  email: string;
  status: "Active" | "Invited" | "Inactive";
}

export interface Department {
  id: string;
  name: string;
  lead: string;
  staffCount: number;
  status: "Active" | "Inactive";
}

export interface DemoState {
  patients: Patient[];
  appointments: Appointment[];
  encounters: Encounter[];
  medications: Medication[];
  doseLogs: DoseLog[];
  threads: MessageThread[];
  followUps: FollowUpTask[];
  careInstructions: CareInstruction[];
  staff: StaffMember[];
  departments: Department[];
}

export const DEMO_INSTITUTION = {
  name: "Meridian Health Centre",
  shortName: "Meridian",
  address: "Meru, Kenya",
  phone: "+254 700 000 000",
  email: "hello@meridian.example",
  registration: "DEMO-FAC-001",
};

const now = new Date();
const dateAt = (offsetDays: number, hour: number, minute = 0) => {
  const date = new Date(now);
  date.setDate(date.getDate() + offsetDays);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};
const dateOnly = (offsetDays: number) => dateAt(offsetDays, 9).slice(0, 10);

export const DEMO_STATE: DemoState = {
  patients: [
    {
      id: "pat-amina",
      mrn: "MHC-000124",
      name: "Amina Example",
      dateOfBirth: "1998-03-12",
      sex: "Female",
      phone: "+254 700 100 124",
      email: "amina.example@demo.invalid",
      bloodGroup: "O+",
      allergies: ["No known allergies recorded"],
      status: "Active",
      registeredAt: dateOnly(-90),
      lastVisit: dateOnly(-3),
      nextOfKin: "Grace Example",
      emergencyPhone: "+254 700 100 125",
      notes: "Fictional training profile. All clinical information is illustrative.",
    },
    {
      id: "pat-daniel",
      mrn: "MHC-000125",
      name: "Daniel Otieno",
      dateOfBirth: "1986-07-24",
      sex: "Male",
      phone: "+254 700 100 126",
      email: "daniel.otieno@demo.invalid",
      bloodGroup: "A+",
      allergies: ["Penicillin (reported)"],
      status: "Follow-up",
      registeredAt: dateOnly(-72),
      lastVisit: dateOnly(-8),
      nextOfKin: "Peter Otieno",
      emergencyPhone: "+254 700 100 127",
      notes: "Follow-up required after previous visit.",
    },
    {
      id: "pat-grace",
      mrn: "MHC-000126",
      name: "Grace Wanjiku",
      dateOfBirth: "1992-11-05",
      sex: "Female",
      phone: "+254 700 100 128",
      email: "grace.wanjiku@demo.invalid",
      bloodGroup: "B+",
      allergies: [],
      status: "Active",
      registeredAt: dateOnly(-40),
      lastVisit: dateOnly(-2),
      nextOfKin: "Mary Wanjiku",
      emergencyPhone: "+254 700 100 129",
      notes: "Fictional training profile.",
    },
    {
      id: "pat-peter",
      mrn: "MHC-000127",
      name: "Peter Kamau",
      dateOfBirth: "1979-02-18",
      sex: "Male",
      phone: "+254 700 100 130",
      email: "peter.kamau@demo.invalid",
      bloodGroup: "AB+",
      allergies: [],
      status: "Follow-up",
      registeredAt: dateOnly(-35),
      lastVisit: dateOnly(-10),
      nextOfKin: "John Kamau",
      emergencyPhone: "+254 700 100 131",
      notes: "Referral follow-up is pending.",
    },
    {
      id: "pat-brian",
      mrn: "MHC-000128",
      name: "Brian Mwangi",
      dateOfBirth: "2001-06-29",
      sex: "Male",
      phone: "+254 700 100 132",
      email: "brian.mwangi@demo.invalid",
      bloodGroup: "O-",
      allergies: [],
      status: "Active",
      registeredAt: dateOnly(-14),
      lastVisit: dateOnly(-1),
      nextOfKin: "Lucy Mwangi",
      emergencyPhone: "+254 700 100 133",
      notes: "Fictional training profile.",
    },
    {
      id: "pat-mary",
      mrn: "MHC-000129",
      name: "Mary Njeri",
      dateOfBirth: "1968-09-17",
      sex: "Female",
      phone: "+254 700 100 134",
      email: "mary.njeri@demo.invalid",
      bloodGroup: "A-",
      allergies: ["Latex (reported)"],
      status: "Active",
      registeredAt: dateOnly(-6),
      lastVisit: dateOnly(-1),
      nextOfKin: "Anne Njeri",
      emergencyPhone: "+254 700 100 135",
      notes: "Fictional training profile.",
    },
  ],
  appointments: [
    { id: "apt-1", patientId: "pat-amina", startsAt: dateAt(3, 10, 30), durationMinutes: 30, clinician: "Dr. Morgan", department: "General Practice", type: "Review", reason: "Routine care review", status: "Confirmed", location: "Consultation room 2" },
    { id: "apt-2", patientId: "pat-daniel", startsAt: dateAt(1, 9, 0), durationMinutes: 30, clinician: "Dr. Patel", department: "General Practice", type: "Follow-up", reason: "Review after previous visit", status: "Confirmed", location: "Consultation room 1" },
    { id: "apt-3", patientId: "pat-grace", startsAt: dateAt(1, 11, 15), durationMinutes: 30, clinician: "Dr. Morgan", department: "Family Medicine", type: "Medication review", reason: "Review patient questions", status: "Confirmed", location: "Consultation room 2" },
    { id: "apt-4", patientId: "pat-peter", startsAt: dateAt(2, 14, 0), durationMinutes: 45, clinician: "Dr. Njeri", department: "Outpatient", type: "Consultation", reason: "Referral review", status: "Requested", location: "Consultation room 3" },
    { id: "apt-5", patientId: "pat-brian", startsAt: dateAt(4, 8, 30), durationMinutes: 30, clinician: "Dr. Morgan", department: "General Practice", type: "Review", reason: "Scheduled check-in", status: "Confirmed", location: "Consultation room 2" },
    { id: "apt-6", patientId: "pat-mary", startsAt: dateAt(5, 10, 0), durationMinutes: 30, clinician: "Dr. Patel", department: "Family Medicine", type: "Consultation", reason: "Patient requested appointment", status: "Confirmed", location: "Consultation room 1" },
  ],
  encounters: [
    { id: "enc-1", patientId: "pat-amina", institution: "Meridian Health Centre", department: "General Practice", clinician: "Dr. Morgan", date: dateAt(-3, 9, 20), type: "Consultation", summary: "Routine clinical review and care-plan update.", assessment: "Fictional assessment record for interface demonstration.", plan: "Clinician-entered instructions are shown here in the live workflow.", status: "Completed", releasedToPatient: true },
    { id: "enc-2", patientId: "pat-amina", institution: "Northside Community Clinic", department: "Outpatient", clinician: "Dr. A. Kimani", date: dateAt(-60, 11, 0), type: "Consultation", summary: "Previous encounter from another demo institution.", assessment: "Illustrative historical assessment.", plan: "Historical plan retained as a separate record.", status: "Completed", releasedToPatient: true },
    { id: "enc-3", patientId: "pat-daniel", institution: "Meridian Health Centre", department: "General Practice", clinician: "Dr. Patel", date: dateAt(-8, 10, 0), type: "Follow-up", summary: "Follow-up encounter awaiting a further review.", assessment: "Illustrative record; not a clinical recommendation.", plan: "Assigned follow-up task is still open.", status: "In review", releasedToPatient: true },
    { id: "enc-4", patientId: "pat-grace", institution: "Meridian Health Centre", department: "Family Medicine", clinician: "Dr. Morgan", date: dateAt(-2, 13, 0), type: "Medication review", summary: "Patient requested clarification on a care instruction.", assessment: "Clinical review required by authorised staff.", plan: "Question routed to the care team.", status: "Completed", releasedToPatient: true },
    { id: "enc-5", patientId: "pat-peter", institution: "Meridian Health Centre", department: "Outpatient", clinician: "Dr. Njeri", date: dateAt(-10, 14, 0), type: "Consultation", summary: "Referral information recorded for follow-up.", assessment: "Illustrative historical assessment.", plan: "Referral follow-up remains pending.", status: "Referred", releasedToPatient: false },
    { id: "enc-6", patientId: "pat-amina", institution: "Meridian Health Centre", department: "General Practice", clinician: "Dr. Morgan", date: dateAt(0, 9, 0), type: "Care follow-up", summary: "Demonstration visit prepared to test controlled patient release.", assessment: "Internal-only training text. This is not a clinical finding.", plan: "A clinician would record an approved plan here. This placeholder is not medical guidance.", status: "Completed", releasedToPatient: false },
  ],
  medications: [
    { id: "med-1", patientId: "pat-amina", encounterId: "enc-1", name: "Demo medication Alpha", displayStrength: "Demo record — clinician-entered details", dose: "Demonstration field", route: "Demonstration field", frequency: "Clinician-entered schedule", duration: "Demonstration course", quantity: "Demonstration quantity", warnings: "Fictional record; not a real prescription.", directions: "Follow the instructions recorded by your prescribing professional. This fictional record is not a real prescription.", schedule: ["Morning", "Evening"], startDate: dateOnly(-3), endDate: dateOnly(4), prescriber: "Dr. Morgan", pharmacyStatus: "Dispensed", status: "Active", reviewStatus: "No review", releasedToPatient: true },
    { id: "med-2", patientId: "pat-daniel", encounterId: "enc-3", name: "Demo medication Beta", displayStrength: "Demo record — clinician-entered details", dose: "Demonstration field", route: "Demonstration field", frequency: "Clinician-entered schedule", duration: "Demonstration course", quantity: "Demonstration quantity", warnings: "Fictional record; not a real prescription.", directions: "See the authorised instructions supplied by the care team. This fictional record is not a real prescription.", schedule: ["Morning"], startDate: dateOnly(-8), endDate: dateOnly(5), prescriber: "Dr. Patel", pharmacyStatus: "Pending", status: "Active", reviewStatus: "Review requested", releasedToPatient: false },
    { id: "med-3", patientId: "pat-amina", encounterId: "enc-6", name: "Sample medication record", displayStrength: "Fictional training item — not for treatment", dose: "Training placeholder", route: "Training placeholder", frequency: "Demo schedule", duration: "Demo only", quantity: "Not applicable", warnings: "Not a real medicine or prescription. Do not follow.", directions: "Training-only placeholder used to test prescription release. It is not a real prescription and must not be followed.", schedule: ["Morning", "Evening"], startDate: dateOnly(0), endDate: dateOnly(7), prescriber: "Dr. Morgan", pharmacyStatus: "Pending", status: "Active", reviewStatus: "No review", releasedToPatient: false },
  ],
  doseLogs: [
    { id: "dose-1", medicationId: "med-1", patientId: "pat-amina", scheduledFor: dateAt(0, 8), status: "Taken", loggedAt: dateAt(0, 8, 5) },
    { id: "dose-2", medicationId: "med-1", patientId: "pat-amina", scheduledFor: dateAt(0, 20), status: "Missed", loggedAt: dateAt(0, 20, 30), note: "Patient-reported entry." },
    { id: "dose-3", medicationId: "med-1", patientId: "pat-amina", scheduledFor: dateAt(-1, 8), status: "Taken", loggedAt: dateAt(-1, 8, 10) },
  ],
  threads: [
    {
      id: "thread-1", patientId: "pat-amina", subject: "Question about my care instructions", category: "Medication question", status: "Open", assignedTo: "Dr. Morgan", updatedAt: dateAt(0, 8, 45),
      messages: [
        { id: "msg-1", sender: "Patient", senderName: "Amina Example", body: "Could someone from the care team clarify the instructions recorded for my medication plan?", sentAt: dateAt(0, 8, 45), read: false },
      ],
    },
    {
      id: "thread-2", patientId: "pat-daniel", subject: "Follow-up appointment", category: "Appointment", status: "Assigned", assignedTo: "Reception", updatedAt: dateAt(0, 7, 30),
      messages: [
        { id: "msg-2", sender: "Patient", senderName: "Daniel Otieno", body: "I would like to confirm the time of my upcoming review.", sentAt: dateAt(0, 7, 30), read: true },
        { id: "msg-3", sender: "Care team", senderName: "Reception", body: "Your appointment is currently confirmed in the schedule. Please check the appointment tab for the latest details.", sentAt: dateAt(0, 7, 50), read: true },
      ],
    },
    {
      id: "thread-3", patientId: "pat-grace", subject: "Feedback after my visit", category: "Feedback", status: "Waiting for patient", assignedTo: "Care team", updatedAt: dateAt(-1, 16, 0),
      messages: [
        { id: "msg-4", sender: "Patient", senderName: "Grace Wanjiku", body: "Thank you for the clear explanation during my visit. I have one more question for the team.", sentAt: dateAt(-1, 16, 0), read: true },
        { id: "msg-5", sender: "Care team", senderName: "Care team", body: "Thank you for sharing your feedback. Your question has been forwarded to the appropriate team member.", sentAt: dateAt(-1, 16, 20), read: true },
      ],
    },
  ],
  followUps: [
    { id: "task-1", patientId: "pat-amina", encounterId: "enc-1", title: "Review patient-reported medication log", description: "Review the patient's question and reported dose history.", owner: "Dr. Morgan", dueDate: dateOnly(0), priority: "High", status: "Open", patientVisible: false },
    { id: "task-2", patientId: "pat-peter", encounterId: "enc-5", title: "Confirm referral appointment", description: "Confirm that the patient has received the referral booking information.", owner: "Reception", dueDate: dateOnly(1), priority: "Routine", status: "Open", patientVisible: false },
    { id: "task-3", patientId: "pat-grace", encounterId: "enc-4", title: "Respond to patient care question", description: "Clinical clarification requested through the patient portal.", owner: "Dr. Morgan", dueDate: dateOnly(0), priority: "High", status: "In progress", patientVisible: false },
    { id: "task-4", patientId: "pat-daniel", encounterId: "enc-3", title: "Complete scheduled follow-up", description: "Review follow-up encounter and document outcome.", owner: "Dr. Patel", dueDate: dateOnly(3), priority: "Routine", status: "Open", patientVisible: true },
  ],
  careInstructions: [
    { id: "care-1", patientId: "pat-amina", encounterId: "enc-1", category: "Follow-up", title: "Prepare for your next review", content: "Bring any questions and the medication packaging you are currently using to your next appointment. This is fictional demonstration content, not medical advice.", author: "Dr. Morgan", createdAt: dateAt(-3, 10), releasedToPatient: true },
    { id: "care-2", patientId: "pat-amina", encounterId: "enc-1", category: "Self-care", title: "Your care plan", content: "Your healthcare team will discuss any changes to your care plan with you. Contact the institution if you need clarification.", author: "Meridian Care Team", createdAt: dateAt(-3, 10, 15), releasedToPatient: true },
  ],
  staff: [
    { id: "staff-1", name: "Dr. Alex Morgan", role: "Clinician", department: "General Practice", email: "alex.morgan@meridian.example", status: "Active" },
    { id: "staff-2", name: "Dr. Rina Patel", role: "Clinician", department: "Family Medicine", email: "rina.patel@meridian.example", status: "Active" },
    { id: "staff-3", name: "Dr. W. Njeri", role: "Clinician", department: "Outpatient", email: "w.njeri@meridian.example", status: "Active" },
    { id: "staff-4", name: "Lucy Mutua", role: "Nurse", department: "Outpatient", email: "lucy.mutua@meridian.example", status: "Active" },
    { id: "staff-5", name: "Brian Kibet", role: "Pharmacist", department: "Pharmacy", email: "brian.kibet@meridian.example", status: "Active" },
    { id: "staff-6", name: "Faith Muriuki", role: "Receptionist", department: "Front Office", email: "faith.muriuki@meridian.example", status: "Active" },
  ],
  departments: [
    { id: "dept-1", name: "General Practice", lead: "Dr. Alex Morgan", staffCount: 4, status: "Active" },
    { id: "dept-2", name: "Family Medicine", lead: "Dr. Rina Patel", staffCount: 3, status: "Active" },
    { id: "dept-3", name: "Outpatient", lead: "Dr. W. Njeri", staffCount: 5, status: "Active" },
    { id: "dept-4", name: "Pharmacy", lead: "Brian Kibet", staffCount: 2, status: "Active" },
    { id: "dept-5", name: "Front Office", lead: "Faith Muriuki", staffCount: 3, status: "Active" },
  ],
};
