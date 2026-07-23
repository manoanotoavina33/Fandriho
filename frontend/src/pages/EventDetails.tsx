import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../services/api";
import { 
  Calendar, MapPin, Tag, User, Loader, ArrowLeft, Ticket, 
  CheckCircle, CreditCard, Smartphone, Check, QrCode, Printer 
} from "lucide-react";

interface TicketTier {
  id: string;
  name: string;
  price: number;
  capacity: number;
}

interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  category: string;
  image?: string;
  tiers: TicketTier[];
  organizer: {
    name: string;
    email: string;
  };
}

export default function EventDetails({ user }: { user: any }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);

  // Checkout Form State
  const [selectedTier, setSelectedTier] = useState<TicketTier | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("MVOLA"); // MVOLA, ORANGE, AIRTEL, CARD

  // Booking Flow State
  const [checkoutStep, setCheckoutStep] = useState<"SELECT" | "PAYMENT_SIMULATION" | "SUCCESS">("SELECT");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [generatedBooking, setGeneratedBooking] = useState<any>(null);
  const [countdown, setCountdown] = useState(10); // Simulation countdown

  useEffect(() => {
    fetchEventDetails();
  }, [id]);

  useEffect(() => {
    // Populate user info if user logs in later
    if (user) {
      if (!name) setName(user.name || "");
      if (!email) setEmail(user.email || "");
    }
  }, [user]);

  const fetchEventDetails = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/events/${id}`);
      setEvent(response.data);
      if (response.data.tiers && response.data.tiers.length > 0) {
        setSelectedTier(response.data.tiers[0]);
      }
    } catch (error) {
      console.error("Erreur de chargement de l'événement :", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate("/login");
      return;
    }
    if (!name || !email || !phone) {
      setBookingError("Veuillez remplir tous les champs de contact.");
      return;
    }
    if (!selectedTier) {
      setBookingError("Veuillez choisir une catégorie de billet.");
      return;
    }

    setBookingError("");
    setCheckoutStep("PAYMENT_SIMULATION");
    setCountdown(10);
  };

  // Run a fake USSD payment approval simulation
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (checkoutStep === "PAYMENT_SIMULATION" && countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    } else if (checkoutStep === "PAYMENT_SIMULATION" && countdown === 0) {
      // Auto-validate after countdown if not clicked
      processBookingCreation();
    }
    return () => clearTimeout(timer);
  }, [checkoutStep, countdown]);

  const processBookingCreation = async () => {
    if (!event || !selectedTier) return;
    setBookingLoading(true);
    setBookingError("");
    try {
      const response = await api.post("/events/bookings/create", {
        eventId: event.id,
        tierId: selectedTier.id,
        quantity,
        phone,
      });
      setGeneratedBooking(response.data.booking);
      setCheckoutStep("SUCCESS");
    } catch (err: any) {
      setBookingError(err.response?.data?.message || "Impossible de finaliser le paiement.");
      setCheckoutStep("SELECT");
    } finally {
      setBookingLoading(false);
    }
  };

  const getPaymentMethodLabel = () => {
    switch (paymentMethod) {
      case "MVOLA": return "Mvola (Telma)";
      case "ORANGE": return "Orange Money";
      case "AIRTEL": return "Airtel Money";
      case "CARD": return "Carte Bancaire";
      default: return "";
    }
  };

  const getPaymentMethodColor = () => {
    switch (paymentMethod) {
      case "MVOLA": return "bg-amber-500 text-white";
      case "ORANGE": return "bg-orange-600 text-white";
      case "AIRTEL": return "bg-rose-600 text-white";
      default: return "bg-indigo-600 text-white";
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader className="animate-spin text-indigo-600" size={40} />
        <p className="text-slate-500 font-semibold">Chargement de l'événement...</p>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-md mx-auto py-16 text-center px-4">
        <h3 className="text-2xl font-black text-slate-800">Événement non trouvé</h3>
        <p className="text-slate-400 mt-2">Cet événement n'existe pas ou a été supprimé.</p>
        <Link to="/" className="mt-6 inline-flex items-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-2xl font-bold">
          <ArrowLeft size={16} /> Retour à l'accueil
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* 1. HERO BANNER STYLE TICKETPLACE */}
      <div className="relative h-[300px] md:h-[400px] overflow-hidden bg-slate-900">
        <div 
          className="absolute inset-0 bg-cover bg-center blur-2xl opacity-40 scale-110" 
          style={{ backgroundImage: `url(${event.image || ""})` }}
        ></div>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/60 to-transparent"></div>
        
        {/* Banner Content Container */}
        <div className="max-w-7xl mx-auto px-4 h-full flex flex-col justify-end pb-8 relative z-10">
          <div className="flex flex-col md:flex-row gap-6 items-end">
            <div className="w-full md:w-56 h-40 md:h-56 bg-slate-100 rounded-2xl overflow-hidden shadow-2xl shrink-0 border border-white/10">
              {event.image ? (
                <img src={event.image} alt={event.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 bg-indigo-50">
                  <Calendar size={48} />
                </div>
              )}
            </div>
            
            <div className="space-y-3 pb-2">
              <span className="bg-indigo-600 text-white text-[10px] font-black px-3 py-1.5 rounded-full uppercase tracking-widest inline-block">
                {event.category}
              </span>
              <h2 className="text-3xl md:text-5xl font-black text-white leading-tight tracking-tight">
                {event.title}
              </h2>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-slate-300 text-sm font-semibold">
                <span className="flex items-center gap-1.5">
                  <Calendar size={16} className="text-indigo-400" />
                  {new Date(event.date).toLocaleDateString("fr-FR", {
                    day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit"
                  })}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin size={16} className="text-indigo-400" />
                  {event.location}
                </span>
                <span className="flex items-center gap-1.5">
                  <User size={16} className="text-indigo-400" />
                  Organisé par {event.organizer.name}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. BODY GRID */}
      <div className="max-w-7xl mx-auto px-4 mt-8">
        <Link to="/" className="inline-flex items-center gap-1.5 text-slate-500 hover:text-indigo-600 font-bold text-sm mb-6">
          <ArrowLeft size={16} /> Retour aux événements
        </Link>

        {checkoutStep === "SUCCESS" && generatedBooking ? (
          /* SUCCESS VIEW - SHOW TICKETS */
          <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200/80 shadow-2xl p-8 text-center animate-fade-in-up mt-8">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-6 mx-auto border border-emerald-100 animate-float-1">
              <Check size={36} />
            </div>
            <h3 className="text-3xl font-black text-slate-950">Achat Réussi !</h3>
            <p className="text-slate-500 font-medium mt-2">
              Votre billet a été généré et validé via votre paiement {getPaymentMethodLabel()}.
            </p>
            
            {/* Ticket Card Component */}
            <div className="my-8 max-w-sm mx-auto bg-slate-50 rounded-3xl border border-slate-200 overflow-hidden text-left shadow-md">
              <div className={`p-5 text-center ${getPaymentMethodColor()}`}>
                <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full border border-white/20">
                  Ticket Officiel
                </span>
                <h4 className="text-xl font-black mt-3 leading-tight">{event.title}</h4>
              </div>
              <div className="p-6 space-y-6">
                <div className="flex justify-center bg-white p-4 rounded-2xl border border-slate-100 shadow-inner">
                  <div className="text-center">
                    <QrCode size={160} className="mx-auto text-slate-900" />
                    <span className="font-mono text-[10px] text-slate-400 tracking-wider block mt-2">
                      {generatedBooking.qrCode}
                    </span>
                  </div>
                </div>
                
                {/* Details Table */}
                <div className="space-y-2.5 text-xs font-semibold">
                  <div className="flex justify-between border-b border-slate-150 pb-2">
                    <span className="text-slate-400">Titulaire</span>
                    <span className="text-slate-800 font-bold">{name}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-150 pb-2">
                    <span className="text-slate-400">Numéro Mobile Money</span>
                    <span className="text-slate-800 font-mono">{phone}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-150 pb-2">
                    <span className="text-slate-400">Catégorie</span>
                    <span className="text-indigo-600 font-black">{selectedTier?.name} (x{quantity})</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-150 pb-2">
                    <span className="text-slate-400">Lieu</span>
                    <span className="text-slate-800 truncate max-w-[170px]">{event.location}</span>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span className="text-slate-400">Total Payé</span>
                    <span className="text-slate-950 font-black">{generatedBooking.totalAmount.toLocaleString()} Ar</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <button 
                onClick={() => window.print()}
                className="flex items-center justify-center gap-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-6 py-3.5 rounded-2xl font-bold transition-all"
              >
                <Printer size={18} />
                Imprimer le Billet
              </button>
              <Link 
                to="/dashboard"
                className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3.5 rounded-2xl font-bold transition-all shadow-lg shadow-indigo-600/10"
              >
                Aller au tableau de bord
              </Link>
            </div>
          </div>
        ) : (
          /* REGULAR PAGE GRID */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Column - Information & Details */}
            <div className="lg:col-span-7 space-y-8">
              
              {/* Event Description Card */}
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-sm space-y-6">
                <h3 className="text-2xl font-black text-slate-950">À propos de l'événement</h3>
                <div className="text-slate-600 font-medium leading-relaxed whitespace-pre-wrap">
                  {event.description}
                </div>
              </div>

              {/* Event Organizer / Info Card */}
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-sm space-y-4">
                <h3 className="text-xl font-black text-slate-950">Informations Complémentaires</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm font-semibold">
                  <div className="flex gap-3 items-start">
                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                      <Calendar size={18} />
                    </div>
                    <div>
                      <span className="text-slate-400 block text-xs">Date de l'événement</span>
                      <span className="text-slate-700 mt-0.5 block">
                        {new Date(event.date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-3 items-start">
                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                      <MapPin size={18} />
                    </div>
                    <div>
                      <span className="text-slate-400 block text-xs">Lieu</span>
                      <span className="text-slate-700 mt-0.5 block">{event.location}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Booking & Checkout Selector (Sticky) */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-xl space-y-6 sticky top-24">
                <h3 className="text-2xl font-black text-slate-950">Achat de Ticket</h3>

                {bookingError && (
                  <div className="p-4 bg-rose-50 border-l-4 border-rose-500 text-rose-700 text-sm font-semibold rounded-r-xl">
                    {bookingError}
                  </div>
                )}

                <form onSubmit={handleCheckoutSubmit} className="space-y-6">
                  
                  {/* Category Selector */}
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-3 ml-1">
                      1. Sélectionnez une catégorie *
                    </label>
                    <div className="space-y-2.5">
                      {event.tiers.map((tier) => (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() => {
                            setSelectedTier(tier);
                            setQuantity(1);
                          }}
                          className={`w-full p-4 rounded-2xl border-2 text-left transition-all flex justify-between items-center ${
                            selectedTier?.id === tier.id
                              ? "border-indigo-600 bg-indigo-50/30 shadow-sm"
                              : "border-slate-100 bg-slate-50/50 hover:border-slate-250"
                          }`}
                          disabled={tier.capacity <= 0}
                        >
                          <div>
                            <span className="font-bold text-slate-950 block">{tier.name}</span>
                            <span className="text-slate-400 text-xs font-semibold">
                              {tier.capacity > 0 ? `${tier.capacity} billets restants` : "Complet"}
                            </span>
                          </div>
                          <span className={`font-black ${selectedTier?.id === tier.id ? "text-indigo-600" : "text-slate-800"}`}>
                            {tier.price.toLocaleString()} Ar
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Quantity Selector */}
                  {selectedTier && (
                    <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <div>
                        <span className="text-sm font-bold text-slate-700 block">2. Nombre de places</span>
                        <span className="text-slate-400 text-[10px] font-semibold">Limite de 5 par commande</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setQuantity(Math.max(1, quantity - 1))}
                          className="w-9 h-9 bg-white border border-slate-200 rounded-xl font-black text-slate-600 hover:bg-slate-100 flex items-center justify-center active:scale-95"
                        >
                          -
                        </button>
                        <span className="font-bold text-slate-900 text-lg w-6 text-center">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => setQuantity(Math.min(Math.min(5, selectedTier.capacity), quantity + 1))}
                          className="w-9 h-9 bg-white border border-slate-200 rounded-xl font-black text-slate-600 hover:bg-slate-100 flex items-center justify-center active:scale-95"
                          disabled={quantity >= selectedTier.capacity}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Contact Info Form */}
                  <div className="space-y-4 pt-2 border-t border-slate-100">
                    <label className="block text-sm font-bold text-slate-700 ml-1">
                      3. Informations de contact
                    </label>

                    <div>
                      <input
                        type="text"
                        placeholder="Nom complet"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-semibold placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm"
                        required
                      />
                    </div>

                    <div>
                      <input
                        type="email"
                        placeholder="Adresse Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-semibold placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm"
                        required
                      />
                    </div>

                    <div>
                      <input
                        type="tel"
                        placeholder="Numéro Mobile Money (Mvola, Orange, Airtel)"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-semibold placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm font-mono"
                        required
                      />
                    </div>
                  </div>

                  {/* Payment Method Selector */}
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <label className="block text-sm font-bold text-slate-700 ml-1">
                      4. Mode de Paiement *
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("MVOLA")}
                        className={`p-3 rounded-2xl border-2 flex items-center justify-center gap-2 font-bold text-xs transition-all ${
                          paymentMethod === "MVOLA"
                            ? "border-amber-500 bg-amber-50/40 text-amber-700"
                            : "border-slate-100 bg-slate-50/50 hover:border-slate-200"
                        }`}
                      >
                        <Smartphone size={16} />
                        Mvola
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("ORANGE")}
                        className={`p-3 rounded-2xl border-2 flex items-center justify-center gap-2 font-bold text-xs transition-all ${
                          paymentMethod === "ORANGE"
                            ? "border-orange-500 bg-orange-50/40 text-orange-700"
                            : "border-slate-100 bg-slate-50/50 hover:border-slate-200"
                        }`}
                      >
                        <Smartphone size={16} />
                        Orange Money
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("AIRTEL")}
                        className={`p-3 rounded-2xl border-2 flex items-center justify-center gap-2 font-bold text-xs transition-all ${
                          paymentMethod === "AIRTEL"
                            ? "border-rose-500 bg-rose-50/40 text-rose-700"
                            : "border-slate-100 bg-slate-50/50 hover:border-slate-200"
                        }`}
                      >
                        <Smartphone size={16} />
                        Airtel Money
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("CARD")}
                        className={`p-3 rounded-2xl border-2 flex items-center justify-center gap-2 font-bold text-xs transition-all ${
                          paymentMethod === "CARD"
                            ? "border-indigo-600 bg-indigo-50/40 text-indigo-700"
                            : "border-slate-100 bg-slate-50/50 hover:border-slate-200"
                        }`}
                      >
                        <CreditCard size={16} />
                        Carte Bancaire
                      </button>
                    </div>
                  </div>

                  {/* Summary amount */}
                  {selectedTier && (
                    <div className="flex justify-between items-end pt-4 border-t border-slate-100">
                      <span className="text-slate-400 font-bold text-sm">Montant Total</span>
                      <span className="text-2xl font-black text-indigo-600">
                        {(selectedTier.price * quantity).toLocaleString()} Ar
                      </span>
                    </div>
                  )}

                  {/* Submit Checkout Button */}
                  <button
                    type="submit"
                    disabled={!selectedTier || selectedTier.capacity <= 0}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-600/10 active:scale-98"
                  >
                    {!user ? "Se connecter pour réserver" : "Acheter mon billet"}
                  </button>

                </form>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* --- PAYMENT SIMULATOR MODAL (USSD / PAYMENT PUSH SIMULATION) --- */}
      {checkoutStep === "PAYMENT_SIMULATION" && selectedTier && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 text-white rounded-3xl shadow-2xl w-full max-w-sm border border-slate-800 overflow-hidden flex flex-col p-6 space-y-6 text-center">
            
            <div className="space-y-2">
              <span className="w-10 h-10 bg-indigo-500/20 text-indigo-400 rounded-full flex items-center justify-center mx-auto border border-indigo-500/10">
                <Smartphone size={20} />
              </span>
              <h3 className="text-xl font-black tracking-tight">Paiement Mobile</h3>
              <p className="text-slate-400 text-xs font-semibold px-4">
                Une notification PUSH de validation a été envoyée sur votre téléphone.
              </p>
            </div>

            {/* Phone Screen Mockup */}
            <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800 text-left space-y-4">
              <div className="flex justify-between items-center text-[10px] text-slate-500 font-bold tracking-widest border-b border-slate-900 pb-2">
                <span>SIMULATEUR DE TRANSACTION</span>
                <span className="text-amber-500 animate-pulse">EN ATTENTE</span>
              </div>
              <div className="text-sm font-semibold text-slate-300 space-y-2">
                <p>
                  Opérateur : <span className="text-white font-bold">{getPaymentMethodLabel()}</span>
                </p>
                <p>
                  Numéro : <span className="text-white font-mono">{phone}</span>
                </p>
                <p>
                  Montant : <span className="text-indigo-400 font-black">{(selectedTier.price * quantity).toLocaleString()} Ar</span>
                </p>
              </div>
              
              {/* Fake USSD Prompt */}
              <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 text-xs font-medium space-y-2 mt-4">
                <p className="text-white font-semibold">Taper votre code secret pour payer FANDRIHO ticket.</p>
                <div className="flex gap-2">
                  <input 
                    type="password" 
                    value="••••" 
                    disabled 
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-center tracking-widest" 
                  />
                </div>
              </div>
            </div>

            {/* Countdown Spinner */}
            <div className="flex flex-col items-center gap-2">
              <Loader className="animate-spin text-indigo-500" size={24} />
              <p className="text-slate-400 text-[11px] font-bold">
                Validation automatique dans <span className="text-white">{countdown} secondes</span>...
              </p>
            </div>

            <button
              onClick={processBookingCreation}
              disabled={bookingLoading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-xl font-bold transition-all text-xs"
            >
              {bookingLoading ? "Validation..." : "Forcer la validation (Simuler l'accord)"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
