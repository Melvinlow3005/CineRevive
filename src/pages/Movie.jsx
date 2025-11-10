// src/pages/Movie.jsx
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { db } from "../lib/firebase";
import { doc, getDoc, collection, query, where, orderBy, getDocs } from "firebase/firestore";

export default function Movie() {
  const params = useParams();
  const movieParam = params.id || params.movieId;   // ← supports both just in case
  const [movie, setMovie] = useState(null);
  const [showtimes, setShowtimes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!movieParam) return;
    (async () => {
      try {
        const mSnap = await getDoc(doc(db, "movies", movieParam));
        if (!mSnap.exists()) {
          setMovie({ title: "Movie not found" });
          setShowtimes([]);
          return;
        }
        setMovie({ id: mSnap.id, ...mSnap.data() });

        const q = query(
          collection(db, "showtimes"),
          where("movieId", "==", movieParam),
          orderBy("startsAt", "asc")
        );
        const stSnap = await getDocs(q);
        setShowtimes(stSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } finally {
        setLoading(false);
      }
    })();
  }, [movieParam]);

  if (loading) return <div style={{ padding: 24 }}>Loading…</div>;
  if (!movie) return null;

  return (
    <div style={{ padding: 24 }}>
      <Link to="/">← Back</Link>
      <div style={{ display: "flex", gap: 24, marginTop: 12 }}>
        {movie.posterUrl && (
          <img
            src={movie.posterUrl}
            alt={movie.title}
            style={{ width: 220, borderRadius: 8, objectFit: "cover" }}
          />
        )}
        <div>
          <h1 style={{ margin: "0 0 8px" }}>{movie.title}</h1>
          {movie.durationMin && <div>Duration: {movie.durationMin} min</div>}
          {movie.rating && <div>Rated: {movie.rating}</div>}
          {Array.isArray(movie.genres) && movie.genres.length > 0 && (
            <div>Genres: {movie.genres.join(", ")}</div>
          )}
          {movie.synopsis && <p style={{ marginTop: 12 }}>{movie.synopsis}</p>}
        </div>
      </div>

      <h2 style={{ marginTop: 24 }}>Showtimes</h2>
      {showtimes.length === 0 ? (
        <p>No upcoming showtimes.</p>
      ) : (
        <ul style={{ padding: 0, listStyle: "none", marginTop: 12 }}>
          {showtimes.map((st) => (
            <li key={st.id}
                style={{ padding: 12, border: "1px solid #eee", borderRadius: 8, marginBottom: 10 }}>
              <div><b>Theatre:</b> {st.theatreId}</div>
              <div><b>Starts:</b> {new Date(st.startsAt.seconds * 1000).toLocaleString()}</div>
              <div><b>Price:</b> ${(st.priceCents / 100).toFixed(2)}</div>
              <Link to={`/checkout/${st.id}`} style={{ display: "inline-block", marginTop: 8 }}>
                Select seats →
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
