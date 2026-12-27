import type { ReactElement } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import { useAuth } from './AuthContext';
import Layout from './components/Layout';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Teachers from './pages/Teachers';
import Parents from './pages/Parents';
import Attendance from './pages/Attendance';
import Fees from './pages/Fees';
import Exams from './pages/Exams';
import Homework from './pages/Homework';
import AiAssistant from './pages/AiAssistant';
import PolicyChat from './pages/PolicyChat';

function RequireAuth({ children }: { children: ReactElement }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function RequireRole({
  roles,
  children,
}: {
  roles: string[];
  children: ReactElement;
}) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/students" element={<Students />} />
        <Route
          path="/teachers"
          element={
            <RequireRole roles={['Admin', 'Principal']}>
              <Teachers />
            </RequireRole>
          }
        />
        <Route path="/parents" element={<Parents />} />
        <Route path="/attendance" element={<Attendance />} />
        <Route
          path="/fees"
          element={
            <RequireRole roles={['Admin', 'Principal', 'Accountant', 'Parent', 'Student']}>
              <Fees />
            </RequireRole>
          }
        />
        <Route
          path="/exams"
          element={
            <RequireRole roles={['Admin', 'Principal', 'Teacher', 'Student', 'Parent']}>
              <Exams />
            </RequireRole>
          }
        />
        <Route
          path="/homework"
          element={
            <RequireRole roles={['Admin', 'Principal', 'Teacher', 'Student', 'Parent']}>
              <Homework />
            </RequireRole>
          }
        />
        <Route
          path="/ai"
          element={
            <RequireRole roles={['Admin', 'Principal', 'Teacher']}>
              <AiAssistant />
            </RequireRole>
          }
        />
        <Route path="/policy-chat" element={<PolicyChat />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
