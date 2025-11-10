// src/layouts/SiteLayout.jsx
import { Outlet, useNavigate } from "react-router-dom";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";

export default function SiteLayout() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        onMovies={() => navigate("/movies")}
        onRewards={() => navigate("/rewards")} 
        onLogin={() => navigate("/login")}
        onProfile={() => navigate("/profile")}
      />
      <main className="flex-1">
        <div className="container mx-auto px-6 py-6">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
}
