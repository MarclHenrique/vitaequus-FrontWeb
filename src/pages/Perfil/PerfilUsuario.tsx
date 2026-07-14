import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check, Edit2, Lock, LogOut, ShieldCheck, User, X } from "lucide-react";
import { clearAuthSession, getAuthSession, saveAuthSession } from "../../lib/auth";
import {
  alterarMinhaSenhaVeterinario,
  atualizarMeuPerfilVeterinario,
  buscarMeuPerfilVeterinario,
  type VeterinarioPerfil,
} from "../../services/veterinarios";

interface PerfilForm {
  nome: string;
  registroProfissional: string;
  telefone: string;
  email: string;
  baseCidade: string;
  role: string;
}

interface SenhaForm {
  senhaAtual: string;
  novaSenha: string;
  confirmarNovaSenha: string;
}

type ToastType = "success" | "error";
type Toast = { type: ToastType; message: string } | null;

const EMPTY_PERFIL: PerfilForm = {
  nome: "",
  registroProfissional: "",
  telefone: "",
  email: "",
  baseCidade: "",
  role: "",
};

const EMPTY_SENHA: SenhaForm = {
  senhaAtual: "",
  novaSenha: "",
  confirmarNovaSenha: "",
};

function valueFrom(record: VeterinarioPerfil, keys: Array<keyof VeterinarioPerfil>) {
  for (const key of keys) {
    const value = record[key];

    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }

  return "";
}

function mapPerfilToForm(perfil: VeterinarioPerfil): PerfilForm {
  return {
    nome: valueFrom(perfil, ["nome", "nomeCompleto", "nome_completo", "name", "fullName", "full_name"]),
    registroProfissional: valueFrom(perfil, ["registroProfissional", "registro_profissional", "crmv", "registro"]),
    telefone: valueFrom(perfil, ["telefone", "phone", "celular"]),
    email: valueFrom(perfil, ["email", "username", "login"]),
    baseCidade: valueFrom(perfil, ["baseCidade", "base_cidade", "cidade", "city"]),
    role: valueFrom(perfil, ["role", "tipo", "authority"]),
  };
}

