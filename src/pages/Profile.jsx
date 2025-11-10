// src/pages/Profile.jsx
import { useEffect, useMemo, useState } from "react";
import {
  Gift,
  CreditCard,
  Trash2,
  Plus,
  User,
  Mail,
  Phone,
  MapPin,
  ArrowLeft,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../state/AuthContext";
import { db, auth } from "../lib/firebase";
import {
  doc,
  setDoc,
  updateDoc,
  onSnapshot,
  collection,
  addDoc,
  deleteDoc,
  getDocs,
} from "firebase/firestore";

const btn =
  "inline-flex items-center justify-center rounded-md px-4 py-2 font-semibold text-white bg-[#83C3BE] hover:bg-[#6BB6AF] transition-colors disabled:opacity-60";
const btnOutline =
  "inline-flex items-center justify-center rounded-md px-4 py-2 font-semibold border hover:bg-gray-50 transition-colors";
const btnGhostIcon =
  "inline-flex items-center justify-center rounded-md p-2 hover:bg-gray-100";

function Alert({ type = "info", children }) {
  const colors = {
    success: "bg-green-50 text-green-800 border-green-200",
    error: "bg-red-50 text-red-700 border-red-200",
    info: "bg-blue-50 text-blue-800 border-blue-200",
  };
  return (
    <div className={`text-sm border rounded-md px-3 py-2 ${colors[type]}`}>
      {children}
    </div>
  );
}

export default function Profile() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  // Tabs
  const [activeTab, setActiveTab] = useState("details"); // details | payment | rewards
  const [direction, setDirection] = useState(0);

  // Alerts
  const [message, setMessage] = useState(null); // { type, text }

  // Live profile from Firestore
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    points: 0,
  });

  // Draft being edited (decoupled from live profile)
  const [draft, setDraft] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
  });

  const [editing, setEditing] = useState(false);
  const userRef = useMemo(() => (user ? doc(db, "users", user.uid) : null), [user]);

  // Cards
  const [cards, setCards] = useState([]);
  const [addCardOpen, setAddCardOpen] = useState(false);
  const [newCard, setNewCard] = useState({
    cardNumber: "",
    expiryDate: "",
    cvv: "",
    cardholderName: "",
  });

  // Live profile subscription
  useEffect(() => {
    if (!userRef) return;
    const unsub = onSnapshot(userRef, async (snap) => {
      if (!snap.exists()) {
        await setDoc(
          userRef,
          {
            name: user.displayName || "",
            email: user.email || "",
            points: 0,
            phone: "",
            address: "",
          },
          { merge: true }
        );
        return;
      }
      const d = snap.data();
      const next = {
        name: d.name || user.displayName || "",
        email: d.email || user.email || "",
        phone: d.phone || "",
        address: d.address || "",
        points: d.points || 0,
      };
      setProfile(next);

      // keep draft in sync unless currently editing
      if (!editing) {
        setDraft({
          name: next.name,
          email: next.email,
          phone: next.phone,
          address: next.address,
        });
      }
    });
    return unsub;
  }, [userRef, user, editing]);

  // Live cards
  useEffect(() => {
    if (!user) return;
    const colRef = collection(db, "users", user.uid, "cards");
    const unsub = onSnapshot(colRef, (snap) => {
      setCards(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return unsub;
  }, [user]);

  function goTab(val) {
    const tabs = ["details", "payment", "rewards"];
    const oldIdx = tabs.indexOf(activeTab);
    const newIdx = tabs.indexOf(val);
    setDirection(newIdx > oldIdx ? 1 : -1);
    setActiveTab(val);
  }

  function startEditing() {
    setDraft({
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      address: profile.address,
    });
    setEditing(true);
  }

  async function saveDetails() {
    if (!userRef) return;
    try {
      await updateDoc(userRef, {
        name: draft.name,
        email: draft.email,
        phone: draft.phone,
        address: draft.address,
      });
      setEditing(false);
      setMessage({ type: "success", text: "Profile updated successfully!" });
    } catch (e) {
      setMessage({ type: "error", text: e.message || "Update failed." });
    }
  }

  function detectBrand(num) {
    const n = (num || "").replace(/\s+/g, "");
    if (/^4\d{12,18}$/.test(n)) return "Visa";
    if (/^5[1-5]\d{14}$/.test(n)) return "Mastercard";
    if (/^3[47]\d{13}$/.test(n)) return "Amex";
    return "Card";
  }

  async function addPaymentMethod() {
    if (!user) return;
    const last4 = (newCard.cardNumber || "").replace(/\s+/g, "").slice(-4);
    if (!last4 || !newCard.expiryDate || !newCard.cvv || !newCard.cardholderName) {
      setMessage({ type: "error", text: "Please fill in all card fields." });
      return;
    }
    try {
      await addDoc(collection(db, "users", user.uid, "cards"), {
        type: detectBrand(newCard.cardNumber),
        last4,
        expiryDate: newCard.expiryDate,
        holder: newCard.cardholderName,
        default: cards.length === 0,
        createdAt: new Date(),
      });
      setNewCard({ cardNumber: "", expiryDate: "", cvv: "", cardholderName: "" });
      setAddCardOpen(false);
      setMessage({ type: "success", text: "Card added successfully." });
    } catch (e) {
      setMessage({ type: "error", text: e.message || "Failed to add card." });
    }
  }

  async function removeCard(id) {
    if (!user) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "cards", id));
      setMessage({ type: "success", text: "Card removed." });
    } catch (e) {
      setMessage({ type: "error", text: e.message || "Failed to remove card." });
    }
  }

  async function setDefaultCard(id) {
    if (!user) return;
    try {
      const colRef = collection(db, "users", user.uid, "cards");
      const snap = await getDocs(colRef);
      await Promise.all(
        snap.docs.map((d) =>
          updateDoc(doc(db, "users", user.uid, "cards", d.id), {
            default: d.id === id,
          })
        )
      );
      setMessage({ type: "success", text: "Default card updated." });
    } catch (e) {
      setMessage({ type: "error", text: e.message || "Failed to set default." });
    }
  }

  async function deleteAccount() {
    try {
      if (!userRef) return;
      await updateDoc(userRef, { deletedAt: new Date() });
      await auth.currentUser.delete(); // may require recent login
      navigate("/");
    } catch (e) {
      setMessage({
        type: "error",
        text: e.message || "Account deletion failed (you may need to re-login).",
      });
    }
  }

  const slide = {
    enter: (dir) => ({ x: dir > 0 ? 300 : -300, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir) => ({ x: dir > 0 ? -300 : 300, opacity: 0 }),
  };

  // Auth guard
  if (loading) {
    return (
      <div className="container mx-auto px-6 py-10">
        <p>Loading your profile…</p>
      </div>
    );
  }
  if (!user) {
    return (
      <div className="container mx-auto px-6 py-10">
        <div className="border rounded-md bg-blue-50 text-blue-800 p-4">
          Please log in to view your profile.
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-8">
      <button type="button" onClick={() => navigate("/")} className={`${btnOutline} mb-6`}>
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Home
      </button>

      <div className="mb-6">
        <h1 className="text-3xl font-semibold mb-1">My Profile</h1>
        <p className="text-gray-600">Manage your account settings and preferences</p>
      </div>

      {message && (
        <div className="mb-4">
          <Alert type={message.type}>{message.text}</Alert>
        </div>
      )}

      {/* Tabs */}
      <div className="w-full max-w-md mb-4 relative">
        <div className="grid grid-cols-3 text-sm border rounded-md overflow-hidden relative">
          {["details", "payment", "rewards"].map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => {
                const tabs = ["details", "payment", "rewards"];
                setDirection(tabs.indexOf(t) > tabs.indexOf(activeTab) ? 1 : -1);
                setActiveTab(t);
              }}
              className={`py-2 ${
                activeTab === t ? "text-[#83C3BE] font-semibold" : "text-gray-700"
              } hover:bg-gray-50`}
            >
              {t === "details" ? "Profile" : t === "payment" ? "Payment" : "Rewards"}
            </button>
          ))}
          <motion.div
            className="absolute bottom-0 h-0.5 bg-[#83C3BE]"
            initial={false}
            animate={{
              left:
                activeTab === "details"
                  ? "0%"
                  : activeTab === "payment"
                  ? "33.333%"
                  : "66.666%",
              width: "33.333%",
            }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          />
        </div>
      </div>

      {/* Content */}
      <div className="relative overflow-hidden">
        <AnimatePresence mode="wait" custom={direction}>
          {activeTab === "details" && (
            <motion.div
              key="details"
              custom={direction}
              variants={slide}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <section className="border rounded-xl bg-white">
                <div className="p-4 border-b flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">Personal Information</h3>
                    <p className="text-sm text-gray-600">Update your personal details</p>
                  </div>
                  {!editing ? (
                    <button type="button" className={btnOutline} onClick={startEditing}>
                      Edit
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button type="button" className={btn} onClick={saveDetails}>
                        Save
                      </button>
                      <button
                        type="button"
                        className={btnOutline}
                        onClick={() => {
                          setDraft({
                            name: profile.name,
                            email: profile.email,
                            phone: profile.phone,
                            address: profile.address,
                          });
                          setEditing(false);
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>

                <div className="p-4 space-y-4">
                  <LabeledInput
                    icon={<User className="w-4 h-4 text-gray-400" />}
                    label="Name"
                    value={draft.name}
                    onChange={(v) => setDraft((d) => ({ ...d, name: v }))}
                    readOnly={!editing}
                  />
                  <LabeledInput
                    icon={<Mail className="w-4 h-4 text-gray-400" />}
                    label="Email"
                    value={draft.email}
                    onChange={(v) => setDraft((d) => ({ ...d, email: v }))}
                    readOnly={!editing}
                  />
                  <LabeledInput
                    icon={<Phone className="w-4 h-4 text-gray-400" />}
                    label="Phone"
                    value={draft.phone}
                    onChange={(v) => setDraft((d) => ({ ...d, phone: v }))}
                    readOnly={!editing}
                  />
                  <LabeledInput
                    icon={<MapPin className="w-4 h-4 text-gray-400" />}
                    label="Address"
                    value={draft.address}
                    onChange={(v) => setDraft((d) => ({ ...d, address: v }))}
                    readOnly={!editing}
                  />
                </div>
              </section>
            </motion.div>
          )}

          {activeTab === "payment" && (
            <motion.div
              key="payment"
              custom={direction}
              variants={slide}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <section className="border rounded-xl bg-white">
                <div className="p-4 border-b flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">Payment Methods</h3>
                    <p className="text-sm text-gray-600">Manage your saved cards</p>
                  </div>
                  <button
                    type="button"
                    className={btn}
                    onClick={() => setAddCardOpen(!addCardOpen)}
                  >
                    <Plus className="w-4 h-4 mr-2" /> Add Card
                  </button>
                </div>

                {/* Add Card */}
                {addCardOpen && (
                  <div className="p-4 border-b bg-gray-50">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <SimpleInput
                        id="cardNumber"
                        label="Card Number"
                        value={newCard.cardNumber}
                        onChange={(v) => setNewCard((c) => ({ ...c, cardNumber: v }))}
                        placeholder="1234 5678 9012 3456"
                      />
                      <SimpleInput
                        id="cardholderName"
                        label="Cardholder Name"
                        value={newCard.cardholderName}
                        onChange={(v) => setNewCard((c) => ({ ...c, cardholderName: v }))}
                        placeholder="John Doe"
                      />
                      <SimpleInput
                        id="expiryDate"
                        label="Expiry Date"
                        value={newCard.expiryDate}
                        onChange={(v) => setNewCard((c) => ({ ...c, expiryDate: v }))}
                        placeholder="MM/YY"
                      />
                      <SimpleInput
                        id="cvv"
                        label="CVV"
                        value={newCard.cvv}
                        onChange={(v) => setNewCard((c) => ({ ...c, cvv: v }))}
                        placeholder="123"
                      />
                    </div>
                    <div className="flex gap-2 mt-4">
                      <button
                        type="button"
                        className={btnOutline}
                        onClick={() => setAddCardOpen(false)}
                      >
                        Cancel
                      </button>
                      <button type="button" className={btn} onClick={addPaymentMethod}>
                        Save Card
                      </button>
                    </div>
                  </div>
                )}

                {/* Cards list */}
                <div className="p-4 space-y-3">
                  {cards.length === 0 ? (
                    <div className="text-center text-gray-600 py-8">
                      <CreditCard className="w-10 h-10 mx-auto mb-2 opacity-60" />
                      No cards added yet.
                    </div>
                  ) : (
                    cards.map((c) => (
                      <div
                        key={c.id}
                        className="border rounded-lg p-4 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-[#83C3BE]/15 rounded-lg flex items-center justify-center">
                            <CreditCard className="w-6 h-6 text-[#83C3BE]" />
                          </div>
                          <div>
                            <p className="font-medium">
                              {c.type || "Card"} •••• {c.last4 || "----"}
                            </p>
                            <p className="text-sm text-gray-600">
                              Expires {c.expiryDate || "--"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {!c.default && (
                            <button
                              type="button"
                              className={btnOutline}
                              onClick={() => setDefaultCard(c.id)}
                            >
                              Set Default
                            </button>
                          )}
                          <button
                            type="button"
                            className={btnGhostIcon}
                            onClick={() => removeCard(c.id)}
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </motion.div>
          )}

          {activeTab === "rewards" && (
            <motion.div
              key="rewards"
              custom={direction}
              variants={slide}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              {/* Points */}
              <section className="border rounded-xl bg-white">
                <div className="p-4 border-b">
                  <h3 className="font-semibold">Loyalty Points</h3>
                  <p className="text-sm text-gray-600">Earn points with every purchase</p>
                </div>
                <div className="p-6">
                  <div className="flex items-center justify-between p-6 rounded-lg bg-gradient-to-r from-[#83C3BE]/15 to-[#83C3BE]/5">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-full bg-[#83C3BE] flex items-center justify-center">
                        <Gift className="w-8 h-8 text-white" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Available Points</p>
                        <p className="text-3xl font-semibold">
                          {(profile.points ?? 0).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <button type="button" className={btn} onClick={() => navigate("/")}>
                      Browse Movies
                    </button>
                  </div>
                </div>
              </section>

              {/* Active rewards placeholder */}
              <section className="border rounded-xl bg-white">
                <div className="p-4 border-b">
                  <h3 className="font-semibold">Active Rewards</h3>
                  <p className="text-sm text-gray-600">
                    Rewards you’ve redeemed and can use
                  </p>
                </div>
                <div className="p-4 text-gray-600">
                  No active rewards yet. Redeem rewards during checkout when you have enough
                  points.
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Danger Zone */}
      <div className="mt-10 border rounded-xl bg-white">
        <div className="p-4 border-b">
          <h3 className="font-semibold text-red-600">Danger Zone</h3>
          <p className="text-sm text-gray-600">
            Permanently delete your account and all associated data
          </p>
        </div>
        <div className="p-4">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-md px-4 py-2 font-semibold text-white bg-red-600 hover:bg-red-700"
            onClick={deleteAccount}
          >
            <Trash2 className="w-4 h-4" />
            Delete Account
          </button>
          <p className="text-xs text-gray-500 mt-2">
            Note: For security, account deletion may require recent login.
          </p>
        </div>
      </div>
    </div>
  );
}

function LabeledInput({ icon, label, value, onChange, readOnly, type = "text" }) {
  return (
    <div className="space-y-1">
      <label className="text-sm font-medium">{label}</label>
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
          {icon}
        </div>
        <input
          type={type}
          value={value}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full rounded-md border pl-10 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#83C3BE] ${
            readOnly ? "bg-gray-100 cursor-default" : ""
          }`}
        />
      </div>
    </div>
  );
}

function SimpleInput({ id, label, value, onChange, placeholder, type = "text" }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#83C3BE]"
      />
    </div>
  );
}
