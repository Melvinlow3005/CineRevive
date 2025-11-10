// src/pages/MovieList.jsx
import { useEffect, useState } from "react";
import { MovieCard } from "../components/MovieCard";
import { ArrowLeft } from "lucide-react";
import { Button } from "../components/ui/button";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useNavigate } from "react-router-dom";

export default function MovieList() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const q = query(collection(db, "movies"), orderBy("title"));
        const snap = await getDocs(q);
        setMovies(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="min-h-[60vh]">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back
      </Button>

      <div className="mb-12">
        <h1 className="text-4xl mb-2">All Movies</h1>
        <p className="text-muted-foreground">Browse our collection of featured films</p>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : movies.length === 0 ? (
        <p className="text-muted-foreground">No movies found.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {movies.map((m) => (
            <div key={m.id} className="space-y-4">
              <MovieCard
                title={m.title}
                genre={Array.isArray(m.genres) ? m.genres.join(", ") : (m.genre || "")}
                duration={m.durationMin ? `${m.durationMin} min` : ""}
                rating={m.rating ?? 0}
                image={m.posterUrl || ""}
                onBookNow={() => navigate(`/movie/${m.id}`)}
              />
              {m.synopsis && (
                <p className="text-sm text-muted-foreground px-2 line-clamp-3">
                  {m.synopsis}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
