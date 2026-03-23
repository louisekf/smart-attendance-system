import { Route, Routes, Navigate } from 'react-router-dom'
import { useAuth } from 'react-oidc-context'
import AppLayout        from '@/pages/AppLayout'
import DashboardPage    from '@/pages/DashboardPage'
import ClassesPage      from '@/pages/ClassesPage'
import StudentsPage     from '@/pages/StudentsPage'
import ProfesseursPage  from '@/pages/ProfesseursPage'
import CoursPage        from '@/pages/CoursPage'
import AttendancePage   from '@/pages/AttendancePage'
import PresencesPage    from '@/pages/PresencesPage'
import ReportsPage      from '@/pages/ReportsPage'
import NotFoundPage     from '@/pages/NotFoundPage'
import LoginPage        from '@/pages/LoginPage'

function App() {
    const auth    = useAuth()
    const groups  = auth.user?.profile?.['cognito:groups'] || []
    const isAdmin = groups.includes('Admins')

    if (auth.isLoading) {
        return (
            <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                height: '100vh', fontFamily: 'sans-serif', color: '#64748B',
                fontSize: 14, background: '#F0F4F8',
            }}>
                Chargement...
            </div>
        )
    }

    if (auth.error) {
        return (
            <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                height: '100vh', fontFamily: 'sans-serif', color: '#DC2626', fontSize: 14,
            }}>
                Erreur : {auth.error.message}
            </div>
        )
    }

    if (!auth.isAuthenticated) {
        return <LoginPage />
    }

    return (
        <AppLayout>
            <Routes>
                <Route path="/"        element={<DashboardPage />} />
                <Route path="/reports" element={<ReportsPage />} />

                {isAdmin ? (
                    <>
                        <Route path="/classes"                               element={<ClassesPage />} />
                        <Route path="/classes/:classeId/students"            element={<StudentsPage />} />
                        <Route path="/classes/:classeId/attendance"          element={<AttendancePage />} />
                        <Route path="/classes/:classeId/attendance/:coursId" element={<AttendancePage />} />
                        <Route path="/professeurs"                           element={<ProfesseursPage />} />
                        <Route path="/cours"                                 element={<CoursPage />} />
                        <Route path="/presences"                             element={<Navigate to="/" />} />
                    </>
                ) : (
                    <>
                        <Route path="/presences"                    element={<PresencesPage />} />
                        <Route path="/presences/:classeId/:coursId" element={<AttendancePage />} />
                        <Route path="/classes/*"                    element={<Navigate to="/" />} />
                        <Route path="/professeurs"                  element={<Navigate to="/" />} />
                        <Route path="/cours"                        element={<Navigate to="/" />} />
                    </>
                )}

                <Route path="*" element={<NotFoundPage />} />
            </Routes>
        </AppLayout>
    )
}

export default App