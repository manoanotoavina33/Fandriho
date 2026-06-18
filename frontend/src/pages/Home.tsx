import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { Search, Calendar, MapPin, Tag, ArrowRight, Loader, X, Ticket, Check } from "lucide-react";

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

export default function Home({ user }: { user: any }) {
  const navigate = useNavigate();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Booking Flow State
  const [bookingEvent, setBookingEvent] = useState<Event | null>(null);
  const [selectedTier, setSelectedTier] = useState<TicketTier | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const response = await api.get("/events");
      setEvents(response.data);
    } catch (error) {
      console.error("Erreur lors de la récupération des événements :", error);
      // Fallback on mock data if API is not fully loaded / database is empty
    } finally {
      setLoading(false);
    }
  };

  const categories = ["All", "Concert", "Festival", "Salon", "Sport"];

  // Filter events based on search and category
  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      selectedCategory === "All" || event.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const handleOpenBooking = (event: Event) => {
    if (!user) {
      // If not logged in, redirect to login
      navigate("/login");
      return;
    }
    setBookingEvent(event);
    setSelectedTier(event.tiers[0] || null);
    setQuantity(1);
    setBookingError("");
    setBookingSuccess(false);
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingEvent || !selectedTier) return;

    setBookingLoading(true);
    setBookingError("");

    try {
      await api.post("/events/bookings/create", {
        eventId: bookingEvent.id,
        tierId: selectedTier.id,
        quantity: quantity,
      });

      setBookingSuccess(true);
      setTimeout(() => {
        setBookingEvent(null);
        navigate("/dashboard");
      }, 2000);
    } catch (err: any) {
      setBookingError(
        err.response?.data?.message || "Impossible de finaliser la réservation."
      );
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="px-4 py-8 max-w-7xl mx-auto">
      {/* Hero Section */}
      <section className="flex flex-col items-center justify-center py-20 text-center relative overflow-hidden animate-fade-in-up">
        {/* Decorative elements */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -z-10"></div>

        <div className="bg-indigo-50 px-4 py-1.5 rounded-full mb-6 border border-indigo-100 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-indigo-600 animate-ping"></span>
          <span className="text-indigo-700 text-xs font-black uppercase tracking-wider">
            Plateforme de billetterie malagasy
          </span>
        </div>

        <h2 className="text-5xl md:text-6xl font-black text-slate-900 mb-6 max-w-4xl leading-[1.15] tracking-tight">
          Vivez les meilleurs <span className="text-indigo-600 italic">moments</span> de l'année.
        </h2>
        <p className="text-lg text-slate-500 max-w-2xl mb-10 font-medium leading-relaxed">
          Réservez vos places en quelques clics pour les concerts, festivals et salons les plus attendus à Madagascar.
        </p>

        {/* Search and Filter Bar */}
        <div className="w-full max-w-2xl bg-white p-3 rounded-3xl border border-slate-200 shadow-xl flex flex-col md:flex-row gap-3">
          <div className="flex-grow flex items-center px-3 gap-2 border-b md:border-b-0 md:border-r border-slate-100 pb-3 md:pb-0">
            <Search className="text-slate-400 shrink-0" size={20} />
            <input
              type="text"
              placeholder="Rechercher un artiste, concert, lieu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent border-none focus:outline-none text-slate-800 font-medium placeholder-slate-400"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto py-1 px-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all shrink-0 active:scale-95 ${
                  selectedCategory === cat
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10"
                    : "bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {cat === "All" ? "Tout" : cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Events Listing Section */}
      <section className="py-12 border-t border-slate-100 mt-8 animate-fade-in-up">
        <div className="flex justify-between items-end mb-10">
          <div>
            <h3 className="text-3xl font-black text-slate-900 tracking-tight">Événements à venir</h3>
            <p className="text-slate-400 font-medium mt-1">Ne manquez pas ces rendez-vous exceptionnels.</p>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader className="animate-spin text-indigo-600" size={32} />
            <p className="text-slate-400 font-medium">Chargement des événements...</p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="bg-slate-50 rounded-3xl border border-slate-200 p-16 text-center">
            <p className="text-slate-500 font-bold text-lg">Aucun événement ne correspond à vos critères.</p>
            <p className="text-slate-400 text-sm mt-1">Essayez une autre recherche ou catégorie.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredEvents.map((event) => {
              // Trouver le prix de départ
              const startingPrice = event.tiers.length > 0 
                ? Math.min(...event.tiers.map((t) => t.price)) 
                : 0;

              return (
                <div
                  key={event.id}
                  className="group bg-white rounded-3xl overflow-hidden border border-slate-200/80 hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 cursor-pointer flex flex-col justify-between shadow-sm"
                >
                  <div>
                    <div className="relative h-60 overflow-hidden bg-slate-100">
                      {event.image ? (
                        <img
                          src={event.image}
                          alt={event.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400 bg-indigo-50">
                          <Calendar size={48} />
                        </div>
                      )}
                      <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-2xl shadow-sm">
                        <span className="text-slate-900 font-black text-xs">
                          Dès {startingPrice.toLocaleString()} Ar
                        </span>
                      </div>
                      <div className="absolute top-4 right-4 bg-indigo-600/90 backdrop-blur-md px-3 py-1.5 rounded-2xl shadow-sm text-white text-[10px] font-black uppercase tracking-wider">
                        {event.category}
                      </div>
                    </div>

                    <div className="p-6">
                      <div className="text-indigo-600 font-black text-xs uppercase tracking-widest mb-2.5">
                        {new Date(event.date).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </div>
                      <h4 className="text-2xl font-black text-slate-900 mb-3 leading-tight group-hover:text-indigo-600 transition-colors">
                        {event.title}
                      </h4>
                      <p className="text-slate-500 text-sm font-medium line-clamp-2 mb-4 leading-relaxed">
                        {event.description}
                      </p>
                      
                      <div className="flex items-center text-slate-400 font-bold text-xs gap-1.5">
                        <MapPin size={16} />
                        {event.location}
                      </div>
                    </div>
                  </div>

                  <div className="p-6 pt-0">
                    <button
                      onClick={() => handleOpenBooking(event)}
                      className="w-full bg-slate-50 group-hover:bg-indigo-600 group-hover:text-white text-slate-700 py-3.5 rounded-2xl font-bold flex items-center justify-center gap-1.5 transition-all duration-300 active:scale-98"
                    >
                      Réserver maintenant
                      <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform duration-300" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* --- MODAL DE RÉSERVATION (BOOKING MODAL) --- */}
      {bookingEvent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md border border-slate-100 overflow-hidden">
            {/* Header */}
            <div className="p-5 bg-indigo-600 text-white flex justify-between items-center">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest bg-indigo-500 px-3 py-1 rounded-full">
                  Réservation en cours
                </span>
                <h3 className="text-xl font-black mt-2 leading-tight">{bookingEvent.title}</h3>
              </div>
              <button
                onClick={() => setBookingEvent(null)}
                className="p-1.5 hover:bg-indigo-500 rounded-xl text-indigo-100 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {bookingSuccess ? (
                <div className="flex flex-col items-center justify-center py-8 text-center animate-fade-in">
                  <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-4 border border-emerald-100">
                    <Check size={32} />
                  </div>
                  <h4 className="text-xl font-black text-slate-900">Réservation Validée !</h4>
                  <p className="text-slate-500 font-medium mt-1">
                    Redirection vers votre espace client...
                  </p>
                </div>
              ) : (
                <form onSubmit={handleConfirmBooking} className="space-y-5">
                  {bookingError && (
                    <div className="p-4 bg-rose-50 border-l-4 border-rose-500 text-rose-700 text-sm font-semibold rounded-r-xl">
                      {bookingError}
                    </div>
                  )}

                  {/* Choix de la catégorie */}
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      Catégorie de Billet
                    </label>
                    <div className="space-y-2.5">
                      {bookingEvent.tiers.map((tier) => (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() => {
                            setSelectedTier(tier);
                            setQuantity(1);
                          }}
                          className={`w-full p-4 rounded-2xl border-2 text-left transition-all flex justify-between items-center ${
                            selectedTier?.id === tier.id
                              ? "border-indigo-600 bg-indigo-50/40 shadow-sm"
                              : "border-slate-100 bg-slate-50/50 hover:border-slate-200"
                          }`}
                          disabled={tier.capacity <= 0}
                        >
                          <div>
                            <span className="font-bold text-slate-900 block">{tier.name}</span>
                            <span className="text-slate-400 text-xs font-semibold">
                              {tier.capacity > 0 
                                ? `${tier.capacity} places disponibles` 
                                : "Épuisé"}
                            </span>
                          </div>
                          <span className={`font-black ${selectedTier?.id === tier.id ? "text-indigo-600" : "text-slate-700"}`}>
                            {tier.price.toLocaleString()} Ar
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Quantité */}
                  {selectedTier && (
                    <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <div>
                        <span className="text-sm font-bold text-slate-700 block">Nombre de places</span>
                        <span className="text-slate-400 text-[11px] font-semibold">Maximum 5 par commande</span>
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

                  {/* Total */}
                  {selectedTier && (
                    <div className="flex justify-between items-end pt-3 border-t border-slate-100">
                      <span className="text-slate-400 font-bold text-sm">Montant Total</span>
                      <span className="text-2xl font-black text-indigo-600">
                        {(selectedTier.price * quantity).toLocaleString()} Ar
                      </span>
                    </div>
                  )}

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={bookingLoading || !selectedTier || selectedTier.capacity <= 0}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-600/10 active:scale-98 disabled:opacity-50 disabled:pointer-events-none"
                  >
                    {bookingLoading ? (
                      <Loader className="animate-spin" size={20} />
                    ) : (
                      <>
                        Confirmer ma réservation
                        <Check size={18} />
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
