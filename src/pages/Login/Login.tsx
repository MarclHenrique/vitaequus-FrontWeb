import { useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import LogoVitaEquus from "../../assets/logo_vitaequus.png";
import { createAuthSession, saveAuthSession } from "../../lib/auth";
import { SESSION_EXPIRED_MESSAGE } from "../../services/http";
import { login as loginRequest } from "../../services/auth";

export default function Login() {
    const [searchParams] = useSearchParams();
    const [showPassword, setShowPassword] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errorMsg, setErrorMsg] = useState(
        searchParams.get("motivo") === "sessao-expirada" ? SESSION_EXPIRED_MESSAGE : "",
    );
    const navigate = useNavigate();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg("");

        if (!email.includes("@")) {
            setErrorMsg("Por favor, insira um e-mail válido.");
            return;
        }

        if (password.trim() === "") {
            setErrorMsg("A senha não pode estar vazia.");
            return;
        }

        try {
            const data = await loginRequest({
                email,
                password,
            });

            saveAuthSession(createAuthSession(data));
            navigate("/");
        } catch (error: unknown) {
            setErrorMsg(error instanceof Error ? error.message : "Erro ao fazer login");
        }
    };

    return (
        <div className="min-h-screen w-full grid grid-cols-1 md:grid-cols-2">
            <div className="flex items-center justify-center bg-white px-6 py-12 sm:px-12 lg:px-20">
                <div className="w-full max-w-md space-y-8">
                    <img src={LogoVitaEquus} alt="Logo VitaEquus" className="mx-auto mb-4 h-40 rounded-lg" />

                    <div className="space-y-1">
                        <h1 className="text-2xl font-bold text-brand-blue sm:text-3xl">
                            Faça seu login
                        </h1>
                        <p className="text-sm text-neutral-500">
                            Insira suas credenciais para acessar o sistema.
                        </p>
                    </div>

                    {errorMsg && (
                        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                            {errorMsg}
                        </div>
                    )}

                    <form className="space-y-5" onSubmit={handleLogin}>
                        <div className="space-y-1.5">
                            <label
                                htmlFor="email"
                                className="block text-sm font-semibold text-neutral-700"
                            >
                                E-mail
                            </label>
                            <input
                                id="email"
                                type="email"
                                placeholder="seu@email.com"
                                autoComplete="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="block w-full rounded-lg border border-neutral-300 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/30"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label
                                htmlFor="password"
                                className="block text-sm font-semibold text-neutral-700"
                            >
                                Senha
                            </label>
                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="........"
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="block w-full rounded-lg border border-neutral-300 bg-neutral-50 px-4 py-2.5 pr-11 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/30"
                                />
                                <button
                                    type="button"
                                    aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                                    onClick={() => setShowPassword((v) => !v)}
                                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-neutral-400 transition-colors hover:text-neutral-600"
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-5 w-5" />
                                    ) : (
                                        <Eye className="h-5 w-5" />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center justify-between text-sm">
                            <label className="flex cursor-pointer select-none items-center gap-2">
                                <input
                                    type="checkbox"
                                    className="h-4 w-4 rounded border-neutral-300 text-brand-green accent-brand-green focus:ring-brand-green"
                                />
                                <span className="text-neutral-600">Lembrar de mim</span>
                            </label>
                            <a
                                href="#"
                                className="font-medium text-brand-blue transition-colors hover:text-brand-blue/80"
                            >
                                Esqueceu a senha?
                            </a>
                        </div>

                        <button
                            type="submit"
                            className="w-full rounded-lg bg-brand-blue px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue active:scale-[0.98]"
                        >
                            Entrar no sistema
                        </button>
                    </form>

                    <p className="text-center text-sm text-neutral-500">
                        Nao tem uma conta?{" "}
                        <Link
                            to="/cadastro"
                            className="font-medium text-brand-blue transition-colors hover:text-brand-blue/80"
                        >
                            Cadastre-se aqui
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
                            "A excelência no cuidado equino começa com a precisão dos dados diários."
                        </p>
                        <footer className="text-sm text-white/80">
                            Dr. Carlos, Diretor Veterinário
                        </footer>
                    </blockquote>
                </div>
            </div>
        </div>
    );
}
