import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Jobs from './pages/Jobs';
import JobDetail from './pages/JobDetail';
import PostJob from './pages/PostJob';
import EmployerDashboard from './pages/EmployerDashboard';
import JobApplicants from './pages/JobApplicants';
import WorkerDashboard from './pages/WorkerDashboard';
import Workers from './pages/Workers';
import WorkerProfile from './pages/WorkerProfile';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/jobs" element={<Jobs />} />
          <Route path="/jobs/:id" element={<JobDetail />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<Profile />} />
          </Route>
          <Route element={<ProtectedRoute roles={['worker']} />}>
            <Route path="/worker" element={<WorkerDashboard />} />
          </Route>
          <Route element={<ProtectedRoute roles={['employer']} />}>
            <Route path="/employer" element={<EmployerDashboard />} />
            <Route path="/jobs/new" element={<PostJob />} />
          </Route>
          <Route element={<ProtectedRoute roles={['employer', 'admin']} />}>
            <Route path="/jobs/:id/applicants" element={<JobApplicants />} />
            <Route path="/workers" element={<Workers />} />
            <Route path="/workers/:id" element={<WorkerProfile />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="/admin" element={<Admin />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        ShramSetu · connecting daily wage workers with fair, paid work
      </footer>
    </>
  );
}
