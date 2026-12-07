import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './LanguageContext';
import Login from './Login';
import ResetPassword from './Applogout';
import Sidebar from './sidebar';
import Dashboard from './Dashboard';
import Notifications from './Notifications';
import Students from './Students';
import AllStudents from './allstudents';
import AddStudents from './addnewstudent';
import ByLevel from './studentbylevel';
import BySpeciality from './studentsbyspeciality';
import ViewStudent from './viewstudent';
import UpdateStudent from './updatestudent';
import ManageAcademics from './manageacademics';
import Courses from './Courses';
import AllCourses from './allcourse';
import CoursesLevel from './coursesbylevel';
import CoursesSpeciality from './coursesbyspeciality';
import AddCourses from './addnewcourse';
import ViewCourse from './viewcourse';
import Grades from './Grades';
import AllGrades from './allgrades';
import GradesByLevel from './gradelevel';
import GradesBySpeciality from './gradespeciality';
import AddNewGrade from './addnewgrade';
import GradeCompletion from './GradeCompletion';
import CourseProgress from './CourseProgress';
import Transcript from './transcript';
import Teachers from './Teachers';
import AllTeachers from './allteachers';
import TeacherLevel from './teacherbyevel';
import TeacherSpeciality from './teacherbyspeciality';
import AddTeachers from './addnewteacher';
import Footer from './footer';
import Header from './header';
import ViewTeacher from './viewteacher';
import UpdateTeacher from './updateteacher';
import ClassRanking from './Classranking';
import ClassResultSummary from './Classresultsummary';
import GradeSettings from './gradesettings';

// Fee pages
import Fees from './Fees';
import FeeOverview from './FeeOverview';
import RegisterStudent from './RegisterStudent';
import StudentFees from './StudentFees';
import PensionConfig from './PensionConfig';
import FeeReceipt from './FeeReceipt';
import ManageItems from './ManageItems';
import ManageSpecialityCodes from './ManageSpecialityCodes';
import FeeReport from './FeeReport';
import UnpaidDashboard from './UnpaidDashboard';
import UpdateCourse from './updatecourse';
import SectionView from './SectionView';

import './App.css';

function MainLayout({ children }) {
  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <Header />
        <div className="page-content">
          {children}
        </div>
        <Footer />
      </div>
    </div>
  );
}

// NEW: multi-user roles — even if a link is hidden from the sidebar,
// someone could still type the URL directly (or use a bookmark), so
// routes themselves must also be gated, not just the menu.
//   ADMIN    → allowed everywhere
//   FEES     → Fees module only
//   ACADEMIC → Students/Courses/Teachers/Grades only
//
// Each role's "home" — used both after login (see Login.js) and as the
// fallback when a role tries to reach a page it isn't allowed to see.
// Fees has no Dashboard access, so its home is /fees directly.
function roleHome(role) {
  if (role === 'FEES') return '/fees';
  return '/dashboard';
}

function RequireRole({ allowed, children }) {
  // FIX: role comes straight from the `admin` table's ROLE column with
  // no normalization (see views.py's login) — if it is ever stored as
  // "Fees" or "fees" instead of exactly "FEES", every plain === /
  // .includes() check here used to fail silently and just navigate the
  // person back to their home page, with no error at all. Clicking
  // View or Update (a route change, so it goes through here) looked
  // like nothing happened; Delete (a raw fetch() call, which never
  // goes through this component) still worked and could show its own
  // real error. Comparing case-insensitively removes this whole class
  // of bug regardless of how the role happens to be capitalized in the
  // database.
  const role = (localStorage.getItem('userRole') || 'ADMIN').toUpperCase();
  const allowedUpper = allowed.map(r => r.toUpperCase());
  if (role === 'ADMIN' || allowedUpper.includes(role)) {
    return children;
  }
  return <Navigate to={roleHome(role)} replace />;
}

