import { CheckCircle, Download, Mail } from "lucide-react";
import { Button } from "./ui/button";

export function SuccessPage({ bookingId, movieTitle, seats = [], dateTime }) {
  return (
    <div className="space-y-8 text-center max-w-2xl mx-auto">
      <div className="flex justify-center">
        <div className="bg-primary/10 rounded-full p-6">
          <CheckCircle className="w-16 h-16 text-primary" />
        </div>
      </div>

      <div>
        <h2 className="mb-2">Booking Confirmed!</h2>
        <p className="text-muted-foreground">Your tickets have been successfully booked</p>
      </div>

      <div className="bg-primary/5 border border-primary/20 rounded-lg p-6">
        <p className="text-sm text-muted-foreground mb-2">Booking ID</p>
        <p className="text-primary">{bookingId}</p>
      </div>

      <div className="bg-white border border-border rounded-lg p-6 text-left space-y-3">
        <div className="flex justify-between"><p className="text-muted-foreground">Movie</p><p>{movieTitle}</p></div>
        <div className="flex justify-between"><p className="text-muted-foreground">Date & Time</p><p>{dateTime}</p></div>
        <div className="flex justify-between"><p className="text-muted-foreground">Seats</p><p>{seats.join(", ")}</p></div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Button className="bg-primary hover:bg-primary/90 text-primary-foreground">
          <Download className="w-4 h-4 mr-2" /> Download Ticket
        </Button>
        <Button variant="outline" className="border-primary text-primary hover:bg-primary/10">
          <Mail className="w-4 h-4 mr-2" /> Email Ticket
        </Button>
      </div>

      <div className="bg-muted/50 border border-border rounded-lg p-4">
        <p className="text-sm text-muted-foreground">
          A confirmation email has been sent to your registered email address. Please show your ticket at the cinema entrance.
        </p>
      </div>
    </div>
  );
}
