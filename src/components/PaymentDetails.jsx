// src/components/PaymentDetails.jsx
import { useState } from "react";
import { Label } from "./ui/label";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { CreditCard, Smartphone, Plus, Check } from "lucide-react";
import { db } from "../lib/firebase";
import { useAuth } from "../state/AuthContext";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

/**
 * Props:
 * - paymentMethod, onPaymentMethodChange
 * - cards: [{id, brand, last4, expMonth, expYear, cardholderName, default}]
 * - selectedCardId, onSelectCard
 * - addingCard (bool), setAddingCard(fn)
 */
export function PaymentDetails({
  paymentMethod,
  onPaymentMethodChange,
  cards = [],
  selectedCardId,
  onSelectCard,
  addingCard,
  setAddingCard,
}) {
  const { user } = useAuth();

  // Add Card form state (demo-safe: we don't store full PAN/CVV)
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [expiry, setExpiry] = useState(""); // MM/YY
  const [makeDefault, setMakeDefault] = useState(true);

  const hasCards = cards.length > 0;
  const showCardList = paymentMethod === "card" && hasCards && !addingCard;
  const showAddForm = paymentMethod === "card" && (!hasCards || addingCard);

  function brandFromNumber(num = "") {
    const n = num.replace(/\s+/g, "");
    if (/^4/.test(n)) return "visa";
    if (/^5[1-5]/.test(n)) return "mastercard";
    if (/^3[47]/.test(n)) return "amex";
    if (/^6(?:011|5)/.test(n)) return "discover";
    return "card";
  }

  async function handleAddCard(e) {
    e.preventDefault();
    if (!user) return alert("Please log in to add a card.");

    const clean = cardNumber.replace(/\s+/g, "");
    if (!/^\d{13,19}$/.test(clean))
      return alert("Enter a valid card number (no spaces).");
    if (!/^\d{2}\/\d{2}$/.test(expiry))
      return alert("Expiry must be MM/YY.");

    const last4 = clean.slice(-4);
    const [mm, yy] = expiry.split("/");
    const expMonth = parseInt(mm, 10);
    const expYear = 2000 + parseInt(yy, 10);
    const brand = brandFromNumber(clean);

    try {
      const colRef = collection(db, "users", user.uid, "cards");
      const docRef = await addDoc(colRef, {
        brand,
        last4,
        expMonth,
        expYear,
        cardholderName: cardName || "",
        default: makeDefault,
        createdAt: serverTimestamp(),
      });

      // UI: select the new card and hide the form
      onSelectCard && onSelectCard(docRef.id);
      setAddingCard(false);

      // Wipe inputs from memory
      setCardNumber("");
      setCardName("");
      setExpiry("");

      alert("Card saved.");
    } catch (err) {
      alert(err.message || "Failed to save card.");
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="mb-2">Select Payment Method</h2>
        <p className="text-muted-foreground">
          Choose how you’d like to pay. For cards, select a saved card or add a new one.
        </p>
      </div>

      {/* Payment Method Selection */}
      <div className="space-y-4">
        <RadioGroup value={paymentMethod} onValueChange={onPaymentMethodChange}>
          {/* Card */}
          <div
            className="flex items-center space-x-3 border border-border rounded-lg p-4 hover:border-primary transition-colors cursor-pointer"
            onClick={() => onPaymentMethodChange("card")}
          >
            <RadioGroupItem value="card" id="card" />
            <Label htmlFor="card" className="flex items-center gap-3 cursor-pointer flex-1">
              <CreditCard className="w-5 h-5 text-primary" />
              <div>
                <p>Credit/Debit Card</p>
                <p className="text-sm text-muted-foreground">Pay with your card</p>
              </div>
            </Label>
          </div>

          {/* Digital */}
          <div
            className="flex items-center space-x-3 border border-border rounded-lg p-4 hover:border-primary transition-colors cursor-pointer"
            onClick={() => onPaymentMethodChange("digital")}
          >
            <RadioGroupItem value="digital" id="digital" />
            <Label htmlFor="digital" className="flex items-center gap-3 cursor-pointer flex-1">
              <Smartphone className="w-5 h-5 text-primary" />
              <div>
                <p>Digital Wallet</p>
                <p className="text-sm text-muted-foreground">Apple Pay, Google Pay</p>
              </div>
            </Label>
          </div>
        </RadioGroup>
      </div>

      {/* Saved Cards */}
      {showCardList && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base">Your Cards</h3>
            <Button variant="outline" size="sm" onClick={() => setAddingCard(true)}>
              <Plus className="w-4 h-4 mr-1" /> Add Card
            </Button>
          </div>

          <div className="space-y-2">
            {cards.map((c) => {
              const label = `${(c.brand || "CARD").toUpperCase()} •••• ${c.last4} (exp ${String(
                c.expMonth
              ).padStart(2, "0")}/${String(c.expYear).slice(-2)})`;
              const selected = selectedCardId === c.id;
              return (
                <div
                  key={c.id}
                  onClick={() => onSelectCard && onSelectCard(c.id)}
                  className={`flex items-center justify-between border rounded-lg p-3 cursor-pointer hover:border-primary ${
                    selected ? "border-primary bg-primary/5" : "border-border"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <CreditCard className="w-4 h-4 text-primary" />
                    <span>{label}</span>
                    {c.default && (
                      <span className="text-xs text-muted-foreground">(default)</span>
                    )}
                  </div>
                  {selected && <Check className="w-4 h-4 text-primary" />}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add Card Form */}
      {showAddForm && (
        <form className="space-y-4" onSubmit={handleAddCard}>
          {!hasCards && (
            <p className="text-sm text-muted-foreground">
              No saved cards yet. Add one below.
            </p>
          )}

          <div className="space-y-2">
            <Label htmlFor="cardNumber">Card Number</Label>
            <Input
              id="cardNumber"
              placeholder="1234 5678 9012 3456"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              inputMode="numeric"
              autoComplete="cc-number"
            />
            <p className="text-xs text-muted-foreground">
              Demo only — we won’t store your full card number.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="cardName">Cardholder Name</Label>
            <Input
              id="cardName"
              placeholder="John Doe"
              value={cardName}
              onChange={(e) => setCardName(e.target.value)}
              autoComplete="cc-name"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="expiry">Expiry Date</Label>
              <Input
                id="expiry"
                placeholder="MM/YY"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                autoComplete="cc-exp"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="default">Make Default</Label>
              <div className="flex items-center gap-2">
                <input
                  id="default"
                  type="checkbox"
                  checked={!!makeDefault}
                  onChange={(e) => setMakeDefault(e.target.checked)}
                />
                <Label htmlFor="default">Use this card by default</Label>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button type="submit">Save Card</Button>
            {hasCards && (
              <Button type="button" variant="outline" onClick={() => setAddingCard(false)}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
