const functions = require("firebase-functions");
const admin = require("firebase-admin");
admin.initializeApp();
const db = admin.firestore();

/**
 * Callable: holdSeats({ showtimeId, seats, ttlSec })
 * Soft-lock seats for a short time window.
 */
exports.holdSeats = functions.https.onCall(async (data, context) => {
  const uid = context.auth?.uid;
  if (!uid) throw new functions.https.HttpsError("unauthenticated", "Login required.");

  const showtimeId = data?.showtimeId;
  const seats = data?.seats || [];
  const ttlSec = Math.min(Math.max(parseInt(data?.ttlSec || 300, 10), 60), 600); // clamp 1–10 min

  if (!showtimeId || !Array.isArray(seats) || seats.length === 0) {
    throw new functions.https.HttpsError("invalid-argument", "showtimeId and seats[] required.");
  }

  const stRef = db.collection("showtimes").doc(showtimeId);
  const now = admin.firestore.Timestamp.now();
  const exp = admin.firestore.Timestamp.fromMillis(now.toMillis() + ttlSec * 1000);

  await db.runTransaction(async (tx) => {
    const stSnap = await tx.get(stRef);
    if (!stSnap.exists) throw new functions.https.HttpsError("not-found", "Showtime not found.");

    const st = stSnap.data() || {};
    const reserved = st.reserved || {};
    const holds = st.holds || {};

    // purge expired holds
    for (const k of Object.keys(holds)) {
      const h = holds[k];
      if (!h || !h.exp || (h.exp.toMillis && h.exp.toMillis() < now.toMillis())) {
        delete holds[k];
      }
    }

    // check conflicts
    for (const s of seats) {
      if (reserved[s]) {
        throw new functions.https.HttpsError("already-exists", `Seat ${s} already reserved.`);
      }
      const h = holds[s];
      if (h && h.by !== uid && h.exp.toMillis() > now.toMillis()) {
        throw new functions.https.HttpsError("already-exists", `Seat ${s} currently on hold.`);
      }
    }

    // set/refresh holds for this user
    for (const s of seats) {
      holds[s] = { by: uid, exp };
    }

    tx.update(stRef, { holds });
  });

  return { ok: true, exp: exp.toMillis() };
});

/**
 * Callable: confirmBooking({ showtimeId, seats, totalCents })
 * Converts your valid holds into a reservation and writes a booking.
 */
exports.confirmBooking = functions.https.onCall(async (data, context) => {
  const uid = context.auth?.uid;
  if (!uid) throw new functions.https.HttpsError("unauthenticated", "Login required.");

  const { showtimeId, seats, totalCents } = data || {};
  if (!showtimeId || !Array.isArray(seats) || seats.length === 0) {
    throw new functions.https.HttpsError("invalid-argument", "showtimeId and seats[] required.");
  }

  const stRef = db.collection("showtimes").doc(showtimeId);
  const bookingRef = db.collection("bookings").doc();
  const now = admin.firestore.Timestamp.now();

  await db.runTransaction(async (tx) => {
    const stSnap = await tx.get(stRef);
    if (!stSnap.exists) throw new functions.https.HttpsError("not-found", "Showtime not found.");

    const st = stSnap.data() || {};
    const reserved = st.reserved || {};
    const holds = st.holds || {};

    // validate all seats are still on hold by this user and unexpired
    for (const s of seats) {
      const h = holds[s];
      if (!h || h.by !== uid || !h.exp || h.exp.toMillis() < now.toMillis()) {
        throw new functions.https.HttpsError("failed-precondition", `Seat ${s} not held by you or expired.`);
      }
    }

    // reserve and clear holds
    for (const s of seats) {
      reserved[s] = bookingRef.id;
      delete holds[s];
    }

    tx.update(stRef, { reserved, holds });
    tx.set(bookingRef, {
      userId: uid,
      showtimeId,
      seats,
      totalCents: totalCents ?? 0,
      status: "pending", // update to "paid" after payment
      createdAt: now,
    });
  });

  return { ok: true, bookingId: bookingRef.id };
});
