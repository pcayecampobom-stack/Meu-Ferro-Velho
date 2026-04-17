import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import VehicleDetails from './pages/VehicleDetails';
import PartDetails from './pages/PartDetails';
import GlobalSearch from './pages/GlobalSearch';
import CashRegister from './pages/CashRegister';
import ExcelImport from './pages/ExcelImport';
import { UserProfile } from './types';
import { auth, db } from './lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          const userRef = doc(db, 'users', firebaseUser.uid);
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            setUser(userSnap.data() as UserProfile);
          } else {
            // User authenticated but no profile yet - Login.tsx will handle creation
            setUser(null);
          }
        } else {
          setUser(null);
        }
      } catch (error) {
        console.error("Auth listener error:", error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-bg">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-primary/20 border-t-primary"></div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-bg flex flex-col font-sans selection:bg-primary/10 selection:text-primary">
        {user && <Navbar user={user} />}
        <main className="flex-1 pb-20 md:pb-0">
          <Routes>
            <Route path="/login" element={!user ? <Login setUser={setUser} /> : <Navigate to="/" />} />
            <Route path="/" element={user ? <Home /> : <Navigate to="/login" />} />
            <Route path="/vehicle/:id" element={user ? <VehicleDetails /> : <Navigate to="/login" />} />
            <Route path="/part/:id" element={user ? <PartDetails /> : <Navigate to="/login" />} />
            <Route path="/search" element={user ? <GlobalSearch /> : <Navigate to="/login" />} />
            <Route path="/cash" element={user ? <CashRegister user={user} /> : <Navigate to="/login" />} />
            <Route path="/excel" element={user ? <ExcelImport /> : <Navigate to="/login" />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}
