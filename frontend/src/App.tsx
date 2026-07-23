import { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import EventDetails from "./pages/EventDetails";
import { Ticket, Calendar, User, LayoutDashboard, LogIn } from "lucide-react";

function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Restaurer l'utilisateur depuis localStorage au démarrage
    const storedUser = localStorage.getItem("fandriho_user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error("Erreur de parsing de l'utilisateur stocké", e);
        localStorage.removeItem("fandriho_user");
        localStorage.removeItem("fandriho_token");
      }
    }
    setLoading(false);
  }, []);

  const handleLoginSuccess = (userData: any) => {
    setUser(userData);
  };

  const handleSignupSuccess = (userData: any) => {
    setUser(userData);
  };

  const handleLogout = () => {
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-2">
          <div className="text-3xl font-black text-indigo-600">Fandriho</div>
          <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">Chargement...</div>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col justify-between">
        {/* Navigation */}
        <nav className="bg-white/80 backdrop-blur-md shadow-sm border-b border-slate-100 sticky top-0 z-40 transition-all">
          <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
            <Link to="/" className="flex items-center gap-2 group">
              <span className="p-2 bg-indigo-600 rounded-xl text-white group-hover:scale-105 transition-transform">
                <Ticket size={20} />
              </span>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Fandriho
              </h1>
            </Link>

            <div className="flex items-center gap-6 font-bold text-sm">
              <Link to="/" className="text-slate-500 hover:text-indigo-600 transition-colors">
                Accueil
              </Link>

              {user ? (
                <div className="flex items-center gap-4">
                  <Link
                    to="/dashboard"
                    className="flex items-center gap-1.5 bg-indigo-50 text-indigo-700 px-4 py-2.5 rounded-xl hover:bg-indigo-100 transition-all text-xs"
                  >
                    <LayoutDashboard size={14} />
                    Mon Tableau de bord
                  </Link>
                  <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-slate-400 font-bold bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-xl">
                    <User size={12} />
                    {user.name} ({user.role === "ORGANIZER" ? "Organisateur" : "Client"})
                  </span>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="flex items-center gap-1.5 bg-indigo-600 text-white px-5 py-2.5 rounded-xl hover:bg-indigo-700 transition-all shadow-md shadow-indigo-600/10 active:scale-95 text-xs"
                >
                  <LogIn size={14} />
                  Connexion
                </Link>
              )}
            </div>
          </div>
        </nav>

        {/* Main Workspace */}
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<Home user={user} />} />
            <Route path="/events/:id" element={<EventDetails user={user} />} />
            <Route
              path="/login"
              element={
                user ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <Login onLoginSuccess={handleLoginSuccess} />
                )
              }
            />
            <Route
              path="/signup"
              element={
                user ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <Signup onSignupSuccess={handleSignupSuccess} />
                )
              }
            />
            <Route
              path="/dashboard"
              element={
                user ? (
                  <Dashboard user={user} onLogout={handleLogout} />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-slate-100 py-8 text-center text-xs text-slate-400 font-bold mt-12">
          <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-4">
            <p>© 2026 Fandriho. Tous droits réservés.</p>
            <p className="flex items-center gap-1">
              Fait avec
              <span className="text-rose-500 text-sm">♥</span>
              à Madagascar
            </p>
          </div>
        </footer>
      </div>
    </Router>
  );
}

export default App;
