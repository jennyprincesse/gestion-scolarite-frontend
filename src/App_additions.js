// ─────────────────────────────────────────────────────────────
// ADD THESE IMPORTS at the top of your existing App.js
// (alongside the other imports)
// ─────────────────────────────────────────────────────────────

import Fees          from './Fees';
import FeeOverview   from './FeeOverview';
import StudentFees   from './StudentFees';
import RecordPayment from './RecordPayment';
import UnpaidStudents from './UnpaidStudents';
import FeeReport     from './FeeReport';


// ─────────────────────────────────────────────────────────────
// ADD THESE ROUTES inside your <Routes> block in App.js
// Place them after the existing Teacher routes
// ─────────────────────────────────────────────────────────────

<Route path="/fees" element={
  <MainLayout>
    <Fees />
  </MainLayout>
} />

<Route path="/fees/overview" element={
  <MainLayout>
    <FeeOverview />
  </MainLayout>
} />

<Route path="/fees/registration" element={
  <MainLayout>
    <FeeOverview />
  </MainLayout>
} />

<Route path="/fees/pension" element={
  <MainLayout>
    <FeeOverview />
  </MainLayout>
} />

<Route path="/fees/student/:id" element={
  <MainLayout>
    <StudentFees />
  </MainLayout>
} />

<Route path="/fees/record" element={
  <MainLayout>
    <RecordPayment />
  </MainLayout>
} />

<Route path="/fees/unpaid" element={
  <MainLayout>
    <UnpaidStudents />
  </MainLayout>
} />

<Route path="/fees/report" element={
  <MainLayout>
    <FeeReport />
  </MainLayout>
} />


// ─────────────────────────────────────────────────────────────
// ADD THIS LINE to your existing api/urls.py
// (inside the urlpatterns list)
// ─────────────────────────────────────────────────────────────

path('Fees/', include('api.urls_fees')),
