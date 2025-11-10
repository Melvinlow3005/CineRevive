// src/components/TopMoviesCarousel.jsx
import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { Card, CardContent } from "../components/ui/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "../components/ui/carousel";
import { Star, Trophy } from "lucide-react";
import { Link } from "react-router-dom";

function ImageWithFallback({ src, alt, className }) {
  return <img src={src} alt={alt} className={className} loading="lazy" />;
}

export function TopMoviesCarousel() {
  const [top, setTop] = useState([]);

  useEffect(() => {
    (async () => {
      // order by 'rating' desc; ensure rating exists in your docs
      const q = query(
        collection(db, "movies"),
        orderBy("rating", "desc"),
        limit(5)
      );
      const snap = await getDocs(q);
      setTop(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    })();
  }, []);

  if (top.length === 0) return null;

  return (
    <section className="mb-16">
      <div className="flex items-center space-x-3 mb-8">
        <Trophy className="h-8 w-8 text-yellow-500" />
        <h2 className="text-3xl">Top 5 IMDB Movies</h2>
      </div>

      <Carousel
        opts={{ align: "start", loop: true }}
        className="w-full"
      >
        <CarouselContent className="-ml-2 md:-ml-4">
          {top.map((m, idx) => (
            <CarouselItem
              key={m.id}
              className="pl-2 md:pl-4 md:basis-1/2 lg:basis-1/3"
            >
              <Card className="overflow-hidden hover:shadow-lg transition-shadow">
                <Link to={`/movie/${m.id}`} className="block relative">
                  <div className="aspect-[2/3] relative overflow-hidden">
                    <ImageWithFallback
                      src={m.posterUrl || ""}
                      alt={m.title}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="absolute top-4 left-4 bg-yellow-500 text-black w-8 h-8 rounded-full flex items-center justify-center font-bold">
                    #{idx + 1}
                  </div>
                </Link>
                <CardContent className="p-4">
                  <Link to={`/movie/${m.id}`} className="block">
                    <h3 className="mb-2 line-clamp-2">{m.title}</h3>
                    {m.genres && (
                      <p className="text-muted-foreground mb-3">
                        {Array.isArray(m.genres) ? m.genres.join(", ") : m.genres}
                      </p>
                    )}
                  </Link>

                  <div className="flex items-center space-x-2">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="font-semibold">
                      {typeof m.rating === "number" ? m.rating.toFixed(1) : m.rating ?? "-"}
                    </span>
                    <span className="text-sm text-muted-foreground">IMDB</span>
                  </div>
                </CardContent>
              </Card>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </section>
  );
}
