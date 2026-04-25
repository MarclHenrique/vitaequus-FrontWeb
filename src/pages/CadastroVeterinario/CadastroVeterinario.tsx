import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff, ArrowRight, ArrowLeft, CheckCircle } from "lucide-react";
import LogoVitaEquus from "../../assets/logo_vitaequus.png";
import { cadastro } from "../../services/auth";

interface FormData {
  nome: string;
  registro_profissional: string;
  telefone: string;
  base_cidade: string;
  email: string;
  senha: string;
  confirmar_senha: string;
}

const initialFormData: FormData = {
  nome: "",
  registro_profissional: "",
  telefone: "",
  base_cidade: "",
  email: "",
  senha: "",
  confirmar_senha: "",
};

export default function CadastroVeterinario() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrorMsg("");
  };

  const handleNextStep = () => {
    setErrorMsg("");

    if (!formData.nome.trim()) {
      setErrorMsg("O nome completo e obrigatorio.");
      return;
    }

    if (!formData.registro_profissional.trim()) {
      setErrorMsg("O registro profissional (CRMV) e obrigatorio.");
      return;
    }

    if (!formData.telefone.trim()) {
      setErrorMsg("O telefone e obrigatorio.");
      return;
    }

    setCurrentStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!formData.email.includes("@")) {
      setErrorMsg("Por favor, insira um e-mail valido.");
      return;
    }

    if (formData.senha.length < 6) {
      setErrorMsg("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (formData.senha !== formData.confirmar_senha) {
      setErrorMsg("As senhas nao coincidem.");
      return;
    }

    try {
      setIsSubmitting(true);
      await cadastro(formData);
      setSuccessMsg("Cadastro realizado com sucesso! Redirecionando para o login...");
      setFormData(initialFormData);
      setCurrentStep(1);
      setTimeout(() => navigate("/login"), 1500);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Falha ao realizar cadastro.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const steps = [
    { number: 1, label: "Perfil" },
    { number: 2, label: "Acesso" },
  ];

  const inputClass =
    "block w-full rounded-lg border border-neutral-300 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/30";

  return (
    <div className="min-h-screen w-full grid grid-cols-1 md:grid-cols-2">
      <div className="flex items-center justify-center bg-white px-6 py-12 sm:px-12 lg:px-20">
        <div className="w-full max-w-lg space-y-8">
          <img src={LogoVitaEquus} alt="Logo VitaEquus" className="mx-auto mb-2 h-28 rounded-lg" />

          <div className="space-y-1 text-center">
            <h1 className="text-2xl font-bold text-brand-blue sm:text-3xl">Crie sua conta profissional</h1>
            <p className="text-sm text-neutral-500">Preencha as informacoes abaixo para comecar.</p>
          </div>

          <div className="flex items-center justify-center gap-2">
            {steps.map((step, idx) => (
              <div key={step.number} className="flex items-center gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition-colors ${
                      currentStep > step.number
                        ? "bg-brand-green text-white"
                        : currentStep === step.number
                          ? "bg-brand-blue text-white"
                          : "bg-neutral-200 text-neutral-500"
                    }`}
                  >
                    {currentStep > step.number ? <CheckCircle className="h-5 w-5" /> : step.number}
                  </span>
                  <span
                    className={`text-sm font-medium ${
                      currentStep >= step.number ? "text-neutral-800" : "text-neutral-400"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                {idx < steps.length - 1 && (
                  <div
                    className={`mx-2 h-px w-16 transition-colors ${
                      currentStep > step.number ? "bg-brand-green" : "bg-neutral-300"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg}</div>
          )}
          {successMsg && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              {successMsg}
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            {currentStep === 1 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="nome" className="block text-sm font-semibold text-neutral-700">
                    Nome Completo <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="nome"
                    type="text"
                    placeholder="Seu nome completo"
                    value={formData.nome}
                    onChange={(e) => handleChange("nome", e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="registro_profissional" className="block text-sm font-semibold text-neutral-700">
                    Registro Profissional (CRMV) <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="registro_profissional"
                    type="text"
                    placeholder="Ex: CRMV-SP 12345"
                    value={formData.registro_profissional}
                    onChange={(e) => handleChange("registro_profissional", e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="telefone" className="block text-sm font-semibold text-neutral-700">
                    Telefone / Celular <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="telefone"
                    type="text"
                    placeholder="(00) 00000-0000"
                    value={formData.telefone}
                    onChange={(e) => handleChange("telefone", e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="base_cidade" className="block text-sm font-semibold text-neutral-700">
                    Cidade Base <span className="text-xs font-normal text-neutral-400">(Opcional)</span>
                  </label>
                  <input
                    id="base_cidade"
                    type="text"
                    placeholder="Sua cidade principal de atuacao"
                    value={formData.base_cidade}
                    onChange={(e) => handleChange("base_cidade", e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Link to="/login" className="text-sm font-medium text-brand-blue transition-colors hover:text-brand-blue/80">
                    Ja tenho conta
                  </Link>
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 active:scale-[0.98]"
                  >
                    Proximo Passo
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="email" className="block text-sm font-semibold text-neutral-700">
                    E-mail de Acesso <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
                    autoComplete="email"
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="senha" className="block text-sm font-semibold text-neutral-700">
                    Senha <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="senha"
                      type={showPassword ? "text" : "password"}
                      placeholder="Digite sua senha"
                      autoComplete="new-password"
                      value={formData.senha}
                      onChange={(e) => handleChange("senha", e.target.value)}
                      className={`${inputClass} pr-11`}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-neutral-400 transition-colors hover:text-neutral-600"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="confirmar_senha" className="block text-sm font-semibold text-neutral-700">
                    Confirmar Senha <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="confirmar_senha"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Repita sua senha"
                      autoComplete="new-password"
                      value={formData.confirmar_senha}
                      onChange={(e) => handleChange("confirmar_senha", e.target.value)}
                      className={`${inputClass} pr-11`}
                    />
                    <button
                      type="button"
                      aria-label={showConfirmPassword ? "Ocultar senha" : "Mostrar senha"}
                      onClick={() => setShowConfirmPassword((value) => !value)}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-neutral-400 transition-colors hover:text-neutral-600"
                    >
                      {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentStep(1);
                      setErrorMsg("");
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-700 shadow-sm transition hover:bg-neutral-50 active:scale-[0.98]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Voltar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isSubmitting ? "Cadastrando..." : "Finalizar Cadastro"}
                  </button>
                </div>
              </div>
            )}
          </form>

          <p className="text-center text-sm text-neutral-500">
            Ja tem uma conta?{" "}
            <Link to="/login" className="font-medium text-brand-blue transition-colors hover:text-brand-blue/80">
              Faca login
            </Link>
          </p>
        </div>
      </div>

      <div
        className="relative hidden bg-neutral-800 bg-cover bg-center md:flex md:flex-col md:justify-end"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1553284965-83fd3e82fa5a?auto=format&fit=crop&w=1600&q=80')",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20" />

        <div className="relative z-10 p-10 lg:p-14">
          <blockquote className="space-y-3">
            <p className="text-xl font-bold leading-snug text-white lg:text-2xl">
              "Junte-se a comunidade de profissionais que confiam no VitaEquus para cuidar do plantel."
            </p>
            <footer className="text-sm text-white/80">Equipe VitaEquus</footer>
          </blockquote>
        </div>
      </div>
    </div>
  );
}
