import AuthRoutes from "./auth.routes";
import AppRoutes from "./app.routes";

export default function AppRouter() {
  const isAuthenticated = true; // Simulação para manter navegação ativa

  return isAuthenticated ? <AppRoutes /> : <AuthRoutes />;
}
