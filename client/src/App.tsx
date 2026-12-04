import { BrowserRouter, Routes, Route } from "react-router-dom";

import Welcome from "./pages/Welcome";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import Clans from "./pages/Clans";
import ExploreClans from "./pages/ExploreClans";
import Players from "./pages/Players";
import Servers, { ExploreServers } from "./pages/Servers";
import Settings from "./pages/Settings";

import ProtectedRoute from "./components/auth/ProtectedRoute";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Welcome />} />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        {/* Protected routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/home" element={<Home />} />
          <Route path="/servers" element={<Servers />} />
          <Route path="/servers/explore" element={<ExploreServers />} />
          <Route path="/clans" element={<Clans />} />
          <Route path="/clans/explore" element={<ExploreClans />} />
          <Route path="/players" element={<Players />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;