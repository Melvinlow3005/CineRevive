import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Star, Clock } from "lucide-react";

export function MovieCard({
  title,
  genre,
  duration,        // e.g. "148 min"
  rating = 0,
  image,           // Firestore posterUrl
  showBookButton = true,
  onBookNow,
}) {
  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      <div className="aspect-[2/3] relative overflow-hidden bg-gray-100">
        {image ? (
          <img
            src={image}
            alt={title}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-sm text-gray-500">
            No poster
          </div>
        )}
      </div>

      <CardContent className="p-4">
        <h3 className="mb-2 line-clamp-2">{title}</h3>
        <p className="text-muted-foreground mb-2">{genre}</p>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-1">
            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
            <span className="text-sm">{rating}</span>
          </div>
          <div className="flex items-center space-x-1">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">{duration}</span>
          </div>
        </div>

        {showBookButton && (
          <Button className="w-full" onClick={onBookNow}>
            Book Now
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
