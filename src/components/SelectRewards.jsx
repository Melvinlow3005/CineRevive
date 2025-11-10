// src/components/SelectRewards.jsx
import { useMemo, useState } from "react";
import { Checkbox } from "./ui/checkbox";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import { Card, CardContent } from "./ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Gift, Percent, Popcorn, Ticket, Star, Clock } from "lucide-react";

function Icon({ kind, category }) {
  if (kind === "percent") return <Percent className="w-6 h-6 text-primary" />;
  if (kind === "fixed") return <Percent className="w-6 h-6 text-primary" />;
  if (kind === "freeTicket") return <Ticket className="w-6 h-6 text-primary" />;
  if (category === "tickets") return <Ticket className="w-6 h-6 text-primary" />;
  if (category === "concessions") return <Popcorn className="w-6 h-6 text-primary" />;
  return <Gift className="w-6 h-6 text-primary" />;
}

function toDate(val) {
  if (!val) return null;
  if (typeof val?.seconds === "number") return new Date(val.seconds * 1000);
  if (typeof val === "string" || val instanceof Date) return new Date(val);
  return null;
}

/**
 * Props:
 * - rewards: public catalog rewards (points). [{id, kind|type, amount|percent, name, description, category, pointsRequired, expiresAt?}]
 * - ownedVouchers: user's vouchers (no points). [{id, type|kind, amount|percent, name|label, description, category?, status?, expiresAt?}]
 * - userPoints
 * - selectedRewards (public ids), onRewardToggle(id)
 * - selectedOwned (owned ids), onOwnedToggle(id)
 */
