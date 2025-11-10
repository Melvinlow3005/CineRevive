// src/pages/CheckBooking.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Search,
  Calendar,
  Clock,
  MapPin,
  CreditCard,
  Ticket,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Badge } from "../components/ui/badge";
import { Separator } from "../components/ui/separator";

import { useAuth } from "../state/AuthContext";
import { db } from "../lib/firebase";
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  getDoc,
} from "firebase/firestore";

export default function CheckBooking({ onBack }) {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all"); // all | upcoming | completed | cancelled
  const [bookings, setBookings] = useState([]); // raw bookings
  const [showtimesById, setShowtimesById] = useState({});
  const [moviesById, setMoviesById] = useState({});
  const [error, setError] = useState("");

  // Helpers
  function toDate(ts) {
    if (!ts) return null;
    if (typeof ts?.seconds === "number") return new Date(ts.seconds * 1000);
    if (typeof ts === "string" || ts instanceof Date) return new Date(ts);
    return null;
  }
  function fmtDate(ts) {
    const d = toDate(ts);
    return d
      ? d.toLocaleDateString("en-US", {
          weekday: "short",
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : "—";
  }
  function fmtTime(ts) {
    const d = toDate(ts);
    return d ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—";
  }
  function fmtMoneyCents(cents) {
    const num = Number.isFinite(cents) ? cents : 0;
    return `$${(num / 100).toFixed(2)}`;
  }

  // Live subscribe to this user's bookings
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setBookings([]);
      setShowtimesById({});
      setMoviesById({});
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    const qRef = query(collection(db, "bookings"), where("userId", "==", user.uid));
    const unsub = onSnapshot(
      qRef,
      async (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        // sort newest first by createdAt.seconds
        list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
        setBookings(list);

        // Collect showtime & movie IDs to fetch
        const showtimeIds = Array.from(
          new Set(list.map((b) => b.showtimeId).filter(Boolean))
        );
        const stPairs = await Promise.all(
          showtimeIds.map(async (sid) => {
            const ss = await getDoc(doc(db, "showtimes", sid));
            return [sid, ss.exists() ? { id: ss.id, ...ss.data() } : null];
          })
        );
        const stMap = Object.fromEntries(stPairs);
        setShowtimesById(stMap);

        const movieIds = Array.from(
          new Set(
            showtimeIds
              .map((sid) => stMap[sid]?.movieId)
              .filter(Boolean)
          )
        );
        const mvPairs = await Promise.all(
          movieIds.map(async (mid) => {
            const ms = await getDoc(doc(db, "movies", mid));
            return [mid, ms.exists() ? { id: ms.id, ...ms.data() } : null];
          })
        );
        setMoviesById(Object.fromEntries(mvPairs));

        setLoading(false);
      },
      (err) => {
        console.error("Bookings subscribe error:", err);
        setError(err.message || "Failed to load your bookings.");
        setBookings([]);
        setShowtimesById({});
        setMoviesById({});
        setLoading(false);
      }
    );

    return unsub;
  }, [user, authLoading]);

  // Enrich bookings with showtime + movie data
  const items = useMemo(() => {
    return bookings.map((b) => {
      const st = b.showtimeId ? showtimesById[b.showtimeId] : null;
      const mv = st?.movieId ? moviesById[st.movieId] : null;

      // poster: use same field used in Home.jsx (posterUrl)
      const poster =
        mv?.posterUrl ||
        mv?.posterURL ||
        mv?.imageUrl ||
        mv?.image ||
        mv?.poster ||
        "";

      const safeStatus =
        b.status === "completed" || b.status === "cancelled" || b.status === "upcoming"
          ? b.status
          : "upcoming"; // map anything unknown/pending -> upcoming

      return {
        id: b.id,
        status: safeStatus,
        movieTitle: mv?.title || "—",
        movieImage: poster,
        date: fmtDate(st?.startsAt),
        time: fmtTime(st?.startsAt),
        theater: st?.theatreId || st?.theater || "—",
        seats: Array.isArray(b.seats) ? b.seats : [],
        totalPriceCents: Number.isFinite(b.totalCents) ? b.totalCents : 0,
        paymentMethod: b.paymentMethod || "",
      };
    });
  }, [bookings, showtimesById, moviesById]);

  // Search + Tabs
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((it) => {
      const matchesSearch =
        !q ||
        it.movieTitle.toLowerCase().includes(q) ||
        it.id.toLowerCase().includes(q);

      const matchesTab =
        activeTab === "all" ||
        (activeTab === "upcoming" && it.status === "upcoming") ||
        (activeTab === "completed" && it.status === "completed") ||
        (activeTab === "cancelled" && it.status === "cancelled");

      return matchesSearch && matchesTab;
    });
  }, [items, searchQuery, activeTab]);

  function getStatusBadge(status) {
    switch (status) {
      case "upcoming":
        return (
          <Badge className="bg-primary/10 text-primary border-primary/20">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Upcoming
          </Badge>
        );
      case "completed":
        return (
          <Badge variant="secondary">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Completed
          </Badge>
        );
      case "cancelled":
        return (
          <Badge variant="destructive">
            <X className="w-3 h-3 mr-1" />
            Cancelled
          </Badge>
        );
      default:
        return (
          <Badge className="bg-primary/10 text-primary border-primary/20">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Upcoming
          </Badge>
        );
    }
  }

  function BookingCard({ booking }) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <Card className="border-primary/20 hover:border-primary/40 transition-colors">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-6">
              {/* Poster */}
              <div className="w-full md:w-32 h-48 md:h-auto rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                {booking.movieImage ? (
                  <img
                    src={booking.movieImage}
                    alt={booking.movieTitle}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src =
                        "https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?auto=format&fit=crop&w=600&q=60";
                    }}
                  />
                ) : (
                  <div className="w-full h-full grid place-items-center text-sm text-muted-foreground">
                    No image
                  </div>
                )}
              </div>

              {/* Details */}
              <div className="flex-1 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="mb-2">{booking.movieTitle}</h3>
                    <p className="text-sm text-muted-foreground">
                      Booking ID: {booking.id}
                    </p>
                  </div>
                  {getStatusBadge(booking.status)}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span>{booking.date}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary" />
                    <span>{booking.time}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-primary" />
                    <span>{booking.theater}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Ticket className="w-4 h-4 text-primary" />
                    <span>
                      Seats: {booking.seats.length ? booking.seats.join(", ") : "—"}
                    </span>
                  </div>

                  {booking.paymentMethod && (
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-primary" />
                      <span>{booking.paymentMethod}</span>
                    </div>
                  )}
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Amount</p>
                    <p className="text-primary">
                      {fmtMoneyCents(booking.totalPriceCents)}
                    </p>
                  </div>

                  {/* No action buttons as requested */}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  // Loading / Auth guards
  if (authLoading || loading) {
    return (
      <div className="min-h-[60vh] grid place-items-center">
        <p className="text-muted-foreground">Loading your bookings…</p>
      </div>
    );
  }
  if (!user) {
    return (
      <div className="min-h-[60vh] grid place-items-center">
        <Card className="border-primary/20">
          <CardContent className="p-6">
            Please log in to view your bookings.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-[60vh]">
      {/* Top bar */}
      <div className="border-b border-primary/20 bg-card/50">
        <div className="container px-0 py-6">
          <div className="flex items-center justify-between mb-6">
            <Button
              variant="ghost"
              onClick={onBack ? onBack : () => navigate(-1)}
              className="hover:bg-primary/10"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </div>

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-primary mb-2">My Bookings</h1>
              <p className="text-muted-foreground">
                View and manage your cinema bookings
              </p>
              {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
            </div>

            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by movie or booking ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container px-0 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full max-w-md grid-cols-4 mb-8">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="space-y-4">
            {filtered.length > 0 ? (
              filtered.map((booking) => (
                <BookingCard key={booking.id} booking={booking} />
              ))
            ) : (
              <Card className="border-primary/20">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <AlertCircle className="w-12 h-12 text-muted-foreground mb-4" />
                  <h3 className="mb-2">No bookings found</h3>
                  <p className="text-muted-foreground text-center mb-6">
                    {searchQuery
                      ? "Try adjusting your search query"
                      : "You don't have any bookings yet"}
                  </p>
                  {!searchQuery && (
                    <Button onClick={() => navigate("/")}>Browse Movies</Button>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
