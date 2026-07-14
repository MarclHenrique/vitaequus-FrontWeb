import { useEffect, useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import {
    LayoutGrid,
    Stethoscope,
    Package,
    Search,
    Bell,
    Database,
    HeartPulse,
} from "lucide-react";
import { GiHorseshoe } from "react-icons/gi";
import LogoVitaEquus from "../../assets/logo_vitaequus.png";
import { getAuthSession, getLoggedUser, saveAuthSession, type AuthUser } from "../../lib/auth";
import { buscarMeuPerfilVeterinario } from "../../services/veterinarios";

interface NavItem {
    to: string;
    label: string;
    icon: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
    { to: "/", label: "Visao Geral", icon: <LayoutGrid className="h-5 w-5" /> },
    {
        to: "/plantel",
        label: "Cavalos",
        icon: <GiHorseshoe className="h-5 w-5" />,
    },
    {
        to: "/reproducao",
        label: "Reproducao",
        icon: <HeartPulse className="h-5 w-5" />,
    },
    {
        to: "/clinico",
        label: "Clinico",
        icon: <Stethoscope className="h-5 w-5" />,
    },
    {
        to: "/farmacia",
        label: "Estoque Farmacia",
        icon: <Package className="h-5 w-5" />,
    },
    {
        to: "/cadastros",
        label: "Cadastros",
        icon: <Database className="h-5 w-5" />,
    },
];

export default function MainLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [loggedUser, setLoggedUser] = useState<AuthUser | null>(() => getLoggedUser());
    const navigate = useNavigate();

    useEffect(() => {
        let isMounted = true;

        async function carregarUsuarioLogado() {
            try {
                const perfil = await buscarMeuPerfilVeterinario();
                if (!isMounted) return;

                const updatedUser: AuthUser = {
                    ...(getLoggedUser() ?? {}),
                    nome: perfil.nome,
                    email: perfil.email,
                    registro_profissional: perfil.registroProfissional ?? perfil.registro_profissional,
                    telefone: perfil.telefone,
                    base_cidade: perfil.baseCidade ?? perfil.base_cidade,
                    tipo: perfil.role ?? perfil.tipo,
                };

                setLoggedUser(updatedUser);

                const session = getAuthSession();
                if (session) {
                    saveAuthSession({ ...session, user: updatedUser });
                }
            } catch {
                if (isMounted) {
                    setLoggedUser(getLoggedUser());
                }
            }
        }

        void carregarUsuarioLogado();

        return () => {
            isMounted = false;
        };
    }, []);

    const displayName = typeof loggedUser?.nome === "string" ? loggedUser.nome : "Veterinario";
    const displayRole = typeof loggedUser?.email === "string" ? loggedUser.email : "Usuario autenticado";
    const initials =
        displayName
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((name) => name[0]?.toUpperCase() ?? "")
            .join("") || "VE";

    return (
        <div className="flex min-h-screen bg-neutral-50">
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-30 bg-black/40 md:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            <aside
                className={`
          fixed inset-y-0 left-0 z-40 flex w-sidebar flex-col
          bg-brand-blue transition-transform duration-200
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0 md:sticky md:top-0 md:h-screen md:z-auto
        `}
            >
                <div className="flex items-center justify-center rounded-b-lg border-b border-brand-blue/10 p-2">
                    <img src={LogoVitaEquus} alt="Logo VitaEquus" className="h-40 w-48 rounded-lg" />
                </div>

                <nav className="mt-2 flex-1 space-y-1 px-3 pt-8">
                    {NAV_ITEMS.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.to === "/"}
                            onClick={() => setSidebarOpen(false)}
                            className={({ isActive }) =>
                                `flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                                    isActive
                                        ? "bg-brand-green font-bold text-brand-blue shadow-sm"
                                        : "text-white/70 hover:bg-white/10 hover:text-white"
                                }`
                            }
                        >
                            {item.icon}
                            {item.label}
                        </NavLink>
                    ))}
                </nav>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-neutral-200 bg-white px-4 py-3 md:px-8">
                    <button
                        type="button"
                        aria-label="Abrir menu"
                        onClick={() => setSidebarOpen(true)}
                        className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 md:hidden"
                    >
                        <svg
                            className="h-6 w-6"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M4 6h16M4 12h16M4 18h16"
                            />
                        </svg>
                    </button>

                    <div className="relative max-w-lg flex-1">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                        <input
                            type="text"
                            placeholder="Buscar cavalo, prontuario..."
                            className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-2 pl-10 pr-4 text-sm text-neutral-700 placeholder:text-neutral-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20"
                        />
                    </div>

                    <div className="flex items-center gap-5">
                        <button
                            type="button"
                            aria-label="Notificacoes"
                            className="relative rounded-lg p-2 text-neutral-500 transition-colors hover:bg-neutral-100"
                        >
                            <Bell className="h-5 w-5" />
                            <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                                2
                            </span>
                        </button>

                        <div
                            className="flex cursor-pointer items-center gap-3 rounded-lg p-2 transition-colors hover:bg-neutral-100"
                            onClick={() => navigate("/perfil")}
                            title="Meu Perfil"
                        >
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-blue text-sm font-bold text-white select-none">
                                {initials}
                            </div>
                            <div className="hidden leading-tight sm:block">
                                <p className="text-sm font-semibold text-neutral-800">{displayName}</p>
                                <p className="text-xs text-neutral-500">{displayRole}</p>
                            </div>
                        </div>
                    </div>
                </header>

                <main className="flex-1 p-4 md:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
