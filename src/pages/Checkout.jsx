// src/pages/Checkout.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../state/AuthContext";

import { ProgressStepper } from "../components/ProgressStepper";
import { OrderSummary } from "../components/OrderSummary";
import { SeatSelection } from "../components/SeatSelection";
import { PaymentDetails } from "../components/PaymentDetails";
import { SelectRewards } from "../components/SelectRewards";
import { SuccessPage } from "../components/SuccessPage";

// 🎨 Custom turquoise button styling
const btnBase = {
  backgroundColor: "#83C3BE",
  color: "white",
  fontWeight: 600,
  border: "none",
  padding: "10px 20px",
  borderRadius: "6px",
  cursor: "pointer",
  transition: "all 0.2s ease-in-out",
  minWidth: "120px",
  textAlign: "center",
};
const btnHover = { backgroundColor: "#6BB6AF" };

const STEPS = [
  { id: 1, label: "Seat Selection" },
  { id: 2, label: "Select Payment Method" },
  { id: 3, label: "Select Rewards" },
  { id: 4, label: "Confirmation Page" },
  { id: 5, label: "Success" },
];

export default function Checkout() {
  const { showtimeId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);

  // data/state
  const [loading, setLoading] = useState(!!showtimeId);
  const [error, setError] = useState(null);
  const [showtime, setShowtime] = useState(null);
  const [movie, setMovie] = useState(null);
  const [theatre, setTheatre] = useState(null);

  const [reservedMap, setReservedMap] = useState({});
  const [selectedSeats, setSelectedSeats] = useState([]);

  const [paymentMethod, setPaymentMethod] = useState("");
  const [cards, setCards] = useState([]);
  const [selectedCardId, setSelectedCardId] = useState("");
  const [addingCard, setAddingCard] = useState(false);

  // public rewards (cost points)
  const [rewards, setRewards] = useState([]);
  const [userPoints, setUserPoints] = useState(0);
  const [selectedRewards, setSelectedRewards] = useState([]);

  // OWNED vouchers (no points)
  const [ownedVouchers, setOwnedVouchers] = useState([]);     // raw from /users/{uid}/vouchers
  const [selectedOwnedIds, setSelectedOwnedIds] = useState([]); // ids picked in "My Vouchers"

  const [bookingId, setBookingId] = useState("");
  const [pointsEarned, setPointsEarned] = useState(0);

  // ===== Load showtime, theatre, movie =====
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!showtimeId) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setError(null);

        const stSnap = await getDoc(doc(db, "showtimes", showtimeId));
        if (!stSnap.exists()) throw new Error("Showtime not found.");
        const st = { id: stSnap.id, ...stSnap.data() };
        if (!alive) return;
        setShowtime(st);

        if (st.theatreId) {
          const thSnap = await getDoc(doc(db, "theatres", st.theatreId));
          if (thSnap.exists() && alive) {
            setTheatre({ id: thSnap.id, ...thSnap.data() });
          }
        }

        if (st.movieId) {
          const mvSnap = await getDoc(doc(db, "movies", st.movieId));
          if (mvSnap.exists() && alive) {
            setMovie({ id: mvSnap.id, ...mvSnap.data() });
          }
        }
      } catch (e) {
        if (!alive) return;
        setError(e.message || "Failed to load checkout.");
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();

    return () => { alive = false; };
  }, [showtimeId]);

  // ===== Live reserved seats =====
  useEffect(() => {
    if (!showtimeId) return;
    const unsub = onSnapshot(doc(db, "showtimes", showtimeId), (snap) => {
      const d = snap.data() || {};
      setReservedMap(d.reserved || {});
    });
    return unsub;
  }, [showtimeId]);

  // ===== Load public rewards =====
  useEffect(() => {
    (async () => {
      const snap = await getDocs(query(collection(db, "rewards"), orderBy("name")));
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setRewards(list);
    })();
  }, []);

  // ===== Load user points (live) =====
  useEffect(() => {
    if (!user) return;
    const uref = doc(db, "users", user.uid);
    const unsub = onSnapshot(uref, (snap) => {
      setUserPoints(snap.exists() ? snap.data().points || 0 : 0);
    });
    return unsub;
  }, [user]);

  // ===== Load user saved cards (live) =====
  useEffect(() => {
    if (!user) {
      setCards([]);
      return;
    }
    const colRef = collection(db, "users", user.uid, "cards");
    const unsub = onSnapshot(colRef, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setCards(list);
      if (!selectedCardId && list.length) {
        const def = list.find((c) => c.default);
        if (def) setSelectedCardId(def.id);
      }
    });
    return unsub;
  }, [user, selectedCardId]);

  // ===== Load OWNED vouchers (same approach as Rewards.jsx) =====
  useEffect(() => {
    if (!user) {
      setOwnedVouchers([]);
      return;
    }
    const colRef = collection(db, "users", user.uid, "vouchers");
    // live updates + order by createdAt desc (if field present)
    const unsub = onSnapshot(query(colRef, orderBy("createdAt", "desc")), (snap) => {
      const v = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setOwnedVouchers(v);
    }, () => {
      // fallback: no orderBy available? load once without it
      (async () => {
        const s2 = await getDocs(colRef);
        setOwnedVouchers(s2.docs.map((d) => ({ id: d.id, ...d.data() })));
      })();
    });
    return unsub;
  }, [user]);

  // ===== Derived =====
  const rows = useMemo(() => theatre?.rows || theatre?.layout?.rows || [], [theatre]);
  const seatsPerRow = useMemo(
    () => theatre?.seatsPerRow ?? theatre?.layout?.seatsPerRow ?? 0,
    [theatre]
  );
  const occupiedSeats = useMemo(() => Object.keys(reservedMap || {}), [reservedMap]);

  // Normalize owned vouchers for SelectRewards “My Vouchers” tab
  const ownedRewardsAsSelectItems = useMemo(() => {
    return ownedVouchers.map((v) => {
      const kind = v.kind
        ? v.kind
        : v.type === "percent" || v.type === "fixed" || v.type === "freeTicket"
        ? v.type
        : "perk";
      const amount =
        kind === "percent" ? Number(v.percent ?? v.amount ?? 0)
        : kind === "fixed" ? Number(v.amount ?? 0)
        : 0;
      const category =
        v.category ||
        (kind === "percent" || kind === "fixed"
          ? "discount"
          : kind === "freeTicket"
          ? "tickets"
          : "concessions");

      return {
        id: v.id,
        name: v.name || v.label || "Voucher",
        description: v.description || "",
        kind,
        amount,
        category,
        status: v.status || "active",
        expiresAt: v.expiresAt || null,
      };
    });
  }, [ownedVouchers]);

  // Price / totals
  const pricePerSeatCents = Number(showtime?.priceCents || 0);
  const seatCount = selectedSeats.length;
  const subtotalCents = seatCount * pricePerSeatCents;

  // Discount from BOTH: public rewards (selectedRewards) + owned vouchers (selectedOwnedIds)
  const discountCents = useMemo(() => {
    if (subtotalCents <= 0) return 0;

    // collect all chosen discount sources
    const byId = Object.fromEntries(rewards.map((r) => [r.id, r]));
    let bestPct = 0;
    let fixedOffCents = 0;
    let freeTickets = 0;

    // public (points) selections
    for (const rid of selectedRewards) {
      const r = byId[rid];
      if (!r) continue;
      const kind = r.kind || r.type;
      if (kind === "percent") {
        const pct = Number(r.amount ?? r.percent ?? 0);
        if (pct > bestPct) bestPct = pct;
      } else if (kind === "fixed") {
        fixedOffCents += Math.round(Number(r.amount ?? 0) * 100);
      }
    }

    // owned vouchers selections
    for (const vid of selectedOwnedIds) {
      const v = ownedVouchers.find((x) => x.id === vid);
      if (!v) continue;
      const kind = v.kind || v.type;
      if (kind === "percent") {
        const pct = Number(v.percent ?? v.amount ?? 0);
        if (pct > bestPct) bestPct = pct;
      } else if (kind === "fixed") {
        fixedOffCents += Math.round(Number(v.amount ?? 0) * 100);
      } else if (kind === "freeTicket") {
        freeTickets += 1;
      }
    }

    const percentOff = Math.round(subtotalCents * (bestPct / 100));
    const freeTicketsOff = Math.min(freeTickets, seatCount) * pricePerSeatCents;
    const totalOff = percentOff + fixedOffCents + freeTicketsOff;
    return Math.min(subtotalCents, Math.max(0, totalOff));
  }, [rewards, selectedRewards, ownedVouchers, selectedOwnedIds, subtotalCents, seatCount, pricePerSeatCents]);

  const finalTotalCents = Math.max(0, subtotalCents - discountCents);
  const dateTimeLabel = showtime?.startsAt?.seconds
    ? new Date(showtime.startsAt.seconds * 1000).toLocaleString()
    : "";

  // ===== Actions =====
  function handlePaymentMethodChange(method) { setPaymentMethod(method); }
  function toggleSeat(seat) {
    if (occupiedSeats.includes(seat)) return;
    setSelectedSeats((prev) => prev.includes(seat) ? prev.filter((x) => x !== seat) : [...prev, seat]);
  }
  function toggleReward(id) {
    setSelectedRewards((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  }
  function toggleOwned(id) {
    setSelectedOwnedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  }

  function next() {
    if (step === 1 && selectedSeats.length === 0) return alert("Please select at least one seat.");
    if (step === 2) {
      if (!paymentMethod) return alert("Choose a payment method.");
      if (paymentMethod === "card") {
        if (!selectedCardId && !addingCard) return alert("Select a saved card or add a new card.");
      }
    }
    setStep((s) => Math.min(5, s + 1));
  }
  function back() {
    if (step === 1) {
      if (showtime?.movieId) navigate(`/movie/${showtime.movieId}`);
      else navigate(-1);
      return;
    }
    setStep((s) => Math.max(1, s - 1));
  }

  // ===== Confirm booking (respects both public & owned selections) =====
  async function confirmBooking() {
    if (!user) return alert("Please log in.");
    if (!showtimeId || !showtime) return;
    if (!selectedSeats.length) return alert("No seats selected.");
    if (paymentMethod === "card" && !selectedCardId) return alert("Select a card or add one.");

    const stRef = doc(db, "showtimes", showtimeId);
    const newBookingId = crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
    const bookingRef = doc(db, "bookings", newBookingId);
    const userRef = doc(db, "users", user.uid);

    try {
      let earned = 0;
      await runTransaction(db, async (tx) => {
        const [stSnap, userSnap] = await Promise.all([tx.get(stRef), tx.get(userRef)]);
        if (!stSnap.exists()) throw new Error("Showtime not found.");
        if (!userSnap.exists()) throw new Error("User record not found.");

        const stData = stSnap.data() || {};
        const reserved = { ...(stData.reserved || {}) };
        const userData = userSnap.data() || {};
        const currentPoints = userData.points || 0;

        // seat race check
        for (const s of selectedSeats) {
          if (reserved[s]) throw new Error(`Seat ${s} just taken.`);
        }

        // load public reward docs (points)
        const rewardDocs = [];
        for (const rid of selectedRewards) {
          const rSnap = await tx.get(doc(db, "rewards", rid));
          if (rSnap.exists()) rewardDocs.push({ id: rid, ...rSnap.data() });
        }

        // load OWNED voucher docs (no points) for validation + mark used
        const ownedDocs = [];
        for (const vid of selectedOwnedIds) {
          const vRef = doc(db, "users", user.uid, "vouchers", vid);
          const vSnap = await tx.get(vRef);
          if (!vSnap.exists()) throw new Error("Voucher not found or not yours.");
          const v = { id: vid, ...vSnap.data(), _ref: vRef };
          if ((v.status || "active") !== "active") throw new Error("Voucher not available.");
          ownedDocs.push(v);
        }

        const price = (stData.priceCents || 0) / 100;
        const subtotal = selectedSeats.length * price;

        let bestPct = 0, fixedOff = 0, pointsNeeded = 0, freeTickets = 0;

        for (const r of rewardDocs) {
          pointsNeeded += Number(r.pointsRequired || 0);
          const kind = r.kind || r.type;
          if (kind === "percent") bestPct = Math.max(bestPct, Number(r.amount ?? r.percent ?? 0));
          else if (kind === "fixed") fixedOff += Number(r.amount || 0);
        }

        for (const v of ownedDocs) {
          const kind = v.kind || v.type;
          if (kind === "percent") bestPct = Math.max(bestPct, Number(v.percent ?? v.amount ?? 0));
          else if (kind === "fixed") fixedOff += Number(v.amount || 0);
          else if (kind === "freeTicket") freeTickets += 1;
        }

        if (pointsNeeded > currentPoints) throw new Error("Not enough points to redeem selected rewards.");

        const percentOff = subtotal * (bestPct / 100);
        const freeTicketsOff = Math.min(freeTickets, selectedSeats.length) * price;
        const totalDiscount = Math.min(subtotal, percentOff + fixedOff + freeTicketsOff);
        const totalCents = Math.round((subtotal - totalDiscount) * 100);

        // points earn (example)
        earned = Math.floor(totalCents / 10);

        // reserve seats
        for (const s of selectedSeats) reserved[s] = newBookingId;
        tx.set(stRef, { reserved }, { merge: true });

        // update user points (deduct pointsNeeded, add earned)
        const newPoints = Math.max(0, currentPoints - pointsNeeded + earned);
        tx.update(userRef, { points: newPoints });

        // mark owned vouchers as used
        for (const v of ownedDocs) {
          tx.update(v._ref, { status: "used", usedAt: serverTimestamp(), bookingId: newBookingId });
        }

        // create booking
        tx.set(bookingRef, {
          userId: user.uid,
          showtimeId,
          seats: selectedSeats,
          rewards: rewardDocs.map((r) => r.id),     // public reward ids
          vouchers: ownedDocs.map((v) => v.id),     // owned voucher ids
          pointsSpent: pointsNeeded,
          pointsEarned: earned,
          totalCents,
          status: "upcoming",
          paymentMethod,
          cardId: paymentMethod === "card" ? selectedCardId || null : null,
          createdAt: serverTimestamp(),
          paidAt: serverTimestamp(),
        });
      });

      setPointsEarned(earned);
      setBookingId(newBookingId);
      setStep(5);
    } catch (e) {
      alert(e.message || "Confirm failed.");
    }
  }

  // ===== No showtimeId =====
  if (!showtimeId) {
    return (
      <div className="max-w-3xl mx-auto p-6 space-y-4">
        <h1 className="text-2xl font-semibold">Pick a showtime to begin</h1>
        <p className="text-sm text-muted-foreground">
          You landed on checkout without selecting a showtime. Browse movies and choose a time first.
        </p>
        <div className="flex gap-2 pt-2">
          <button
            style={btnBase}
            onMouseOver={(e) => (e.currentTarget.style.backgroundColor = btnHover.backgroundColor)}
            onMouseOut={(e) => (e.currentTarget.style.backgroundColor = btnBase.backgroundColor)}
            onClick={() => navigate("/movies")}
          >
            Browse Movies
          </button>
          <button
            style={btnBase}
            onMouseOver={(e) => (e.currentTarget.style.backgroundColor = btnHover.backgroundColor)}
            onMouseOut={(e) => (e.currentTarget.style.backgroundColor = btnBase.backgroundColor)}
            onClick={() => navigate("/")}
          >
            Go to Home
          </button>
        </div>
      </div>
    );
  }

  // ===== Loader / error =====
  if (loading) {
    return (
      <div className="p-6">
        <Link to="/">← Back</Link>
        <p className="mt-4 text-muted-foreground">Loading checkout…</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="p-6">
        <Link to="/">← Back</Link>
        <p className="mt-4 text-red-600">{error}</p>
      </div>
    );
  }
  if (!showtime || !movie || !theatre) {
    return (
      <div className="p-6">
        <Link to="/">← Back</Link>
        <p className="mt-4 text-red-600">Missing data for this showtime.</p>
      </div>
    );
  }

  // ===== Main UI =====
  return (
    <div className="max-w-6xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-[280px_1fr_320px] gap-6">
      {/* LEFT */}
      <aside className="lg:sticky lg:top-24 h-fit">
        <ProgressStepper currentStep={step} steps={STEPS} />
      </aside>

      {/* MIDDLE */}
      <main className="space-y-6">
        {step === 1 && (
          <SeatSelection
            rows={rows}
            seatsPerRow={seatsPerRow}
            occupiedSeats={occupiedSeats}
            selectedSeats={selectedSeats}
            onSeatSelect={toggleSeat}
          />
        )}

        {step === 2 && (
          <PaymentDetails
            paymentMethod={paymentMethod}
            onPaymentMethodChange={handlePaymentMethodChange}
            cards={cards}
            selectedCardId={selectedCardId}
            onSelectCard={setSelectedCardId}
            addingCard={addingCard}
            setAddingCard={setAddingCard}
          />
        )}

        {step === 3 && (
          <SelectRewards
            rewards={rewards}                         // public (costs points)
            ownedVouchers={ownedRewardsAsSelectItems} // OWNED (no points)
            userPoints={userPoints}
            selectedRewards={selectedRewards}         // public selection
            selectedOwned={selectedOwnedIds}          // owned selection
            onRewardToggle={toggleReward}
            onOwnedToggle={toggleOwned}
            title="Select Rewards & My Vouchers"
            subtitle="Use points for public rewards or apply your owned vouchers (no points)."
          />
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2>Confirm your order</h2>
            <p className="text-muted-foreground">
              Review your details, then confirm the booking.
            </p>
            <div className="flex justify-between mt-5">
              <button
                style={btnBase}
                onMouseOver={(e) => (e.currentTarget.style.backgroundColor = btnHover.backgroundColor)}
                onMouseOut={(e) => (e.currentTarget.style.backgroundColor = btnBase.backgroundColor)}
                onClick={back}
              >
                Back
              </button>
              <button
                style={btnBase}
                onMouseOver={(e) => (e.currentTarget.style.backgroundColor = btnHover.backgroundColor)}
                onMouseOut={(e) => (e.currentTarget.style.backgroundColor = btnBase.backgroundColor)}
                onClick={confirmBooking}
              >
                Confirm Booking
              </button>
            </div>
          </div>
        )}

        {step === 5 && (
          <>
            <SuccessPage
              bookingId={bookingId}
              movieTitle={movie.title}
              seats={selectedSeats}
              dateTime={dateTimeLabel}
            />
            {pointsEarned > 0 && (
              <p className="text-center text-sm text-muted-foreground mt-3">
                You earned <b>{pointsEarned}</b> loyalty points with this booking.
              </p>
            )}
          </>
        )}

        {/* Bottom nav */}
        {step < 4 && (
          <div className="flex justify-between gap-5 pt-5">
            {step > 1 ? (
              <button
                style={btnBase}
                onMouseOver={(e) => (e.currentTarget.style.backgroundColor = btnHover.backgroundColor)}
                onMouseOut={(e) => (e.currentTarget.style.backgroundColor = btnBase.backgroundColor)}
                onClick={back}
              >
                Back
              </button>
            ) : (
              <div />
            )}
            <button
              style={btnBase}
              onMouseOver={(e) => (e.currentTarget.style.backgroundColor = btnHover.backgroundColor)}
              onMouseOut={(e) => (e.currentTarget.style.backgroundColor = btnBase.backgroundColor)}
              onClick={next}
            >
              Next
            </button>
          </div>
        )}
      </main>

      {/* RIGHT */}
      <aside>
        <OrderSummary
          movieTitle={movie.title}
          dateTime={dateTimeLabel}
          seats={selectedSeats}
          // Show chosen public + owned labels (optional)
          rewards={[
            ...selectedRewards.map((id) => {
              const r = rewards.find((x) => x.id === id);
              if (!r) return id;
              const kind = r.kind || r.type;
              if (kind === "percent") return `${r.amount ?? r.percent ?? 0}% off`;
              if (kind === "fixed") return `$${Number(r.amount ?? 0).toFixed(2)} off`;
              if (kind === "freeTicket") return "Free Ticket";
              return r.name || id;
            }),
            ...selectedOwnedIds.map((id) => {
              const v = ownedVouchers.find((x) => x.id === id);
              if (!v) return id;
              const kind = v.kind || v.type;
              if (kind === "percent") return `${v.percent ?? v.amount ?? 0}% off`;
              if (kind === "fixed") return `$${Number(v.amount ?? 0).toFixed(2)} off`;
              if (kind === "freeTicket") return "Free Ticket";
              return v.name || id;
            }),
          ]}
          // cents-accurate props:
          subtotalCents={subtotalCents}
          discountCents={discountCents}
          totalCents={finalTotalCents}
          // back-compat props (if your OrderSummary still uses these)
          ticketPrice={(showtime?.priceCents || 0) / 100}
          discountAmount={discountCents / 100}
        />
      </aside>
    </div>
  );
}
