// src/pages/Home.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { db } from "../lib/firebase";
import { Link, useNavigate } from "react-router-dom";
import { Play } from "lucide-react";

export default function Home() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const nowShowingRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const qCol = query(collection(db, "movies"), orderBy("title"));
        const snap = await getDocs(qCol);
        setMovies(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  function scrollToNowShowing() {
    nowShowingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Pick a trailer URL if you store it (optional)
  const firstTrailer = useMemo(() => {
    const withTrailer = movies.find(m => m.trailerUrl);
    return withTrailer?.trailerUrl || "#";
  }, [movies]);

  return (
    <div className="space-y-16">
      {/* ===== Hero Section (styled like your TSX snippet) ===== */}
      <section className="relative h-[70vh] overflow-hidden rounded-b-2xl">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1524712245354-2c4e5e7121c0?auto=format&fit=crop&w=1600&q=80"
            alt="Cinema theater"
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.src =
                "https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?auto=format&fit=crop&w=1600&q=60";
            }}
          />
          <div className="absolute inset-0 bg-black/50" />
        </div>

        <div className="relative z-10 container mx-auto px-6 h-full flex items-center">
          <div className="max-w-2xl text-white">
            <h1 className="text-4xl sm:text-5xl mb-4 font-semibold">
              Experience Movies Like Never Before
            </h1>
            <p className="text-lg sm:text-xl mb-8 text-gray-200">
              Immerse yourself in the latest blockbusters with state-of-the-art sound and visuals.
              Book your tickets now for an unforgettable cinema experience.
            </p>
            <div className="flex gap-3">
              <button
                onClick={scrollToNowShowing}
                className="px-5 py-3 rounded-md bg-[#83C3BE] hover:bg-[#6BB6AF] text-white font-semibold transition-colors"
              >
                Book Tickets
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Movies Section (Firebase-powered) ===== */}
      <section ref={nowShowingRef} className="container mx-auto px-6 py-4">
        <div className="flex items-end justify-between mb-6">
          <h2 className="text-2xl sm:text-3xl font-semibold">Now Showing</h2>
          {/* Optional: link to all movies page */}
          {/* <button onClick={() => navigate('/')} className="text-[#83C3BE] hover:underline">View all</button> */}
        </div>

        {loading ? (
          <div>Loading…</div>
        ) : movies.length === 0 ? (
          <p className="text-gray-600">No movies found.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {movies.map((m) => (
              <article
                key={m.id}
                className="rounded-lg border bg-white overflow-hidden hover:shadow-lg transition-shadow"
              >
                {/* Poster */}
                {m.posterUrl ? (
                  <img
                    src={m.posterUrl}
                    alt={m.title}
                    className="w-full aspect-[2/3] object-cover"
                    onError={(e) => {
                      e.currentTarget.src =
                        "https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?auto=format&fit=crop&w=600&q=60";
                    }}
                  />
                ) : (
                  <div className="w-full aspect-[2/3] bg-gray-100 flex items-center justify-center text-gray-400">
                    No poster
                  </div>
                )}

                {/* Meta */}
                <div className="p-4 space-y-2">
                  <h3 className="font-semibold text-lg">{m.title}</h3>

                  <div className="text-sm text-gray-500 space-x-3">
                    {Array.isArray(m.genres) && m.genres.length > 0 && (
                      <span>{m.genres.join(", ")}</span>
                    )}
                    {m.durationMin && <span>• {m.durationMin} min</span>}
                    {m.rating && <span>• Rated {m.rating}</span>}
                  </div>

                  {/* Actions */}
                  <div className="pt-3 flex items-center justify-between">
                    <Link
                      to={`/movie/${m.id}`}
                      className="px-4 py-2 rounded-md bg-[#83C3BE] hover:bg-[#6BB6AF] text-white font-semibold transition-colors"
                    >
                      View & Book
                    </Link>

                    {m.trailerUrl ? (
                      <a
                        href={m.trailerUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm text-[#83C3BE] hover:underline inline-flex items-center gap-1"
                      >
                        <Play className="h-4 w-4" />
                        Trailer
                      </a>
                    ) : (
                      <span className="text-sm text-gray-400">No trailer</span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
