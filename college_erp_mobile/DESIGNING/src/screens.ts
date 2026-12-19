export type Role = 'Teacher' | 'Student'
export type Screen = [id: string, title: string, icon: string, description: string]

const login: Screen = ['login', 'Sign in', 'lock', 'Role-specific portal entry with demo-only credentials.']
const home: Screen = ['home', 'Dashboard', 'grid', 'The daily overview for this workspace, with quick access to academic modules.']
const timetable: Screen = ['timetable', 'My Timetable', 'calendar', 'Scheduled sessions for the selected day and workspace.']
const batches: Screen = ['batches', 'My Batches', 'layers', 'Batches assigned to the teacher or linked to the student’s enrollment.']
const attendance: Screen = ['attendance', 'Attendance', 'check', 'Attendance summary and access to recorded sessions.']
const history: Screen = ['history', 'Attendance History', 'clock', 'Recorded attendance sessions and status.']
const course: Screen = ['course', 'Course Details', 'book', 'Course overview and linked study materials.']
const materials: Screen = ['materials', 'Study Materials', 'file', 'Reference files linked to this course.']
const assignments: Screen = ['assignments', 'Assignments', 'clip', 'Academic tasks for the current workspace.']
const assignment: Screen = ['assignment', 'Assignment Details', 'clip', 'Assignment instructions, due date and status.']
const live: Screen = ['live', 'Live Classes', 'video', 'Scheduled live sessions for the workspace.']
const notices: Screen = ['notices', 'Notifications', 'bell', 'Updates relevant to the active role.']
const profile: Screen = ['profile', 'My Profile', 'user', 'Read-only identity and workspace information.']
const settings: Screen = ['settings', 'Settings', 'settings', 'Account information and sign-out entry. No new preferences are assumed.']
const logout: Screen = ['logout', 'Logout Confirmation', 'logout', 'Confirms sign-out before returning to the role’s sign-in screen.']
const more: Screen = ['more', 'More', 'more', 'Secondary destinations, grouped by academic and account tasks.']

export const groups: Record<Role, {title: string; screens: Screen[]}[]> = {
  Teacher: [
    {title: 'Workspace', screens: [home, timetable, batches, ['students', 'My Students', 'users', 'An anonymized roster limited to assigned batches.'], ['student', 'Student Details', 'user', 'Anonymized learner and batch information only.']]},
    {title: 'Academics', screens: [attendance, ['mark', 'Mark Attendance', 'check', 'Mark a roster for an existing assigned session.'], history, ['courses', 'My Courses & Materials', 'book', 'Courses linked to your assigned batches.'], course, materials, assignments, ['create', 'Create Assignment', 'plus', 'Design preview for an assignment creation form.'], assignment, live]},
    {title: 'Account', screens: [notices, profile, settings, logout, login, more]},
  ],
  Student: [
    {title: 'Workspace', screens: [home, ['courses', 'My Courses', 'book', 'Courses and batches linked to your enrollment.'], course, batches, timetable]},
    {title: 'Academics', screens: [attendance, history, assignments, assignment, ['submit', 'Assignment Submission', 'upload', 'Design preview for submitting work to an assignment.'], materials, ['downloads', 'Notes & Downloads', 'download', 'Course reference files available to this enrollment.'], live, ['fees', 'Fees & Receipts', 'wallet', 'View-only fee and receipt records, without payment controls.']]},
    {title: 'Account', screens: [notices, profile, settings, logout, login, more]},
  ],
}

export const tabs: Record<Role, [string, string, string][]> = {
  Teacher: [['home','Home','grid'], ['timetable','Timetable','calendar'], ['attendance','Attendance','check'], ['more','More','more']],
  Student: [['home','Home','grid'], ['courses','Courses','book'], ['timetable','Timetable','calendar'], ['more','More','more']],
}

export const flows: Record<Role, string[][]> = {
  Teacher: [['Sign in','Home','Timetable','Mark Attendance','Attendance History'], ['Home','More','My Students','Student Details'], ['Home','More','My Courses & Materials','Course Details','Study Materials'], ['Home','More','Assignments','Create Assignment','Assignment Details'], ['More','Settings','Logout Confirmation','Sign in']],
  Student: [['Sign in','Home','My Courses','Course Details','Study Materials'], ['Home','Timetable','Live Classes'], ['Home','More','Attendance','Attendance History'], ['Home','More','Assignments','Assignment Details','Assignment Submission'], ['More','Settings','Logout Confirmation','Sign in']],
}

export const palette = [
  ['Primary dark', '#111827'], ['Navigation purple', '#373779'], ['Page background', '#F5F6FA'], ['Card white', '#FFFFFF'],
  ['Primary text', '#182033'], ['Muted text · AA', '#586479'], ['Soft purple', '#EEEEFF'], ['Success green', '#16803D'], ['Border', '#E5E8F0'],
]
