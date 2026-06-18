import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";
import { User, Mail, Lock, ArrowRight, Loader, CheckCircle } from "lucide-react";

export default function Signup({ onSignupSuccess }: { onSignupSuccess: (user: any) => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("CUSTOMER"); // CUSTOMER or ORGANIZER
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setError("Veuillez remplir tous les champs obligatoires.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/signup", { name, email, password, role });
      localStorage.setItem("fandriho_token", response.data.token);
      localStorage.setItem("fandriho_user", JSON.stringify(response.data.user));
      onSignupSuccess(response.data.user);
      navigate("/dashboard");
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        "Une erreur est survenue lors de l'inscription."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[85vh] flex items-center justify-center px-4 overflow-hidden py-12">
      {/* Arrière-plan animé */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-indigo-300 rounded-full mix-blend-multiply filter blur-2xl opacity-30 animate-float-1 pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-rose-300 rounded-full mix-blend-multiply filter blur-2xl opacity-20 animate-float-2 pointer-events-none"></div>

      <div className="w-full max-w-lg animate-fade-in-up">
        <div className="glass-panel rounded-3xl p-8 shadow-2xl relative border border-white/60">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">
              Créer un <span className="text-indigo-600">compte</span>.
            </h2>
            <p className="text-slate-500 font-medium mt-2">
              Rejoignez Fandriho et accédez à vos événements favoris.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-rose-50 border-l-4 border-rose-500 text-rose-700 text-sm font-semibold rounded-r-xl animate-fade-in">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Rôle Selector */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <button
                type="button"
                onClick={() => setRole("CUSTOMER")}
                className={`p-4 rounded-2xl border-2 text-left transition-all relative overflow-hidden flex flex-col justify-between h-28 ${
                  role === "CUSTOMER"
                    ? "border-indigo-600 bg-indigo-50/50 shadow-md shadow-indigo-600/5"
                    : "border-slate-200 bg-white/50 hover:border-slate-300 hover:scale-[1.02]"
                }`}
              >
                <div className="flex justify-between items-start w-full">
                  <span className={`p-2 rounded-xl ${role === "CUSTOMER" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500"}`}>
                    <User size={18} />
                  </span>
                  {role === "CUSTOMER" && <CheckCircle size={18} className="text-indigo-600" />}
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm leading-none mb-1">Acheteur</h4>
                  <p className="text-slate-400 text-[11px] font-medium leading-tight">Je veux réserver des places</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole("ORGANIZER")}
                className={`p-4 rounded-2xl border-2 text-left transition-all relative overflow-hidden flex flex-col justify-between h-28 ${
                  role === "ORGANIZER"
                    ? "border-indigo-600 bg-indigo-50/50 shadow-md shadow-indigo-600/5"
                    : "border-slate-200 bg-white/50 hover:border-slate-300 hover:scale-[1.02]"
                }`}
              >
                <div className="flex justify-between items-start w-full">
                  <span className={`p-2 rounded-xl ${role === "ORGANIZER" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500"}`}>
                    <CheckCircle size={18} />
                  </span>
                  {role === "ORGANIZER" && <CheckCircle size={18} className="text-indigo-600" />}
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm leading-none mb-1">Organisateur</h4>
                  <p className="text-slate-400 text-[11px] font-medium leading-tight">Je veux publier et vendre</p>
                </div>
              </button>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5 ml-1">
                Nom complet
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  <User size={18} />
                </div>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Jean Dupont"
                  className="w-full pl-11 pr-4 py-3.5 bg-white/80 border border-slate-200 rounded-2xl text-slate-900 font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5 ml-1">
                Adresse Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  <Mail size={18} />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@exemple.com"
                  className="w-full pl-11 pr-4 py-3.5 bg-white/80 border border-slate-200 rounded-2xl text-slate-900 font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5 ml-1">
                Mot de passe
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  <Lock size={18} />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-4 py-3.5 bg-white/80 border border-slate-200 rounded-2xl text-slate-900 font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 bg-indigo-600 hover:bg-indigo-700 text-white py-4 px-6 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-600/20 active:scale-98 disabled:opacity-50 disabled:pointer-events-none group"
            >
              {loading ? (
                <Loader className="animate-spin" size={20} />
              ) : (
                <>
                  Créer mon compte
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <p className="text-slate-500 font-medium text-sm">
              Déjà un compte ?{" "}
              <Link to="/login" className="text-indigo-600 font-bold hover:underline">
                Se connecter
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