export default function PerfilUsuario() {
  const navigate = useNavigate();
  const [perfil, setPerfil] = useState<PerfilForm>(EMPTY_PERFIL);
  const [perfilEditado, setPerfilEditado] = useState<PerfilForm>(EMPTY_PERFIL);
  const [senha, setSenha] = useState<SenhaForm>(EMPTY_SENHA);
  const [isEditingPerfil, setIsEditingPerfil] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingPerfil, setIsSavingPerfil] = useState(false);
  const [isSavingSenha, setIsSavingSenha] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [toast, setToast] = useState<Toast>(null);

  const initials = useMemo(() => {
    return (
      perfil.nome
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((name) => name[0]?.toUpperCase() ?? "")
        .join("") || "VE"
    );
  }, [perfil.nome]);

  const inputClass =
    "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500";

  function showToast(message: string, type: ToastType = "success") {
    setToast({ type, message });
    window.setTimeout(() => setToast(null), 3500);
  }

  async function carregarPerfil() {
    setIsLoading(true);
    setErrorMsg("");

    try {
      const data = await buscarMeuPerfilVeterinario();
      const mappedPerfil = mapPerfilToForm(data);
      setPerfil(mappedPerfil);
      setPerfilEditado(mappedPerfil);

      const session = getAuthSession();
      if (session) {
        saveAuthSession({
          ...session,
          user: {
            ...(typeof session.user === "object" && session.user !== null ? session.user : {}),
            nome: mappedPerfil.nome,
            email: mappedPerfil.email,
            registro_profissional: mappedPerfil.registroProfissional,
            telefone: mappedPerfil.telefone,
            base_cidade: mappedPerfil.baseCidade,
            tipo: mappedPerfil.role,
          },
        });
      }
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar o perfil do veterinario.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void carregarPerfil();
  }, []);

  async function handleSavePerfil() {
    setIsSavingPerfil(true);
    setErrorMsg("");

    try {
      await atualizarMeuPerfilVeterinario({
        nome: perfilEditado.nome.trim(),
        telefone: perfilEditado.telefone.trim(),
        email: perfilEditado.email.trim(),
        baseCidade: perfilEditado.baseCidade.trim(),
      });
      await carregarPerfil();
      setIsEditingPerfil(false);
      showToast("Perfil atualizado com sucesso.");
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel atualizar o perfil do veterinario.");
    } finally {
      setIsSavingPerfil(false);
    }
  }

  function handleCancelPerfil() {
    setPerfilEditado(perfil);
    setIsEditingPerfil(false);
    setErrorMsg("");
  }

  async function handleSaveSenha() {
    setErrorMsg("");

    if (senha.novaSenha !== senha.confirmarNovaSenha) {
      setErrorMsg("As novas senhas nao conferem.");
      return;
    }

    setIsSavingSenha(true);

    try {
      await alterarMinhaSenhaVeterinario({
        senhaAtual: senha.senhaAtual,
        novaSenha: senha.novaSenha,
      });
      setSenha(EMPTY_SENHA);
      setIsChangingPassword(false);
      showToast("Senha alterada com sucesso.");
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel alterar a senha.");
    } finally {
      setIsSavingSenha(false);
    }
  }

  function handleCancelSenha() {
    setSenha(EMPTY_SENHA);
    setIsChangingPassword(false);
    setErrorMsg("");
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {toast && (
        <div
          className={`fixed right-6 top-6 z-50 rounded-lg border p-3 text-sm font-semibold shadow-lg ${
            toast.type === "success" ? "border-green-200 bg-green-50 text-green-700" : "border-red-200 bg-red-50 text-red-600"
          }`}
        >
          {toast.message}
        </div>
      )}

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-neutral-200 bg-white px-6 py-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm font-semibold text-gray-500 transition-colors hover:text-brand-blue"
        >
          <ArrowLeft className="h-5 w-5" />
          Voltar para o Sistema
        </button>
        <button
          onClick={() => {
            clearAuthSession();
            navigate("/login");
          }}
          className="flex items-center gap-2 rounded-lg border border-red-500 px-4 py-2 text-sm font-semibold text-red-500 transition-colors hover:bg-red-50"
        >
          <LogOut className="h-5 w-5" />
          Sair da Conta
        </button>
      </header>

      <main className="mx-auto w-full max-w-6xl p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-brand-blue">Perfil do Veterinario</h1>
          <p className="mt-1 text-neutral-500">Gerencie seus dados profissionais e credenciais de acesso.</p>
        </div>

        {errorMsg && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <section className="space-y-8 lg:col-span-2">
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-3 text-brand-blue">
                  <div className="rounded-lg bg-brand-blue/10 p-2">
                    <User className="h-6 w-6" />
                  </div>
                  <h2 className="text-xl font-bold">Dados do Veterinario</h2>
                </div>

                {!isEditingPerfil ? (
                  <button
                    onClick={() => setIsEditingPerfil(true)}
                    className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-50 hover:text-brand-blue"
                    title="Editar perfil"
                    disabled={isLoading}
                  >
                    <Edit2 className="h-5 w-5" />
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={handleCancelPerfil}
                      className="flex items-center gap-1 rounded-lg p-2 text-sm font-semibold text-red-400 transition-colors hover:bg-red-50 hover:text-red-500"
                      disabled={isSavingPerfil}
                    >
                      <X className="h-4 w-4" /> Cancelar
                    </button>
                    <button
                      onClick={handleSavePerfil}
                      className="flex items-center gap-1 rounded-lg p-2 text-sm font-semibold text-brand-green transition-colors hover:bg-green-50 hover:text-green-600 disabled:opacity-60"
                      disabled={isSavingPerfil}
                    >
                      <Check className="h-4 w-4" /> {isSavingPerfil ? "Salvando..." : "Salvar"}
                    </button>
                  </div>
                )}
              </div>

              <div className="mb-8 flex flex-col items-center">
                <div className="flex h-32 w-32 items-center justify-center rounded-full border-4 border-gray-100 bg-brand-blue text-3xl font-bold text-white shadow-md">
                  {initials}
                </div>
              </div>

              {isLoading ? (
                <p className="py-8 text-center text-sm font-medium text-neutral-500">Carregando perfil...</p>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <Field
                    label="Nome"
                    value={perfil.nome}
                    isEditing={isEditingPerfil}
                    input={
                      <input
                        type="text"
                        value={perfilEditado.nome}
                        onChange={(event) => setPerfilEditado({ ...perfilEditado, nome: event.target.value })}
                        className={inputClass}
                      />
                    }
                  />
                  <Field
                    label="Registro profissional"
                    value={perfil.registroProfissional}
                    input={<input type="text" value={perfilEditado.registroProfissional} className={inputClass} disabled />}
                  />
                  <Field
                    label="Telefone"
                    value={perfil.telefone}
                    isEditing={isEditingPerfil}
                    input={
                      <input
                        type="text"
                        value={perfilEditado.telefone}
                        onChange={(event) => setPerfilEditado({ ...perfilEditado, telefone: event.target.value })}
                        className={inputClass}
                      />
                    }
                  />
                  <Field
                    label="E-mail"
                    value={perfil.email}
                    isEditing={isEditingPerfil}
                    input={
                      <input
                        type="email"
                        value={perfilEditado.email}
                        onChange={(event) => setPerfilEditado({ ...perfilEditado, email: event.target.value })}
                        className={inputClass}
                      />
                    }
                  />
                  <Field
                    label="Cidade base"
                    value={perfil.baseCidade}
                    isEditing={isEditingPerfil}
                    input={
                      <input
                        type="text"
                        value={perfilEditado.baseCidade}
                        onChange={(event) => setPerfilEditado({ ...perfilEditado, baseCidade: event.target.value })}
                        className={inputClass}
                      />
                    }
                  />
                  <Field
                    label="Role"
                    value={perfil.role}
                    input={<input type="text" value={perfilEditado.role} className={inputClass} disabled />}
                  />
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-3 text-brand-blue">
                  <div className="rounded-lg bg-brand-blue/10 p-2">
                    <Lock className="h-6 w-6" />
                  </div>
                  <h2 className="text-xl font-bold">Troca de Senha</h2>
                </div>

                {!isChangingPassword ? (
                  <button
                    onClick={() => setIsChangingPassword(true)}
                    className="text-sm font-semibold text-brand-blue transition-colors hover:text-brand-blue/80"
                  >
                    Alterar Senha
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={handleCancelSenha}
                      className="flex items-center gap-1 rounded-lg p-2 text-sm font-semibold text-red-400 transition-colors hover:bg-red-50 hover:text-red-500"
                      disabled={isSavingSenha}
                    >
                      <X className="h-4 w-4" /> Cancelar
                    </button>
                    <button
                      onClick={handleSaveSenha}
                      className="flex items-center gap-1 rounded-lg p-2 text-sm font-semibold text-brand-green transition-colors hover:bg-green-50 hover:text-green-600 disabled:opacity-60"
                      disabled={isSavingSenha}
                    >
                      <Check className="h-4 w-4" /> {isSavingSenha ? "Salvando..." : "Salvar"}
                    </button>
                  </div>
                )}
              </div>

              {isChangingPassword ? (
                <div className="grid grid-cols-1 gap-6">
                  <PasswordField
                    label="Senha atual"
                    value={senha.senhaAtual}
                    onChange={(value) => setSenha({ ...senha, senhaAtual: value })}
                    className={inputClass}
                  />
                  <PasswordField
                    label="Nova senha"
                    value={senha.novaSenha}
                    onChange={(value) => setSenha({ ...senha, novaSenha: value })}
                    className={inputClass}
                  />
                  <PasswordField
                    label="Confirmar nova senha"
                    value={senha.confirmarNovaSenha}
                    onChange={(value) => setSenha({ ...senha, confirmarNovaSenha: value })}
                    className={inputClass}
                  />
                </div>
              ) : (
                <p className="text-sm text-neutral-500">Use esta area para atualizar sua senha de acesso.</p>
              )}
            </div>
          </section>

          <aside className="lg:col-span-1">
            <div className="sticky top-24 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <div className="mb-6 flex items-center gap-3 text-brand-blue">
                <div className="rounded-lg bg-brand-blue/10 p-2">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h2 className="text-xl font-bold">Acesso</h2>
              </div>

              <div className="space-y-4">
                <ReadOnlySummary label="Veterinario" value={perfil.nome} />
                <ReadOnlySummary label="E-mail" value={perfil.email} />
                <ReadOnlySummary label="Role" value={perfil.role} />
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

function Field({
  label,
  value,
  isEditing = false,
  input,
}: {
  label: string;
  value: string;
  isEditing?: boolean;
  input: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-semibold text-neutral-700">{label}</label>
      {isEditing ? input : <p className="py-2.5 font-medium text-neutral-900">{value || "Nao informado"}</p>}
    </div>
  );
}

function PasswordField({
  label,
  value,
  onChange,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-semibold text-neutral-700">{label}</label>
      <input type="password" value={value} onChange={(event) => onChange(event.target.value)} className={className} />
    </div>
  );
}

function ReadOnlySummary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-neutral-100 bg-neutral-50 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-neutral-800">{value || "Nao informado"}</p>
    </div>
  );
}
