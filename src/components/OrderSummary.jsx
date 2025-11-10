import { Separator } from "./ui/separator";

export function OrderSummary({
  movieTitle,
  dateTime,
  seats = [],
  rewards = [],
  ticketPrice = 0,
  discountAmount = 0,
}) {
  const subtotal = seats.length * ticketPrice;
  const total = subtotal - discountAmount;

  return (
    <div className="bg-white border border-border rounded-lg p-6 sticky top-24 h-fit">
      <h2 className="mb-6">Order Summary</h2>

      <div className="space-y-4">
        <div>
          <p className="text-muted-foreground text-sm mb-1">Movie</p>
          <p>{movieTitle}</p>
        </div>

        <div>
          <p className="text-muted-foreground text-sm mb-1">Date & Time</p>
          <p>{dateTime}</p>
        </div>

        {!!seats.length && (
          <div>
            <p className="text-muted-foreground text-sm mb-1">Seats Selected</p>
            <p>{seats.join(", ")}</p>
          </div>
        )}

        {!!rewards.length && (
          <div>
            <p className="text-muted-foreground text-sm mb-1">Rewards Applied</p>
            <div className="space-y-1">
              {rewards.map((r, i) => (
                <p key={i} className="text-primary">{r}</p>
              ))}
            </div>
          </div>
        )}

        <Separator />

        <div className="space-y-2">
          {!!seats.length && (
            <div className="flex justify-between">
              <p className="text-muted-foreground">
                Tickets ({seats.length}x ${ticketPrice})
              </p>
              <p>${subtotal.toFixed(2)}</p>
            </div>
          )}

          {discountAmount > 0 && (
            <div className="flex justify-between text-primary">
              <p>Discount</p>
              <p>-${discountAmount.toFixed(2)}</p>
            </div>
          )}
        </div>

        <Separator />

        <div className="flex justify-between">
          <p>Total</p>
          <p className="text-primary">${total.toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
}
