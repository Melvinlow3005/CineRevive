import { Monitor } from "lucide-react";
import { cn } from "./ui/utils";

export function SeatSelection({
  rows,
  seatsPerRow,
  occupiedSeats,
  selectedSeats,
  onSeatSelect,
}) {
  const isSeatSelected = (seat) => selectedSeats.includes(seat);
  const isSeatOccupied = (seat) => occupiedSeats.includes(seat);

  const handleSeatClick = (seat) => {
    if (!isSeatOccupied(seat)) onSeatSelect(seat);
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="mb-2">Select Your Seats</h2>
        <p className="text-muted-foreground">Choose your preferred seats for the movie</p>
      </div>

      <div className="flex flex-col items-center space-y-4">
        <div className="w-full max-w-3xl">
          <div className="bg-gray-200 rounded-t-3xl h-3 mb-2"></div>
          <div className="flex items-center justify-center gap-2 text-muted-foreground mb-8">
            <Monitor className="w-4 h-4" />
            <span className="text-sm">SCREEN</span>
          </div>
        </div>

        <div className="space-y-2">
          {rows.map((row) => (
            <div key={row} className="flex items-center gap-2">
              <span className="w-6 text-center text-muted-foreground">{row}</span>
              <div className="flex gap-2">
                {Array.from({ length: seatsPerRow }, (_, i) => {
                  const seatNumber = i + 1;
                  const seatId = `${row}${seatNumber}`;
                  const isSelected = isSeatSelected(seatId);
                  const isOccupied = isSeatOccupied(seatId);
                  return (
                    <button
                      key={seatId}
                      onClick={() => handleSeatClick(seatId)}
                      disabled={isOccupied}
                      className={cn(
                        "w-8 h-8 rounded-t-lg transition-all",
                        isOccupied && "bg-gray-300 cursor-not-allowed",
                        !isOccupied && !isSelected && "bg-gray-100 hover:bg-primary/20 border border-gray-300",
                        isSelected && "bg-primary text-primary-foreground"
                      )}
                      title={seatId}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-center gap-6 pt-4">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-gray-100 border border-gray-300 rounded-t-lg"></div>
          <span className="text-sm text-muted-foreground">Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-primary rounded-t-lg"></div>
          <span className="text-sm text-muted-foreground">Selected</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-gray-300 rounded-t-lg"></div>
          <span className="text-sm text-muted-foreground">Reserved</span>
        </div>
      </div>
    </div>
  );
}
