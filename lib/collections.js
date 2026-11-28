// Registry of every collection the generic data API may touch.
// label: human name used in the activity log, title: field used to name a record,
// module: owning module id (used to filter activity per module), icon/tone: activity styling,
// required: fields that must be present on create, numbers: fields coerced to numbers,
// quietUpdates: do not write an activity entry on every update (e.g. live score edits).
export const COLLECTIONS = {
  // Institution
  campuses: { label: 'Campus', title: 'name', module: 1, icon: 'building', tone: 'bl', required: ['name'], numbers: ['capacity'] },
  departments: { label: 'Department', title: 'name', module: 1, icon: 'building', tone: 'vi', required: ['name'] },
  academicyears: { label: 'Academic year', title: 'name', module: 1, icon: 'cal', tone: 'tl', required: ['name'] },
  announcements: { label: 'Announcement', title: 'title', module: 1, icon: 'bell', tone: 'am', required: ['title'] },
  students: { label: 'Student', title: 'name', module: 2, icon: 'users', tone: 'bl', required: ['name', 'grade'], numbers: ['gpa'] },
  admissions: { label: 'Application', title: 'name', module: 3, icon: 'file', tone: 'tl', required: ['name', 'grade'], numbers: ['score', 'stage'] },
  courses: { label: 'Course', title: 'title', module: 4, icon: 'book', tone: 'bl', required: ['title'], numbers: ['credits'] },
  assignments: { label: 'Assignment', title: 'title', module: 4, icon: 'file', tone: 'am', required: ['title'] },
  lessonplans: { label: 'Lesson plan', title: 'title', module: 4, icon: 'book', tone: 'vi', required: ['title'] },
  // People
  teachers: { label: 'Teacher', title: 'name', module: 6, icon: 'userCheck', tone: 'tl', required: ['name'] },
  substitutions: { label: 'Substitution', title: 'substitute', module: 6, icon: 'repeat', tone: 'am', required: ['absentTeacher', 'substitute'] },
  certifications: { label: 'Certification', title: 'name', module: 6, icon: 'badge', tone: 'vi', required: ['teacher', 'name'] },
  staff: { label: 'Staff member', title: 'name', module: 28, icon: 'brief', tone: 'bl', required: ['name'] },
  leaves: { label: 'Leave request', title: 'employee', module: 28, icon: 'cal', tone: 'am', required: ['employee'] },
  jobs: { label: 'Job opening', title: 'title', module: 28, icon: 'brief', tone: 'gr', required: ['title'], numbers: ['positions'] },
  // Teaching & learning
  gradebooks: { label: 'Gradebook', title: 'title', module: 8, icon: 'clip', tone: 'vi', required: ['title'], quietUpdates: true },
  exams: { label: 'Exam', title: 'title', module: 9, icon: 'file', tone: 'bl', required: ['title'] },
  questions: { label: 'Question', title: 'question', module: 9, icon: 'file', tone: 'vi', required: ['question'] },
  timetable: { label: 'Timetable slot', title: 'subject', module: 10, icon: 'cal', tone: 'tl', required: ['className', 'subject'], numbers: ['day', 'period'] },
  attendance: { label: 'Attendance register', title: 'classLabel', module: 7, icon: 'clip', tone: 'bl', required: ['date', 'classLabel'] },
  // Operations
  buses: { label: 'Bus', title: 'busNo', module: 11, icon: 'bus', tone: 'tl', required: ['busNo'], numbers: ['capacity', 'riders'] },
  maintenance: { label: 'Maintenance record', title: 'bus', module: 11, icon: 'bus', tone: 'am', required: ['bus'], numbers: ['cost'] },
  invoices: { label: 'Invoice', title: 'family', module: 12, icon: 'wallet', tone: 'gr', required: ['family', 'amount'], numbers: ['amount'] },
  expenses: { label: 'Expense', title: 'title', module: 12, icon: 'wallet', tone: 'am', required: ['title', 'amount'], numbers: ['amount'] },
  books: { label: 'Library title', title: 'title', module: 20, icon: 'lib', tone: 'bl', required: ['title'], numbers: ['copies'] },
  meals: { label: 'Menu', title: 'items', module: 21, icon: 'fork', tone: 'tl', required: ['date', 'items'], numbers: ['servings'] },
  mealaccounts: { label: 'Meal account', title: 'student', module: 21, icon: 'wallet', tone: 'gr', required: ['student'], numbers: ['balance'] },
  assets: { label: 'Asset', title: 'name', module: 22, icon: 'box', tone: 'bl', required: ['name'], numbers: ['cost'] },
  stock: { label: 'Stock item', title: 'item', module: 22, icon: 'box', tone: 'am', required: ['item'], numbers: ['quantity', 'reorderLevel'] },
  vendors: { label: 'Vendor', title: 'name', module: 22, icon: 'brief', tone: 'vi', required: ['name'] },
  documents: { label: 'Document', title: 'title', module: 29, icon: 'folder', tone: 'vi', required: ['title'] },
  // Student life & care
  nursevisits: { label: 'Nurse visit', title: 'student', module: 17, icon: 'pulse', tone: 'ro', required: ['student', 'reason'] },
  visitors: { label: 'Visitor', title: 'name', module: 18, icon: 'badge', tone: 'vi', required: ['name', 'purpose'] },
  incidents: { label: 'Safety record', title: 'title', module: 18, icon: 'shield', tone: 'ro', required: ['title'] },
  pickups: { label: 'Pickup check', title: 'person', module: 18, icon: 'scan', tone: 'tl', required: ['person', 'student'] },
  emergencyalerts: { label: 'Emergency alert', title: 'kind', module: 18, icon: 'alert', tone: 'ro', required: ['kind'], numbers: ['recipients'] },
  messages: { label: 'Message', title: 'title', module: 19, icon: 'mail', tone: 'tl', required: ['title'] },
  templates: { label: 'Message template', title: 'name', module: 19, icon: 'file', tone: 'bl', required: ['name'] },
  clubs: { label: 'Club / team', title: 'name', module: 23, icon: 'trophy', tone: 'vi', required: ['name'], numbers: ['members'] },
  events: { label: 'Event', title: 'title', module: 23, icon: 'cal', tone: 'bl', required: ['title'] },
  volunteer: { label: 'Volunteer hours', title: 'student', module: 23, icon: 'trophy', tone: 'gr', required: ['student'], numbers: ['hours'] },
  college: { label: 'College application', title: 'institution', module: 24, icon: 'cap', tone: 'bl', required: ['student', 'institution'] },
  scholarships: { label: 'Scholarship', title: 'name', module: 24, icon: 'coin', tone: 'gr', required: ['student', 'name'], numbers: ['amount'] },
  internships: { label: 'Internship', title: 'organization', module: 24, icon: 'brief', tone: 'tl', required: ['student', 'organization'] },
  // Platform
  users: { label: 'User', title: 'name', module: 27, icon: 'key', tone: 'bl', required: ['name', 'role'] },
  interventions: { label: 'Intervention', title: 'student', module: 26, icon: 'zap', tone: 'ro', required: ['student'] }
};

// Read-only collections exposed through GET only.
export const READ_ONLY = { activities: true };

export function isAllowed(name) {
  return Object.prototype.hasOwnProperty.call(COLLECTIONS, name) || Object.prototype.hasOwnProperty.call(READ_ONLY, name);
}
