import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Loader from "./components/Loader";

// Each page is downloaded only when it is opened
const Home = lazy(() => import("./pages/Home"));
const GameMenu = lazy(() => import("./pages/GameMenu"));
const Friends = lazy(() => import("./pages/Friends"));
const Lobby = lazy(() => import("./pages/Lobby"));

export default function App() {
  return (
    <Suspense fallback={<Loader text="Loading..." />}>
      <Routes>
        {/* Every page sits inside Layout (header + profile corner) */}
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/game/:gameId" element={<GameMenu />} />
          <Route path="/game/:gameId/friends" element={<Friends />} />
          <Route path="/room/:code" element={<Lobby />} />
        </Route>
      </Routes>
    </Suspense>
  );
}