function App() {
  return (
    <LanguageProvider>
      <Router>
        <Routes>
          {/* PUBLIC */}
          <Route path="/" element={<Login />} />

          <Route path="/password-reset" element={
            <MainLayout><ResetPassword /></MainLayout>
          } />

          {/* DASHBOARD — not for the Fees role (Fees page is their home) */}
          <Route path="/dashboard" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><Dashboard /></MainLayout></RequireRole>
          } />

          {/* NOTIFICATIONS — Admin only. Neither FEES nor ACADEMIC are
              in the allowed list, so RequireRole sends them back to
              their own home instead. */}
          <Route path="/notifications" element={
            <RequireRole allowed={[]}><MainLayout><Notifications /></MainLayout></RequireRole>
          } />

          {/* STUDENTS — Admin + Academic manager only */}
          {/* FIX (item #11): Fees now has direct sidebar access to
              Students, matching Academic exactly. Sub-pages inside
              Students.js keep their own individual role checks, so a
              Fees user still can't reach an Academic-only action. */}
          <Route path="/students" element={
            <RequireRole allowed={['ACADEMIC', 'FEES']}><MainLayout><Students /></MainLayout></RequireRole>
          } />
          {/* FIX (item #9/#14): Fees.js already links here via its
              "All Students" card, but this route was still locked to
              ACADEMIC only — a Fees user clicking that card got
              blocked, making the card look broken/non-functional. */}
          <Route path="/students/allstudents" element={
            <RequireRole allowed={['ACADEMIC', 'FEES']}><MainLayout><AllStudents /></MainLayout></RequireRole>
          } />
          <Route path="/students/view/:id" element={
            <RequireRole allowed={['ACADEMIC', 'FEES']}><MainLayout><ViewStudent /></MainLayout></RequireRole>
          } />
          <Route path="/students/update/:id" element={
            <RequireRole allowed={['ACADEMIC', 'FEES']}><MainLayout><UpdateStudent /></MainLayout></RequireRole>
          } />
          <Route path="/students/addnewstudent" element={
            <RequireRole allowed={['ACADEMIC', 'FEES']}><MainLayout><AddStudents /></MainLayout></RequireRole>
          } />
          <Route path="/students/studentbylevel" element={
            <RequireRole allowed={['ACADEMIC', 'FEES']}><MainLayout><ByLevel /></MainLayout></RequireRole>
          } />
          <Route path="/students/studentsbyspeciality" element={
            <RequireRole allowed={['ACADEMIC', 'FEES']}><MainLayout><BySpeciality /></MainLayout></RequireRole>
          } />
          <Route path="/students/classranking" element={
            <RequireRole allowed={['ACADEMIC', 'FEES']}><MainLayout><ClassRanking /></MainLayout></RequireRole>
          } />
          <Route path="/students/resultsummary" element={
            <RequireRole allowed={['ACADEMIC', 'FEES']}><MainLayout><ClassResultSummary /></MainLayout></RequireRole>
          } />
          {/* NEW (items #6/#7): rename or delete a speciality/level */}
          <Route path="/students/manage-academics" element={
            <RequireRole allowed={['ACADEMIC', 'FEES']}><MainLayout><ManageAcademics /></MainLayout></RequireRole>
          } />

          {/* COURSES — Admin + Academic manager only */}
          <Route path="/courses" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><Courses /></MainLayout></RequireRole>
          } />
          <Route path="/courses/allcourse" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><AllCourses /></MainLayout></RequireRole>
          } />
          <Route path="/courses/view/:id" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><ViewCourse /></MainLayout></RequireRole>
          } />
          <Route path="/courses/update/:id" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><UpdateCourse /></MainLayout></RequireRole>
          } />
          <Route path="/courses/coursesbylevel" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><CoursesLevel /></MainLayout></RequireRole>
          } />
          <Route path="/courses/coursesbyspeciality" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><CoursesSpeciality /></MainLayout></RequireRole>
          } />
          <Route path="/courses/addnewcourse" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><AddCourses /></MainLayout></RequireRole>
          } />
          {/* NEW (item #2): which courses of a speciality+level are done */}
          <Route path="/courses/progress" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><CourseProgress /></MainLayout></RequireRole>
          } />

          {/* GRADES — Admin + Academic manager only */}
          <Route path="/Grades" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><Grades /></MainLayout></RequireRole>
          } />
          <Route path="/Grades/allgrades" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><AllGrades /></MainLayout></RequireRole>
          } />
          <Route path="/Grades/gradelevel" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><GradesByLevel /></MainLayout></RequireRole>
          } />
          <Route path="/Grades/gradespeciality" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><GradesBySpeciality /></MainLayout></RequireRole>
          } />
          <Route path="/Grades/addnewgrade" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><AddNewGrade /></MainLayout></RequireRole>
          } />
          {/* NEW (item #7): completion check + rattrapage view. */}
          <Route path="/Grades/completion" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><GradeCompletion /></MainLayout></RequireRole>
          } />
          <Route path="/Grades/transcript/:id" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><Transcript /></MainLayout></RequireRole>
          } />
          <Route path="/Grades/settings" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><GradeSettings /></MainLayout></RequireRole>
          } />

          {/* TEACHERS — Admin + Academic manager only */}
          <Route path="/Teachers" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><Teachers /></MainLayout></RequireRole>
          } />
          <Route path="/Teachers/allteachers" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><AllTeachers /></MainLayout></RequireRole>
          } />
          <Route path="/Teachers/teacherbyevel" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><TeacherLevel /></MainLayout></RequireRole>
          } />
          <Route path="/Teachers/teacherbyspeciality" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><TeacherSpeciality /></MainLayout></RequireRole>
          } />
          <Route path="/Teachers/addnewteacher" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><AddTeachers /></MainLayout></RequireRole>
          } />
          <Route path="/Teachers/view/:id" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><ViewTeacher /></MainLayout></RequireRole>
          } />
          <Route path="/Teachers/update/:id" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><UpdateTeacher /></MainLayout></RequireRole>
          } />

          {/* TRANSCRIPTS — Admin + Academic manager only */}
          <Route path="/transcript/:id" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><Transcript /></MainLayout></RequireRole>
          } />
          <Route path="/transcript/batch" element={
            <RequireRole allowed={['ACADEMIC']}><MainLayout><Transcript /></MainLayout></RequireRole>
          } />

          {/* FEES — Admin + Fees manager only */}
          <Route path="/fees" element={
            <RequireRole allowed={['FEES']}><MainLayout><Fees /></MainLayout></RequireRole>
          } />
          <Route path="/fees/overview" element={
            <RequireRole allowed={['FEES']}><MainLayout><FeeOverview /></MainLayout></RequireRole>
          } />
          <Route path="/fees/registration" element={
            <RequireRole allowed={['FEES']}><MainLayout><FeeOverview /></MainLayout></RequireRole>
          } />
          <Route path="/fees/pension" element={
            <RequireRole allowed={['FEES']}><MainLayout><FeeOverview /></MainLayout></RequireRole>
          } />
          <Route path="/fees/register" element={
            <RequireRole allowed={['FEES']}><MainLayout><RegisterStudent /></MainLayout></RequireRole>
          } />
          <Route path="/fees/student/:id" element={
            <RequireRole allowed={['FEES']}><MainLayout><StudentFees /></MainLayout></RequireRole>
          } />
          {/* Receipt has no sidebar (print-only tab) but is still gated */}
          <Route path="/fees/receipt" element={
            <RequireRole allowed={['FEES']}><FeeReceipt /></RequireRole>
          } />
          <Route path="/section" element={
            <MainLayout><SectionView /></MainLayout>
          } />
          <Route path="/fees/pension-config" element={
            <RequireRole allowed={['FEES']}><MainLayout><PensionConfig /></MainLayout></RequireRole>
          } />
          <Route path="/fees/items" element={
            <RequireRole allowed={['FEES']}><MainLayout><ManageItems /></MainLayout></RequireRole>
          } />
          {/* NEW: was never routed at all — completely unreachable
              before, regardless of what it contained. */}
          <Route path="/fees/speciality-codes" element={
            <RequireRole allowed={['FEES']}><MainLayout><ManageSpecialityCodes /></MainLayout></RequireRole>
          } />
          <Route path="/fees/unpaid" element={
            <RequireRole allowed={['FEES']}><MainLayout><UnpaidDashboard /></MainLayout></RequireRole>
          } />
          <Route path="/fees/report" element={
            <RequireRole allowed={['FEES']}><MainLayout><FeeReport /></MainLayout></RequireRole>
          } />

          <Route path="*" element={<h1>404 - Page Not Found</h1>} />
        </Routes>
      </Router>
    </LanguageProvider>
  );
}

export default App;
