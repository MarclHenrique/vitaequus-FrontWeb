import { Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "../components/Layout/MainLayout";
import ProtectedRoute from "../components/Auth/ProtectedRoute";

// Autenticação (acessíveis sem login)
import Login from "../pages/Login/Login";
import CadastroVeterinario from "../pages/CadastroVeterinario/CadastroVeterinario";

// Dashboard
import Dashboard from "../pages/Dashboard/Dashboard";

// Perfil e Configurações
import PerfilUsuario from "../pages/Perfil/PerfilUsuario";

// Operacional - Animais / Plantel
import Plantel from "../pages/Animais/Plantel";
import PerfilAnimal from "../pages/Animais/PerfilAnimal";
import NovoAnimal from "../pages/Animais/NovoAnimal";
import EditarAnimal from "../pages/Animais/EditarAnimal";

// Operacional - Reprodução
import CentralReproducao from "../pages/Reproducao/CentralReproducao";
import CheckupsGestacionais from "../pages/Reproducao/CheckupsGestacionais";
import Coberturas from "../pages/Reproducao/Coberturas";
import DetalhesGestacao from "../pages/Reproducao/DetalhesGestacao";
import ExamesReprodutivos from "../pages/Reproducao/ExamesReprodutivos";
import Gestacoes from "../pages/Reproducao/Gestacoes";
import Partos from "../pages/Reproducao/Partos";
import NovoExameReprodutivo from "../pages/Reproducao/NovoExameReprodutivo";
import NovaCobertura from "../pages/Reproducao/NovaCobertura";
import DiagnosticoGestacao from "../pages/Reproducao/DiagnosticoGestacao";
import NovoCheckupGestacional from "../pages/Reproducao/NovoCheckupGestacional";
import RegistroParto from "../pages/Reproducao/RegistroParto";
import DetalhesParto from "../pages/Reproducao/DetalhesParto";

// Operacional - Clínico
import ProntuariosClinicos from "../pages/Clinica/ProntuariosClinicos";
import NovoProntuario from "../pages/Clinica/NovoProntuario";
import DetalhesProntuario from "../pages/Clinica/DetalhesProntuario";

// Farmácia
import EstoqueFarmacia from "../pages/Farmacia/EstoqueFarmacia";
import NovoInsumo from "../pages/Farmacia/NovoInsumo";

// Cadastros Gerais
import CadastrosGerais from "../pages/CadastrosGerais/CadastrosGerais";
import NovoProprietario from "../pages/CadastrosGerais/NovoProprietario";
import NovaPropriedade from "../pages/CadastrosGerais/NovaPropriedade";
import NovoFornecedor from "../pages/CadastrosGerais/NovoFornecedor";
import EditarProprietario from "../pages/CadastrosGerais/EditarProprietario";
import EditarPropriedade from "../pages/CadastrosGerais/EditarPropriedade";
import EditarFornecedor from "../pages/CadastrosGerais/EditarFornecedor";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Autenticação (sem layout/proteção) */}
      <Route path="/login" element={<Login />} />
      <Route path="/cadastro" element={<CadastroVeterinario />} />

      <Route element={<ProtectedRoute />}>
        {/* Perfil e Configurações (protegido, mas fora do MainLayout) */}
        <Route path="/perfil" element={<PerfilUsuario />} />

        <Route element={<MainLayout />}>
          {/* Dashboard */}
          <Route index element={<Dashboard />} />

          {/* Operacional - Animais / Plantel */}
          <Route path="/plantel" element={<Plantel />} />
          <Route path="/plantel/novo" element={<NovoAnimal />} />
          <Route path="/plantel/:id" element={<PerfilAnimal />} />
          <Route path="/plantel/editar/:id" element={<EditarAnimal />} />

          {/* Operacional - Reprodução */}
          <Route path="/reproducao" element={<CentralReproducao />} />
          <Route path="/reproducao/exames" element={<ExamesReprodutivos />} />
          <Route path="/reproducao/novo-exame" element={<NovoExameReprodutivo />} />
          <Route path="/reproducao/exames/:id/editar" element={<NovoExameReprodutivo />} />
          <Route path="/reproducao/coberturas" element={<Coberturas />} />
          <Route path="/reproducao/nova-cobertura" element={<NovaCobertura />} />
          <Route path="/reproducao/coberturas/:id/editar" element={<NovaCobertura />} />
          <Route path="/reproducao/gestacoes" element={<Gestacoes />} />
          <Route path="/reproducao/gestacoes/:id" element={<DetalhesGestacao />} />
          <Route path="/reproducao/gestacoes/:id/resultado" element={<DiagnosticoGestacao />} />
          <Route path="/reproducao/diagnostico" element={<DiagnosticoGestacao />} />
          <Route path="/reproducao/checkups" element={<CheckupsGestacionais />} />
          <Route path="/reproducao/checkup" element={<NovoCheckupGestacional />} />
          <Route path="/reproducao/checkups/:checkupId/editar" element={<NovoCheckupGestacional />} />
          <Route path="/reproducao/gestacoes/:gestacaoId/checkups/:checkupId/editar" element={<NovoCheckupGestacional />} />
          <Route path="/reproducao/partos" element={<Partos />} />
          <Route path="/reproducao/parto" element={<RegistroParto />} />
          <Route path="/reproducao/partos/:id" element={<DetalhesParto />} />
          <Route path="/reproducao/partos/:id/editar" element={<RegistroParto />} />

          {/* Operacional - Clínico */}
          <Route path="/clinico" element={<ProntuariosClinicos />} />
          <Route path="/clinico/novo" element={<NovoProntuario />} />
          <Route path="/clinico/:id" element={<DetalhesProntuario />} />

          {/* Farmácia */}
          <Route path="/farmacia" element={<EstoqueFarmacia />} />
          <Route path="/farmacia/novo" element={<NovoInsumo />} />
          <Route path="/farmacia/editar/:id" element={<NovoInsumo />} />

          {/* Cadastros Gerais */}
          <Route path="/cadastros" element={<CadastrosGerais />} />
          <Route path="/cadastros/proprietario/novo" element={<NovoProprietario />} />
          <Route path="/cadastros/proprietario/editar/:id" element={<EditarProprietario />} />
          <Route path="/cadastros/propriedade/nova" element={<NovaPropriedade />} />
          <Route path="/cadastros/propriedade/editar/:id" element={<EditarPropriedade />} />
          <Route path="/cadastros/fornecedor/novo" element={<NovoFornecedor />} />
          <Route path="/cadastros/fornecedor/editar/:id" element={<EditarFornecedor />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
