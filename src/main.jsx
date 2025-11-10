// src/main.jsx
import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider, createBrowserRouter } from "react-router-dom";
import { AuthProvider } from "./state/AuthContext";

import SiteLayout from "./layouts/SiteLayout";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Checkout from "./pages/Checkout.jsx";
import Movie from "./pages/Movie.jsx";
import Rewards from "./pages/Rewards.jsx";
import Profile from "./pages/Profile.jsx";
import CheckBooking from "./pages/CheckBooking.jsx";
import MovieList from "./pages/MovieList.jsx"; 
import "./index.css";

const router = createBrowserRouter([
  {
    element: <SiteLayout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/login", element: <Login /> },
      { path: "/signup", element: <Signup /> },
      { path: "/movie/:movieId", element: <Movie /> },
      { path: "/rewards", element: <Rewards /> },
      { path: "/checkout/:showtimeId?", element: <Checkout /> },
      { path: "/profile", element: <Profile /> },
      { path: "/movies", element: <MovieList /> },
      { path: "/bookings", element: <CheckBooking /> }, // ← NEW
    ],
  },
]);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </React.StrictMode>
);
