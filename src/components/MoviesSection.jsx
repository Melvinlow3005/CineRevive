// src/components/MoviesSection.jsx
import { useEffect, useState } from "react";
import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import { db } from "../lib/firebase";
import { MovieCard } from "./MovieCard";

export function MoviesSection() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const q = query(
          collection(db, "movies"),
          orderBy("title"),
          limit(8)
        );
        const snap = await getDocs(q);
        const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setMovies(rows);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return null;

  return (
    <div className="container mx-auto px-4 py-16">
      <section>
        <h2 className="text-3xl mb-8">Now Showing</h2>
        {movies.length === 0 ? (
          <p className="text-muted-foreground">No movies found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {movies.map((m) => (
              <MovieCard
                key={m.id}
                id={m.id}
                title={m.title}
                genre={m.genres || m.genre}
                durationMin={m.durationMin}
                rating={m.rating}
                posterUrl={m.posterUrl}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
