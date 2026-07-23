import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { 
  Calendar, MapPin, Tag, Plus, Edit2, Trash2, Users, DollarSign, 
  Ticket, QrCode, LogOut, Loader, X, ChevronRight, FileText 
} from "lucide-react";

interface TicketTier {
  id?: string;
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
  organizerId: string;
  tiers: TicketTier[];
}

interface Booking {
  id: string;
  quantity: number;
  totalAmount: number;
  paymentStatus: string;
  qrCode: string;
  createdAt: string;
  event: {
    title: string;
    date: string;
    location: string;
    image?: string;
  };
  tier: {
    name: string;
    price: number;
  };
  user?: {
    name: string;
    email: string;
  };
}

export default function Dashboard({ user, onLogout }: { user: any; onLogout: () => void }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<Event[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedEventBookings, setSelectedEventBookings] = useState<Booking[]>([]);
  const [selectedEventForBookings, setSelectedEventForBookings] = useState<Event | null>(null);
  
  // Modals and Forms
  const [showEventModal, setShowEventModal] = useState(false);
  const [showBookingsModal, setShowBookingsModal] = useState(false);
  const [showTicketModal, setShowTicketModal] = useState<Booking | null>(null);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);

  // Form State for Event creation/edit
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    date: "",
    location: "",
    category: "Concert",
    image: "",
    tiers: [{ name: "Simple", price: 10000, capacity: 100 }] as TicketTier[]
  });

  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    loadDashboardData();
  }, [user]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      if (user.role === "ORGANIZER" || user.role === "ADMIN") {
        // Load all events (in a production setting we'd filter by organizer in SQL, but for now we get all and filter locally or let organizers manage all)
        const response = await api.get("/events");
        // Filter events created by the logged-in organizer
        const userEvents = response.data.filter((e: Event) => e.organizerId === user.id || user.role === "ADMIN");
        setEvents(userEvents);
      } else {
        // Load bookings for client
        const response = await api.get("/events/my/bookings");
        setBookings(response.data);
      }
    } catch (error) {
      console.error("Erreur de chargement du dashboard :", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogoutClick = () => {
    localStorage.removeItem("fandriho_token");
    localStorage.removeItem("fandriho_user");
    onLogout();
    navigate("/");
  };

  // --- CRUD EVENT HANDLERS ---
  
  const openCreateModal = () => {
    setEditingEvent(null);
    setFormData({
      title: "",
      description: "",
      date: "",
      location: "",
      category: "Concert",
      image: "",
      tiers: [{ name: "Simple", price: 15000, capacity: 500 }]
    });
    setFormError("");
    setShowEventModal(true);
  };

  const openEditModal = (event: Event) => {
    setEditingEvent(event);
    // Format date for datetime-local input (YYYY-MM-DDTHH:MM)
    const formattedDate = new Date(event.date).toISOString().slice(0, 16);
    setFormData({
      title: event.title,
      description: event.description,
      date: formattedDate,
      location: event.location,
      category: event.category,
      image: event.image || "",
      tiers: event.tiers.map(t => ({ id: t.id, name: t.name, price: t.price, capacity: t.capacity }))
    });
    setFormError("");
    setShowEventModal(true);
  };

  const handleAddTierField = () => {
    setFormData({
      ...formData,
      tiers: [...formData.tiers, { name: "", price: 0, capacity: 0 }]
    });
  };

  const handleRemoveTierField = (index: number) => {
    const updatedTiers = formData.tiers.filter((_, i) => i !== index);
    setFormData({ ...formData, tiers: updatedTiers });
  };

  const handleTierChange = (index: number, field: keyof TicketTier, value: any) => {
    const updatedTiers = [...formData.tiers];
    updatedTiers[index] = {
      ...updatedTiers[index],
      [field]: field === "price" || field === "capacity" ? Number(value) : value
    };
    setFormData({ ...formData, tiers: updatedTiers });
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.description || !formData.date || !formData.location) {
      setFormError("Veuillez remplir tous les champs obligatoires.");
      return;
    }

    // Validation des tiers
    for (const tier of formData.tiers) {
      if (!tier.name || tier.price < 0 || tier.capacity <= 0) {
        setFormError("Veuillez remplir correctement les catégories de billets.");
        return;
      }
    }

    setFormError("");
    setFormLoading(true);

    try {
      if (editingEvent) {
        // Edit event
        await api.put(`/events/${editingEvent.id}`, formData);
      } else {
        // Create event
        await api.post("/events", formData);
      }
      setShowEventModal(false);
      loadDashboardData();
    } catch (err: any) {
      setFormError(err.response?.data?.message || "Impossible de sauvegarder l'événement.");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cet événement ? Toutes les réservations associées seront effacées.")) {
      return;
    }
    try {
      await api.delete(`/events/${eventId}`);
      loadDashboardData();
    } catch (error) {
      console.error("Erreur lors de la suppression :", error);
      alert("Impossible de supprimer l'événement.");
    }
  };

  // --- BOOKINGS / ATTENDEES VIEW (CONTACTS) ---

  const viewEventBookings = async (event: Event) => {
    setSelectedEventForBookings(event);
    setLoading(true);
    try {
      const response = await api.get(`/events/${event.id}/bookings`);
      setSelectedEventBookings(response.data);
      setShowBookingsModal(true);
    } catch (error) {
      console.error("Erreur de chargement des réservations :", error);
      alert("Impossible de charger les réservations.");
    } finally {
      setLoading(false);
    }
  };

  // Calculate stats for organizer dashboard
  const totalEventsCount = events.length;
  const totalRevenue = events.reduce((sum, e) => {
    // Ideally we fetch all bookings. For mock stats, we will calculate based on retrieved bookings if we have them.
    return sum; // Handled dynamically if needed, or calculated below
  }, 0);

  if (loading && events.length === 0 && bookings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader className="animate-spin text-indigo-600" size={40} />
        <p className="text-slate-500 font-semibold">Chargement de votre espace...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header Dashboard */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-8 mb-8 animate-fade-in-up">
        <div>
          <span className="bg-indigo-50 text-indigo-700 text-xs font-black px-4 py-1.5 rounded-full uppercase tracking-wider">
            Espace {user.role === "ORGANIZER" ? "Organisateur" : user.role === "ADMIN" ? "Administrateur" : "Client"}
          </span>
          <h2 className="text-3xl font-black text-slate-900 mt-2">
            Bonjour, <span className="text-indigo-600">{user.name || user.email}</span>
          </h2>
          <p className="text-slate-500 font-medium">Bienvenue sur votre tableau de bord Fandriho.</p>
        </div>
        <button
          onClick={handleLogoutClick}
          className="flex items-center gap-2 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-700 px-5 py-3 rounded-2xl font-bold transition-all active:scale-95"
        >
          <LogOut size={18} />
          Se déconnecter
        </button>
      </div>

      {/* --- DASHBOARD ORGANISATEUR --- */}
      {(user.role === "ORGANIZER" || user.role === "ADMIN") && (
        <div className="space-y-10 animate-fade-in-up">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex items-center gap-5">
              <div className="p-4 bg-indigo-50 rounded-2xl text-indigo-600">
                <Calendar size={24} />
              </div>
              <div>
                <p className="text-slate-400 text-sm font-bold uppercase tracking-wider">Mes Événements</p>
                <h3 className="text-3xl font-black text-slate-900 mt-1">{totalEventsCount}</h3>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex items-center gap-5">
              <div className="p-4 bg-emerald-50 rounded-2xl text-emerald-600">
                <DollarSign size={24} />
              </div>
              <div>
                <p className="text-slate-400 text-sm font-bold uppercase tracking-wider">Revenus Générés</p>
                <h3 className="text-3xl font-black text-slate-900 mt-1">Calculé via API</h3>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex items-center gap-5">
              <div className="p-4 bg-amber-50 rounded-2xl text-amber-600">
                <Users size={24} />
              </div>
              <div>
                <p className="text-slate-400 text-sm font-bold uppercase tracking-wider">Rôle Principal</p>
                <h3 className="text-3xl font-black text-slate-900 mt-1">{user.role}</h3>
              </div>
            </div>
          </div>

          {/* Section Événements */}
          <div>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-black text-slate-900">Mes Événements Créés</h3>
              <button
                onClick={openCreateModal}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-md active:scale-95"
              >
                <Plus size={18} />
                Créer un événement
              </button>
            </div>

            {events.length === 0 ? (
              <div className="bg-white rounded-3xl border-2 border-dashed border-slate-200 p-12 text-center">
                <p className="text-slate-500 font-bold text-lg">Vous n'avez pas encore créé d'événement.</p>
                <p className="text-slate-400 text-sm mt-1">Publiez votre premier concert ou festival dès maintenant !</p>
                <button
                  onClick={openCreateModal}
                  className="mt-6 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-2xl font-bold inline-flex items-center gap-2 transition-all shadow-md active:scale-95"
                >
                  <Plus size={18} />
                  Créer un événement
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {events.map((event) => (
                  <div key={event.id} className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                    <div className="relative h-48 bg-slate-100">
                      {event.image ? (
                        <img src={event.image} alt={event.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400 bg-indigo-50">
                          <Calendar size={40} />
                        </div>
                      )}
                      <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl text-xs font-bold text-slate-900">
                        {event.category}
                      </div>
                    </div>
                    <div className="p-6 flex-grow flex flex-col justify-between">
                      <div>
                        <h4 className="text-xl font-black text-slate-900 leading-tight mb-2">{event.title}</h4>
                        <div className="space-y-2 text-slate-500 text-sm font-medium mb-4">
                          <div className="flex items-center gap-2">
                            <Calendar size={16} className="text-slate-400" />
                            {new Date(event.date).toLocaleDateString("fr-FR", {
                              day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit"
                            })}
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin size={16} className="text-slate-400" />
                            {event.location}
                          </div>
                        </div>
                        {/* Ticket tiers tags */}
                        <div className="flex flex-wrap gap-1.5 mb-6">
                          {event.tiers.map((t, idx) => (
                            <span key={idx} className="bg-slate-50 text-slate-600 border border-slate-100 text-[11px] font-bold px-2 py-1 rounded-lg">
                              {t.name} : {t.price.toLocaleString()} Ar ({t.capacity} places)
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
{user.role === "ORGANIZER" || user.role === "ADMIN" ? (
                        <button
                          onClick={() => viewEventBookings(event)}
                          className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 p-3 rounded-xl font-bold text-xs flex flex-col items-center gap-1 transition-all active:scale-95"
                          title="Voir les réservations et les contacts"
                        >
                          <Users size={16} />
                          <span>Contacts</span>
                        </button>
                      ) : null}
                        <button
                          onClick={() => openEditModal(event)}
                          className="bg-slate-50 hover:bg-slate-100 text-slate-700 p-3 rounded-xl font-bold text-xs flex flex-col items-center gap-1 transition-all active:scale-95"
                          title="Modifier"
                        >
                          <Edit2 size={16} />
                          <span>Modifier</span>
                        </button>
                        <button
                          onClick={() => handleDeleteEvent(event.id)}
                          className="bg-rose-50 hover:bg-rose-100 text-rose-600 p-3 rounded-xl font-bold text-xs flex flex-col items-center gap-1 transition-all active:scale-95"
                          title="Supprimer"
                        >
                          <Trash2 size={16} />
                          <span>Supprimer</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- DASHBOARD CLIENT --- */}
      {user.role === "CUSTOMER" && (
        <div className="space-y-6 animate-fade-in-up">
          <h3 className="text-2xl font-black text-slate-900">Mes Réservations</h3>

          {bookings.length === 0 ? (
            <div className="bg-white rounded-3xl border-2 border-dashed border-slate-200 p-12 text-center">
              <p className="text-slate-500 font-bold text-lg">Vous n'avez pas encore réservé de billets.</p>
              <p className="text-slate-400 text-sm mt-1">Parcourez nos événements et réservez vos places en quelques clics !</p>
              <button
                onClick={() => navigate("/")}
                className="mt-6 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-2xl font-bold inline-flex items-center gap-2 transition-all shadow-md active:scale-95"
              >
                Découvrir les événements
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {bookings.map((booking) => (
                <div key={booking.id} className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm flex flex-col sm:flex-row justify-between">
                  <div className="relative w-full sm:w-40 h-40 sm:h-full bg-slate-100">
                    {booking.event.image ? (
                      <img src={booking.event.image} alt={booking.event.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 bg-indigo-50">
                        <Calendar size={32} />
                      </div>
                    )}
                  </div>
                  <div className="p-6 flex-grow flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <h4 className="text-lg font-black text-slate-900 leading-tight mb-2">{booking.event.title}</h4>
                        <span className="bg-emerald-50 border border-emerald-100 text-emerald-700 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                          {booking.paymentStatus}
                        </span>
                      </div>
                      <div className="space-y-1.5 text-slate-500 text-xs font-semibold mb-4">
                        <div className="flex items-center gap-1.5">
                          <Calendar size={14} className="text-slate-400" />
                          {new Date(booking.event.date).toLocaleDateString("fr-FR")}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin size={14} className="text-slate-400" />
                          {booking.event.location}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Ticket size={14} className="text-slate-400" />
                          Catégorie : <span className="text-indigo-600 font-bold">{booking.tier.name}</span> (x{booking.quantity})
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-2">
                      <div>
                        <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Montant Payé</p>
                        <p className="text-lg font-black text-slate-900">{booking.totalAmount.toLocaleString()} Ar</p>
                      </div>
                      <button
                        onClick={() => setShowTicketModal(booking)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95"
                      >
                        <QrCode size={14} />
                        Mon Billet
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* --- MODAL CRÉATION / ÉDITION ÉVÉNEMENT --- */}
      {showEventModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl border border-slate-100 max-h-[90vh] flex flex-col animate-fade-in">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-2xl font-black text-slate-900">
                {editingEvent ? "Modifier l'événement" : "Créer un nouvel événement"}
              </h3>
              <button onClick={() => setShowEventModal(false)} className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 transition-colors">
                <X size={20} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleFormSubmit} className="flex-grow overflow-y-auto p-6 space-y-5">
              {formError && (
                <div className="p-4 bg-rose-50 border-l-4 border-rose-500 text-rose-700 text-sm font-semibold rounded-r-xl">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">Titre de l'événement *</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Ex: Concert live ..."
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">Catégorie *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  >
                    <option value="Concert">Concert</option>
                    <option value="Festival">Festival</option>
                    <option value="Salon">Salon</option>
                    <option value="Sport">Sport</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">Description *</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Détails de l'événement, artistes invités, conditions d'accès..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-medium h-28 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-none"
                  required
                ></textarea>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">Date et Heure *</label>
                  <input
                    type="datetime-local"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">Lieu / Ville *</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="Ex: Palais des Sports, Antananarivo"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">URL de l'image (Optionnel)</label>
                <input
                  type="text"
                  value={formData.image}
                  onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                />
              </div>

              {/* Billets / Catégories */}
              <div className="border-t border-slate-100 pt-4">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-lg font-bold text-slate-900">Catégories de billets</h4>
                  <button
                    type="button"
                    onClick={handleAddTierField}
                    className="text-indigo-600 hover:text-indigo-700 text-sm font-bold flex items-center gap-1"
                  >
                    <Plus size={16} /> Ajouter une catégorie
                  </button>
                </div>

                <div className="space-y-3">
                  {formData.tiers.map((tier, index) => (
                    <div key={index} className="grid grid-cols-12 gap-3 items-end bg-slate-50 p-4 rounded-2xl border border-slate-100 relative">
                      <div className="col-span-4">
                        <label className="block text-xs font-bold text-slate-500 mb-1">Nom (Ex: VIP)</label>
                        <input
                          type="text"
                          value={tier.name}
                          onChange={(e) => handleTierChange(index, "name", e.target.value)}
                          placeholder="Nom"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-900 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                          required
                        />
                      </div>
                      <div className="col-span-4">
                        <label className="block text-xs font-bold text-slate-500 mb-1">Prix (Ar)</label>
                        <input
                          type="number"
                          value={tier.price}
                          onChange={(e) => handleTierChange(index, "price", e.target.value)}
                          placeholder="Prix"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-900 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                          min="0"
                          required
                        />
                      </div>
                      <div className="col-span-3">
                        <label className="block text-xs font-bold text-slate-500 mb-1">Capacité</label>
                        <input
                          type="number"
                          value={tier.capacity}
                          onChange={(e) => handleTierChange(index, "capacity", e.target.value)}
                          placeholder="Places"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-900 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                          min="1"
                          required
                        />
                      </div>
                      <div className="col-span-1 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveTierField(index)}
                          disabled={formData.tiers.length === 1}
                          className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-all disabled:opacity-30 disabled:pointer-events-none mb-0.5"
                          title="Supprimer la catégorie"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="border-t border-slate-100 pt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  className="px-6 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold transition-all"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-8 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold transition-all shadow-md flex items-center gap-2"
                >
                  {formLoading ? <Loader className="animate-spin" size={18} /> : "Enregistrer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL CONTACTS / RÉSERVATIONS POUR L'ÉVÉNEMENT --- */}
      {showBookingsModal && selectedEventForBookings && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl border border-slate-100 max-h-[85vh] flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-50/30 rounded-t-3xl">
              <div>
                <span className="text-[10px] font-black uppercase text-indigo-700 tracking-wider bg-indigo-50 px-3 py-1 rounded-full">
                  Réservations & Contacts
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-1.5">
                  Contacts pour l'événement : <span className="text-indigo-600">{selectedEventForBookings.title}</span>
                </h3>
              </div>
              <button 
                onClick={() => setShowBookingsModal(false)} 
                className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* List/Table of Booking Contacts */}
            <div className="flex-grow overflow-y-auto p-6">
              {selectedEventBookings.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="mx-auto text-slate-300 mb-3" size={48} />
                  <p className="text-slate-500 font-bold text-lg">Aucune réservation pour le moment.</p>
                  <p className="text-slate-400 text-sm mt-1">Les contacts s'afficheront ici dès que les clients achèteront des billets.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400 text-xs font-bold uppercase tracking-wider">
                        <th className="py-3 px-4">Contact</th>
                        <th className="py-3 px-4">Email</th>
                        <th className="py-3 px-4">Catégorie</th>
                        <th className="py-3 px-4 text-center">Quantité</th>
                        <th className="py-3 px-4 text-right">Total Payé</th>
                        <th className="py-3 px-4 text-right">Date de Réservation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700 text-sm font-medium">
                      {selectedEventBookings.map((bk) => (
                        <tr key={bk.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-4 px-4 font-bold text-slate-900">{bk.user?.name || "Client Anonyme"}</td>
                          <td className="py-4 px-4 font-mono text-xs text-slate-500">{bk.user?.email || "-"}</td>
                          <td className="py-4 px-4">
                            <span className="bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded text-xs">
                              {bk.tier.name}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-center font-bold text-slate-900">{bk.quantity}</td>
                          <td className="py-4 px-4 text-right font-black text-indigo-600">{bk.totalAmount.toLocaleString()} Ar</td>
                          <td className="py-4 px-4 text-right text-xs text-slate-400">
                            {new Date(bk.createdAt).toLocaleDateString("fr-FR")} à {new Date(bk.createdAt).toLocaleTimeString("fr-FR", {hour: "2-digit", minute:"2-digit"})}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setShowBookingsModal(false)}
                className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-all text-sm"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL MON BILLET / QR CODE (CLIENT) --- */}
      {showTicketModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm border border-slate-100 overflow-hidden flex flex-col">
            <div className="p-5 bg-indigo-600 text-white text-center flex flex-col items-center">
              <div className="flex justify-between w-full items-center mb-4">
                <Ticket size={24} />
                <button 
                  onClick={() => setShowTicketModal(null)} 
                  className="p-1 hover:bg-indigo-500 rounded-lg text-indigo-100 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider bg-indigo-500 text-white border border-indigo-400 px-3 py-1 rounded-full">
                Billet Electronique
              </span>
              <h3 className="text-xl font-black mt-3 leading-tight">{showTicketModal.event.title}</h3>
            </div>

            <div className="p-6 text-center space-y-6 flex-grow flex flex-col justify-between">
              <div className="flex justify-center py-4">
                {/* Beautiful Mock QR Code container */}
                <div className="p-4 bg-slate-50 border-2 border-dashed border-indigo-200 rounded-3xl flex flex-col items-center gap-2 shadow-sm animate-pulse-glow">
                  <div className="bg-white p-3 rounded-2xl border border-slate-100">
                    <QrCode size={140} className="text-slate-900" />
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 tracking-wider">
                    {showTicketModal.qrCode}
                  </span>
                </div>
              </div>

              {/* Ticket Details */}
              <div className="space-y-3 text-left bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs font-semibold">
                <div className="flex justify-between border-b border-slate-200/60 pb-2">
                  <span className="text-slate-400">Date de l'événement</span>
                  <span className="text-slate-800">{new Date(showTicketModal.event.date).toLocaleDateString("fr-FR")}</span>
                </div>
                <div className="flex justify-between border-b border-slate-200/60 pb-2">
                  <span className="text-slate-400">Lieu</span>
                  <span className="text-slate-800 text-right max-w-[150px] truncate">{showTicketModal.event.location}</span>
                </div>
                <div className="flex justify-between border-b border-slate-200/60 pb-2">
                  <span className="text-slate-400">Catégorie</span>
                  <span className="text-indigo-600 font-bold">{showTicketModal.tier.name} (x{showTicketModal.quantity})</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-slate-400">Total Payé</span>
                  <span className="text-slate-900 font-black">{showTicketModal.totalAmount.toLocaleString()} Ar</span>
                </div>
              </div>

              <div className="pt-2 text-center text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                Présentez ce QR Code à l'entrée
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
