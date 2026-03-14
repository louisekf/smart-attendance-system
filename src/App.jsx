import { Route, Routes } from 'react-router-dom'
import AppLayout from '@/pages/AppLayout'
import DashboardPage    from '@/pages/DashboardPage'
import ClassesPage      from '@/pages/ClassesPage'
import StudentsPage     from '@/pages/StudentsPage'
import ProfesseursPage  from '@/pages/ProfesseursPage'
import CoursPage        from '@/pages/CoursPage'
import AttendancePage   from '@/pages/AttendancePage'
import ReportsPage      from '@/pages/ReportsPage'
import NotFoundPage     from '@/pages/NotFoundPage'

function App() {
    return (
        <AppLayout>
            <Routes>
                <Route path="/"                                    element={<DashboardPage />} />
                <Route path="/classes"                             element={<ClassesPage />} />
                <Route path="/classes/:classeId/students"          element={<StudentsPage />} />
                <Route path="/professeurs"                         element={<ProfesseursPage />} />
                <Route path="/cours"                               element={<CoursPage />} />
                <Route path="/classes/:classeId/attendance"        element={<AttendancePage />} />
                <Route path="/classes/:classeId/attendance/:coursId" element={<AttendancePage />} />
                <Route path="/reports"                             element={<ReportsPage />} />
                <Route path="*"                                    element={<NotFoundPage />} />
            </Routes>
        </AppLayout>
    )
}

export default App