export function SelectRewards({
  rewards = [],
  ownedVouchers = [],
  userPoints = 0,
  selectedRewards = [],
  selectedOwned = [],
  onRewardToggle,
  onOwnedToggle,
  title = "Select Rewards & My Vouchers",
  subtitle = "Use points for public rewards or apply your owned vouchers (no points).",
}) {
  const [activeTab, setActiveTab] = useState("all"); // all | discount | tickets | concessions | myvouchers

  const publicItems = useMemo(() => {
    return rewards.map((r) => {
      const kind = r.kind ? r.kind : (r.type === "percent" || r.type === "fixed" || r.type === "freeTicket" ? r.type : "perk");
      const amount = kind === "percent" ? Number(r.amount ?? r.percent ?? 0) : kind === "fixed" ? Number(r.amount ?? 0) : 0;
      const cat = (r.category || (kind === "percent" || kind === "fixed" ? "discount" : kind === "freeTicket" ? "tickets" : "concessions")).toLowerCase();
      return {
        id: r.id,
        name: r.name || r.label || "Reward",
        description: r.description || "",
        kind, amount, category: cat,
        pointsRequired: Number(r.pointsRequired ?? 0),
        expiresAt: toDate(r.expiresAt),
      };
    });
  }, [rewards]);

  const ownedItems = useMemo(() => {
    return ownedVouchers.map((v) => {
      const kind = v.kind ? v.kind : (v.type === "percent" || v.type === "fixed" || v.type === "freeTicket" ? v.type : "perk");
      const amount = kind === "percent" ? Number(v.percent ?? v.amount ?? 0) : kind === "fixed" ? Number(v.amount ?? 0) : 0;
      const cat = (v.category || (kind === "percent" || kind === "fixed" ? "discount" : kind === "freeTicket" ? "tickets" : "concessions")).toLowerCase();
      const expiresAt = toDate(v.expiresAt);
      const isExpired = expiresAt ? expiresAt.getTime() <= Date.now() : false;
      const status = v.status || (isExpired ? "expired" : "active");
      return {
        id: v.id,
        name: v.name || v.label || "Voucher",
        description: v.description || "",
        kind, amount, category: cat,
        status, isExpired, expiresAt,
      };
    });
  }, [ownedVouchers]);

  const publicFiltered = useMemo(() => {
    if (activeTab === "all") return publicItems;
    if (["discount", "tickets", "concessions"].includes(activeTab)) {
      return publicItems.filter((r) => r.category === activeTab);
    }
    return [];
  }, [publicItems, activeTab]);

  const formatRightValue = (item) => {
    if (item.kind === "percent") return `${item.amount}%`;
    if (item.kind === "fixed") return `$${Number(item.amount || 0).toFixed(2)}`;
    if (item.kind === "freeTicket") return "Free Ticket";
    return "";
  };

  const PublicRow = ({ item }) => {
    const isSelected = selectedRewards.includes(item.id);
    const affordable = (userPoints || 0) >= (item.pointsRequired || 0);
    return (
      <div
        className={`border rounded-lg p-4 transition-all ${affordable ? "cursor-pointer hover:border-primary" : "opacity-60 cursor-not-allowed"} ${isSelected ? "border-primary bg-primary/5" : "border-border"}`}
        onClick={() => affordable && onRewardToggle?.(item.id)}
      >
        <div className="flex items-start gap-4">
          <Checkbox
            id={item.id}
            checked={isSelected}
            disabled={!affordable}
            onCheckedChange={() => affordable && onRewardToggle?.(item.id)}
            onClick={(e) => e.stopPropagation()}
          />
          <div className="flex-1 flex items-start gap-4">
            <div className="bg-primary/10 p-2 rounded-lg mt-1">
              <Icon kind={item.kind} category={item.category} />
            </div>
            <div className="flex-1">
              <div className="flex items-start justify-between gap-2 mb-1">
                <Label htmlFor={item.id} className={affordable ? "cursor-pointer" : "cursor-not-allowed"}>
                  {item.name}
                </Label>
                <div className="flex items-center gap-2">
                  <div className="text-primary font-medium">{formatRightValue(item)}</div>
                  {item.pointsRequired > 0 && <Badge className="bg-primary">{item.pointsRequired} pts</Badge>}
                </div>
              </div>
              {item.description && <p className="text-sm text-muted-foreground">{item.description}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge variant="outline">{item.category}</Badge>
                {item.expiresAt && (
                  <span className="inline-flex items-center text-xs text-muted-foreground gap-1">
                    <Clock className="w-3 h-3" />
                    Expires {item.expiresAt.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                  </span>
                )}
                {!affordable && item.pointsRequired > 0 && (
                  <span className="text-xs text-destructive">Need {item.pointsRequired - userPoints} more points</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const OwnedRow = ({ item }) => {
    const isSelected = selectedOwned.includes(item.id);
    const disabled = item.status !== "active";
    return (
      <div
        className={`border rounded-lg p-4 transition-all ${disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:border-primary"} ${isSelected ? "border-primary bg-primary/5" : "border-border"}`}
        onClick={() => !disabled && onOwnedToggle?.(item.id)}
      >
        <div className="flex items-start gap-4">
          <Checkbox
            id={item.id}
            checked={isSelected}
            disabled={disabled}
            onCheckedChange={() => !disabled && onOwnedToggle?.(item.id)}
            onClick={(e) => e.stopPropagation()}
          />
          <div className="flex-1 flex items-start gap-4">
            <div className="bg-primary/10 p-2 rounded-lg mt-1">
              <Icon kind={item.kind} category={item.category} />
            </div>
            <div className="flex-1">
              <div className="flex items-start justify-between gap-2 mb-1">
                <Label htmlFor={item.id} className={disabled ? "cursor-not-allowed" : "cursor-pointer"}>
                  {item.name}
                </Label>
                <div className="text-primary font-medium">{formatRightValue(item)}</div>
              </div>
              {item.description && <p className="text-sm text-muted-foreground">{item.description}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge variant="outline">{item.category}</Badge>
                <Badge variant="secondary">{item.status}</Badge>
                {item.expiresAt && (
                  <span className="inline-flex items-center text-xs text-muted-foreground gap-1">
                    <Clock className="w-3 h-3" />
                    Expires {item.expiresAt.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="mb-2">{title}</h2>
        <p className="text-muted-foreground">{subtitle}</p>
      </div>

      {/* Points (for public rewards info) */}
      <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-primary/20 p-2 rounded-full">
                <Star className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Your Points Balance</p>
                <p className="text-primary">{Number.isFinite(userPoints) ? userPoints : "—"} points</p>
              </div>
            </div>
            <Badge variant="outline" className="border-primary text-primary">Member</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="discount">Discounts</TabsTrigger>
          <TabsTrigger value="tickets">Tickets</TabsTrigger>
          <TabsTrigger value="concessions">Concessions</TabsTrigger>
          <TabsTrigger value="myvouchers">My Vouchers</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-4 mt-6">
          {activeTab !== "myvouchers" ? (
            publicItems.length === 0
              ? <Card className="border-dashed"><CardContent className="p-6 text-sm text-muted-foreground">No rewards under this category.</CardContent></Card>
              : (activeTab === "all" ? publicItems : publicItems.filter(i => i.category === activeTab))
                  .map((item) => <PublicRow key={item.id} item={item} />)
          ) : (
            ownedItems.length === 0
              ? <Card className="border-dashed"><CardContent className="p-6 text-sm text-muted-foreground">You have no vouchers yet.</CardContent></Card>
              : ownedItems.map((item) => <OwnedRow key={item.id} item={item} />)
          )}
        </TabsContent>
      </Tabs>

      <div className="bg-muted/50 border border-border rounded-lg p-4">
        <p className="text-sm text-muted-foreground">
          Points are used only for public rewards. Owned vouchers never deduct your points. Only the highest % discount applies; fixed-dollar discounts stack, and each free ticket removes one seat price.
        </p>
      </div>
    </div>
  );
}
