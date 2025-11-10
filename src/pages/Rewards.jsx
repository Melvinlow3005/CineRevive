// src/pages/Rewards.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Gift, Ticket, Popcorn, Coffee, ArrowLeft } from "lucide-react";

import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Badge } from "../components/ui/badge";
import { Separator } from "../components/ui/separator";

import { db } from "../lib/firebase";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  query,
  orderBy,
} from "firebase/firestore";

import { useAuth } from "../state/AuthContext";

export default function Rewards() {
  const navigate = useNavigate();
  const { user } = useAuth();

  // UI state
  const [tab, setTab] = useState("redeem");
  const [loading, setLoading] = useState(true);
  const [redeemingId, setRedeemingId] = useState(null);
  const [error, setError] = useState(null);

  // Data
  const [userPoints, setUserPoints] = useState(0);
  const [rewards, setRewards] = useState([]);    // from /rewards
  const [vouchers, setVouchers] = useState([]);  // from /users/{uid}/vouchers

  function RewardIcon({ icon = "gift", className = "w-6 h-6" }) {
    switch ((icon || "").toLowerCase()) {
      case "ticket":
        return <Ticket className={className} />;
      case "popcorn":
        return <Popcorn className={className} />;
      case "coffee":
        return <Coffee className={className} />;
      default:
        return <Gift className={className} />;
    }
  }

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        setError(null);
        setLoading(true);

        const rSnap = await getDocs(query(collection(db, "rewards"), orderBy("name")));
        const r = rSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

        let points = 0;
        let v = [];
        if (user) {
          const uRef = doc(db, "users", user.uid);
          const uSnap = await getDoc(uRef);
          points =
            uSnap.exists() && typeof uSnap.data().points === "number"
              ? uSnap.data().points
              : 0;

          const vSnap = await getDocs(
            query(collection(db, "users", user.uid, "vouchers"), orderBy("createdAt", "desc"))
          );
          v = vSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        }

        if (isMounted) {
          setRewards(r);
          setUserPoints(points);
          setVouchers(v);
        }
      } catch (e) {
        console.error(e);
        if (isMounted) setError(e.message || "Failed to load rewards.");
      } finally {
        if (isMounted) setLoading(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [user]);

  // Group by category
  const grouped = useMemo(() => {
    const g = { tickets: [], concessions: [], exclusive: [], other: [] };
    for (const rw of rewards) {
      const cat = (rw.category || "").toLowerCase();
      if (cat === "tickets") g.tickets.push(rw);
      else if (cat === "concessions") g.concessions.push(rw);
      else if (cat === "exclusive") g.exclusive.push(rw);
      else g.other.push(rw);
    }
    return g;
  }, [rewards]);

  // parse points safely
  function getCost(reward) {
    const pr = reward?.pointsRequired;
    if (typeof pr === "number" && !Number.isNaN(pr)) return pr;
    const n = parseInt(pr, 10);
    return Number.isFinite(n) ? n : 0;
  }

  // Remove undefined/null keys (Firestore cannot store undefined)
  function clean(obj) {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined && v !== null) out[k] = v;
    }
    return out;
  }

  // Build the voucher object we store in /users/{uid}/vouchers
  function buildVoucherPayload(reward, cost) {
    const rawType = (reward.type || reward.kind || "").toString();

    // infer type
    let type = "perk";
    if (["percent", "fixed", "freeTicket"].includes(rawType)) {
      type = rawType;
    } else if (reward.percent != null) {
      type = "percent";
    } else if (reward.freeTicket === true || rawType === "ticket") {
      type = "freeTicket";
    } else if (reward.amount != null) {
      // default to "fixed" if an amount is provided without explicit type
      type = "fixed";
    }

    const percentVal =
      type === "percent"
        ? Number(reward.percent ?? (rawType === "percent" ? reward.amount : 0)) || 0
        : undefined;

    const amountVal =
      type === "fixed" ? (Number(reward.amount) || 0) : undefined;

    const label =
      reward.label ||
      (type === "percent"
        ? `${percentVal}% off`
        : type === "fixed"
        ? `$${(amountVal || 0).toFixed(2)} off`
        : type === "freeTicket"
        ? "Free Ticket"
        : reward.name || "Reward");

    // 🚫 No expiresAt (you said you don’t need it)
    return clean({
      rewardId: reward.id,
      name: reward.name || label,
      label,
      description: reward.description || "",
      icon: reward.icon || "gift",
      category: reward.category || "other",

      // the important bits for checkout math
      type, // 'percent' | 'fixed' | 'freeTicket' | 'perk'
      percent: percentVal,
      amount: amountVal,

      pointsCost: cost,
      status: "active",
      createdAt: serverTimestamp(),
    });
  }

  async function handleRedeem(reward) {
    if (!user) {
      alert("Please log in to redeem rewards.");
      navigate("/login");
      return;
    }

    const cost = getCost(reward);
    if (userPoints < cost || cost <= 0) return;

    setRedeemingId(reward.id);
    setError(null);
    try {
      const newVoucherId = await runTransaction(db, async (tx) => {
        const uRef = doc(db, "users", user.uid);
        const uSnap = await tx.get(uRef);
        const currentPoints =
          uSnap.exists() && typeof uSnap.data().points === "number"
            ? uSnap.data().points
            : 0;

        if (currentPoints < cost) {
          throw new Error("Not enough points to redeem this reward.");
        }

        // deduct points
        tx.update(uRef, { points: currentPoints - cost });

        // create voucher
        const vRef = doc(collection(db, "users", user.uid, "vouchers"));
        const payload = buildVoucherPayload(reward, cost);
        tx.set(vRef, payload);
        return vRef.id;
      });

      // Optimistic UI updates
      setUserPoints((p) => p - cost);

      const localVoucher = buildVoucherPayload(reward, cost);
      setVouchers((prev) => [
        {
          id: newVoucherId || String(Date.now()),
          ...localVoucher,
          createdAt: { toDate: () => new Date() }, // mimic serverTimestamp for UI
        },
        ...prev,
      ]);

      setTab("vouchers"); // show the user their new voucher
    } catch (e) {
      console.error(e);
      setError(e.message || "Failed to redeem reward.");
    } finally {
      setRedeemingId(null);
    }
  }

  function RewardCard({ rw }) {
    const cost = getCost(rw);
    const canAfford = userPoints >= cost && cost > 0;

    return (
      <Card className={`hover:shadow-md transition-shadow ${!canAfford ? "opacity-60" : ""}`}>
        <CardContent className="p-4 space-y-4">
          <div className="flex items-start justify-between">
            <div className="bg-primary/10 p-3 rounded-lg text-primary">
              <RewardIcon icon={rw.icon} />
            </div>
            <Badge variant={canAfford ? "default" : "secondary"}>{cost} pts</Badge>
          </div>

          <div>
            <h3 className="mb-1">{rw.name || "Reward"}</h3>
            <p className="text-sm text-muted-foreground">
              {rw.description || "Redeem this reward with your points."}
            </p>
          </div>

          <Button
            className="w-full"
            disabled={!canAfford || redeemingId === rw.id}
            onClick={() => handleRedeem(rw)}
          >
            {redeemingId === rw.id ? "Redeeming..." : canAfford ? "Redeem Now" : "Not Enough Points"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="min-h-[60vh]">
      {/* Header */}
      <div className="border-b border-border sticky top-0 bg-background z-10">
        <div className="container px-0 py-4 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="hover:bg-primary/10">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-[#83C3BE]">Rewards</h1>
        </div>
      </div>

      <div className="container px-0 py-8 space-y-6">
        {/* Points summary */}
        <Card className="border-primary/20 bg-gradient-to-br from-[#83C3BE]/10 to-[#83C3BE]/5">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground mb-1">Your Points Balance</p>
                <div className="flex items-baseline gap-2">
                  <h2 className="text-3xl text-[#83C3BE]">{userPoints}</h2>
                  <span className="text-muted-foreground">points</span>
                </div>
              </div>
              <div className="bg-[#83C3BE]/20 p-4 rounded-full">
                <Gift className="w-8 h-8 text-[#83C3BE]" />
              </div>
            </div>
          </CardContent>
        </Card>

        {error && (
          <div className="text-sm border rounded-md px-3 py-2 bg-red-50 text-red-700 border-red-200">
            {error}
          </div>
        )}

        {/* Tabs */}
        <Tabs value={tab} onValueChange={setTab} className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="redeem">Redeem Points</TabsTrigger>
            <TabsTrigger value="vouchers">My Vouchers</TabsTrigger>
            <TabsTrigger value="about">About</TabsTrigger>
          </TabsList>

          {/* Redeem */}
          <TabsContent value="redeem" className="space-y-6">
            {loading ? (
              <p className="text-muted-foreground">Loading rewards…</p>
            ) : rewards.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  No rewards available yet.
                </CardContent>
              </Card>
            ) : (
              <>
                {grouped.tickets.length > 0 && (
                  <section>
                    <h2 className="mb-3">Tickets</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {grouped.tickets.map((rw) => (
                        <RewardCard key={rw.id} rw={rw} />
                      ))}
                    </div>
                  </section>
                )}

                {grouped.concessions.length > 0 && (
                  <section>
                    <h2 className="mb-3">Concessions</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {grouped.concessions.map((rw) => (
                        <RewardCard key={rw.id} rw={rw} />
                      ))}
                    </div>
                  </section>
                )}

                {grouped.exclusive.length > 0 && (
                  <section>
                    <h2 className="mb-3">Exclusive</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {grouped.exclusive.map((rw) => (
                        <RewardCard key={rw.id} rw={rw} />
                      ))}
                    </div>
                  </section>
                )}

                {grouped.other.length > 0 && (
                  <section>
                    <h2 className="mb-3">Other</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {grouped.other.map((rw) => (
                        <RewardCard key={rw.id} rw={rw} />
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}
          </TabsContent>

          {/* Vouchers */}
          <TabsContent value="vouchers" className="space-y-4">
            {loading ? (
              <p className="text-muted-foreground">Loading vouchers…</p>
            ) : !user ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <p className="text-muted-foreground mb-3">Please log in to see your vouchers.</p>
                  <Button onClick={() => navigate("/login")}>Login</Button>
                </CardContent>
              </Card>
            ) : vouchers.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  No vouchers yet. Redeem some rewards!
                </CardContent>
              </Card>
            ) : (
              vouchers.map((v) => {
                const rightText =
                  v.type === "percent"
                    ? `${v.percent ?? v.amount ?? 0}% off`
                    : v.type === "fixed"
                    ? `$${Number(v.amount ?? 0).toFixed(2)} off`
                    : v.type === "freeTicket"
                    ? "Free Ticket"
                    : "";

                return (
                  <Card key={v.id} className="border-primary/20">
                    <CardContent className="p-4 flex items-start justify-between">
                      <div className="flex gap-4">
                        <div className="bg-primary/10 p-3 rounded-lg text-primary">
                          <RewardIcon icon={v.icon} />
                        </div>
                        <div>
                          <p className="font-medium">
                            {v.name || v.label || "Reward"}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {v.description || "Redeemed reward"}
                          </p>
                          <div className="mt-1 text-xs text-muted-foreground">
                            Cost: {(v.pointsCost ?? 0)} pts
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {rightText && (
                          <Badge variant="outline" className="border-primary text-primary">
                            {rightText}
                          </Badge>
                        )}
                        <Badge variant="secondary">{(v.status || "active")}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </TabsContent>

          {/* About / help */}
          <TabsContent value="about">
            <Card className="border-primary/20">
              <CardContent className="p-6">
                <h2 className="mb-2">How it works</h2>
                <Separator className="my-4" />
                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                  <li>Earn points automatically when you buy tickets.</li>
                  <li>Redeem points for tickets, concessions, or exclusive perks.</li>
                  <li>Redeemed rewards appear as vouchers here and can be applied at checkout.</li>
                </ul>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}