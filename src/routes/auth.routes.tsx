import { Routes, Route, Navigate } from "react-router-dom";
import Login from "../pages/Login/Login";
import CadastroVeterinario from "../pages/CadastroVeterinario/CadastroVeterinario";

export default function AuthRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/cadastro" element={<CadastroVeterinario />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
