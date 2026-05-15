import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Camera, Save } from "lucide-react";
import { atualizarAnimal, cadastrarAnimal, enviarFotoAnimal, obterAnimal } from "../../services/animalService";
import { listarCuidadores, listarPropriedadesDoCuidador } from "../../services/cuidadorService";
import { listarPropriedades, type Propriedade } from "../../services/propriedades";
import { listarProprietarios, type Proprietario } from "../../services/proprietarios";
import { listarRacas } from "../../services/racaService";
import type { AnimalRequest, CategoriaAnimal, Cuidador, CuidadorPropriedade, Raca, SexoAnimal, StatusAnimal } from "../../types/api";

interface AnimalFormState {
  identificacao: string;
  nome: string;
  categoria: CategoriaAnimal | "";
  sexo: SexoAnimal | "";
  dataNascimento: string;
  racaId: string;
  pelagem: string;
  propriedadeId: string;
  proprietarioId: string;
  cuidadorPropriedadeId: string;
  status: StatusAnimal;
  biografia: string;
}

const INITIAL: AnimalFormState = {
  identificacao: "",
  nome: "",
  categoria: "",
  sexo: "",
  dataNascimento: "",
  racaId: "",
  pelagem: "",
  propriedadeId: "",
  proprietarioId: "",
  cuidadorPropriedadeId: "",
  status: "ATIVO",
  biografia: "",
};

const CATEGORIAS: CategoriaAnimal[] = ["GARANHAO", "EGUA", "POTRO", "RECEPTORA"];
const STATUS: StatusAnimal[] = ["ATIVO", "VENDIDO", "OBITO"];
const CATEGORIA_LABEL: Record<CategoriaAnimal, string> = {
  GARANHAO: "Garanhao",
  EGUA: "Egua",
  POTRO: "Potro",
  RECEPTORA: "Receptora",
};
const STATUS_LABEL: Record<StatusAnimal, string> = {
  ATIVO: "Ativo",
  VENDIDO: "Vendido",
  OBITO: "Obito",
};
const inputClass = "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function AnimalFormPage({ mode }: { mode: "create" | "edit" }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form, setForm] = useState<AnimalFormState>(INITIAL);
  const [racas, setRacas] = useState<Raca[]>([]);
  const [propriedades, setPropriedades] = useState<Propriedade[]>([]);
  const [proprietarios, setProprietarios] = useState<Proprietario[]>([]);
  const [cuidadores, setCuidadores] = useState<Cuidador[]>([]);
  const [vinculos, setVinculos] = useState<CuidadorPropriedade[]>([]);
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(mode === "edit");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function carregarBase() {
      setErrorMsg("");
      try {
        const [racasData, propriedadesData, proprietariosData, cuidadoresData] = await Promise.all([
          listarRacas(),
          listarPropriedades(),
          listarProprietarios(),
          listarCuidadores(),
        ]);

        const vinculosData = await carregarVinculos(cuidadoresData);

        if (!isMounted) return;
        setRacas(racasData.filter((raca) => raca.status !== 1));
        setPropriedades(propriedadesData);
        setProprietarios(proprietariosData);
        setCuidadores(cuidadoresData);
        setVinculos(vinculosData.filter((vinculo) => vinculo.status !== 1));
      } catch (error) {
        if (isMounted) setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar os dados auxiliares.");
      }
    }

    void carregarBase();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (mode !== "edit" || !id) return;
    let isMounted = true;

    async function carregarAnimal() {
      setIsLoading(true);
      setErrorMsg("");

      try {
        const animal = await obterAnimal(id!);
        if (!isMounted) return;
        setForm({
          identificacao: animal.identificacao ?? "",
          nome: animal.nome ?? "",
          categoria: animal.categoria ?? "",
          sexo: animal.sexo ?? "",
          dataNascimento: animal.dataNascimento ?? "",
          racaId: animal.racaId ? String(animal.racaId) : "",
          pelagem: animal.pelagem ?? "",
          propriedadeId: animal.propriedadeId ? String(animal.propriedadeId) : "",
          proprietarioId: animal.proprietarioId ? String(animal.proprietarioId) : "",
          cuidadorPropriedadeId: animal.cuidadorPropriedadeId ? String(animal.cuidadorPropriedadeId) : "",
          status: animal.status ?? "ATIVO",
          biografia: animal.biografia ?? "",
        });
        if (animal.fotoUrl) setFotoPreview(animal.fotoUrl);
      } catch (error) {
        if (isMounted) setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar o animal.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void carregarAnimal();

    return () => {
      isMounted = false;
    };
  }, [id, mode]);

  const vinculosDisponiveis = useMemo(() => {
    if (!form.propriedadeId) return vinculos;
    return vinculos.filter((vinculo) => String(getVinculoPropriedadeId(vinculo)) === form.propriedadeId);
  }, [form.propriedadeId, vinculos]);

  const update = (field: keyof AnimalFormState, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "categoria" && value === "GARANHAO") next.sexo = "M";
      if (field === "categoria" && (value === "EGUA" || value === "RECEPTORA")) next.sexo = "F";
      if (field === "propriedadeId") next.cuidadorPropriedadeId = "";
      return next;
    });
  };

  const handleFotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFotoFile(file);
    setFotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const validationError = validateAnimal(form);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setIsSaving(true);
    try {
      const payload: AnimalRequest = {
        identificacao: form.identificacao,
        nome: form.nome,
        categoria: form.categoria as CategoriaAnimal,
        sexo: form.sexo as SexoAnimal,
        dataNascimento: form.dataNascimento,
        racaId: Number(form.racaId),
        pelagem: form.pelagem,
        propriedadeId: Number(form.propriedadeId),
        proprietarioId: Number(form.proprietarioId),
        cuidadorPropriedadeId: form.cuidadorPropriedadeId ? Number(form.cuidadorPropriedadeId) : undefined,
        status: form.status,
        biografia: form.biografia,
      };

      const animal = mode === "edit" && id ? await atualizarAnimal(id, payload) : await cadastrarAnimal(payload);

      if (fotoFile) {
        await enviarFotoAnimal(animal.id, fotoFile);
      }

      setSuccessMsg(mode === "edit" ? "Animal atualizado com sucesso." : "Animal cadastrado com sucesso.");
      window.setTimeout(() => navigate(mode === "edit" ? `/plantel/${animal.id}` : "/plantel"), 900);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel salvar o animal.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition-colors hover:text-brand-blue">
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </button>

      <div>
        <h1 className="text-2xl font-bold text-brand-blue">{mode === "edit" ? "Editar Dados do Animal" : "Cadastrar Novo Equino"}</h1>
        <p className="mt-1 text-sm text-neutral-500">Preencha os dados usando os valores aceitos pela API.</p>
      </div>

      <form onSubmit={handleSubmit} className="mx-auto max-w-4xl rounded-xl border border-neutral-200 bg-white shadow-sm">
        {(isLoading || errorMsg || successMsg) && (
          <div className="space-y-2 border-b border-neutral-100 p-6">
            {isLoading && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">Carregando dados...</div>}
            {errorMsg && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg}</div>}
            {successMsg && <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">{successMsg}</div>}
          </div>
        )}

        <div className="flex flex-col items-center border-b border-neutral-100 p-6">
          <label className="relative flex h-32 w-32 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-gray-300 bg-gray-100 transition hover:bg-gray-200">
            {fotoPreview ? <img src={fotoPreview} alt="Foto do animal" className="h-full w-full object-cover" /> : <><Camera className="h-8 w-8 text-gray-400" /><span className="mt-2 text-sm text-gray-500">Adicionar Foto</span></>}
            <input type="file" accept="image/*" onChange={handleFotoChange} className="absolute inset-0 opacity-0" />
          </label>
        </div>

        <Section title="Identificacao Basica">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <Field label="Nome do Animal" value={form.nome} onChange={(value) => update("nome", value)} required />
            <Field label="Identificacao" value={form.identificacao} onChange={(value) => update("identificacao", value)} required />
            <Field label="Data de Nascimento" type="date" value={form.dataNascimento} onChange={(value) => update("dataNascimento", value)} required />
          </div>
        </Section>

        <Section title="Caracteristicas">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-4">
            <Select label="Categoria" value={form.categoria} onChange={(value) => update("categoria", value)} required>
              <option value="">Selecione...</option>
              {CATEGORIAS.map((item) => <option key={item} value={item}>{CATEGORIA_LABEL[item]}</option>)}
            </Select>
            <Select label="Sexo" value={form.sexo} onChange={(value) => update("sexo", value)} required>
              <option value="">Selecione...</option>
              <option value="M">M</option>
              <option value="F">F</option>
            </Select>
            <Select label="Raca" value={form.racaId} onChange={(value) => update("racaId", value)} required>
              <option value="">Selecione...</option>
              {racas.map((raca) => <option key={raca.id} value={raca.id}>{raca.nome}</option>)}
            </Select>
            <Field label="Pelagem" value={form.pelagem} onChange={(value) => update("pelagem", value)} required />
          </div>
        </Section>

        <Section title="Propriedade e Responsaveis">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <Select label="Propriedade Atual" value={form.propriedadeId} onChange={(value) => update("propriedadeId", value)} required>
              <option value="">Selecione...</option>
              {propriedades.map((propriedade) => <option key={propriedade.id} value={propriedade.id}>{propriedade.nome}</option>)}
            </Select>
            <Select label="Proprietario" value={form.proprietarioId} onChange={(value) => update("proprietarioId", value)} required>
              <option value="">Selecione...</option>
              {proprietarios.map((proprietario) => <option key={proprietario.id} value={proprietario.id}>{proprietario.nome}</option>)}
            </Select>
            <Select label="Cuidador / Vinculo" value={form.cuidadorPropriedadeId} onChange={(value) => update("cuidadorPropriedadeId", value)}>
              <option value="">Sem cuidador vinculado</option>
              {vinculosDisponiveis.map((vinculo) => <option key={vinculo.id} value={vinculo.id}>{getVinculoLabel(vinculo, cuidadores)}</option>)}
            </Select>
          </div>
        </Section>

        <Section title="Status e Biografia">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-[220px_1fr]">
            <Select label="Status" value={form.status} onChange={(value) => update("status", value)} required>
              {STATUS.map((item) => <option key={item} value={item}>{STATUS_LABEL[item]}</option>)}
            </Select>
            <div className="space-y-1.5">
              <label htmlFor="biografia" className="block text-sm font-semibold text-neutral-700">Biografia</label>
              <textarea id="biografia" rows={3} value={form.biografia} onChange={(event) => update("biografia", event.target.value)} className="w-full resize-none rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20" />
            </div>
          </div>
        </Section>

        <div className="flex items-center justify-end gap-4 rounded-b-xl bg-neutral-50 px-6 py-4">
          <button type="button" onClick={() => navigate(-1)} className="rounded-lg px-5 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100">Cancelar</button>
          <button type="submit" disabled={isLoading || isSaving} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 disabled:opacity-70">
            <Save className="h-4 w-4" />
            {isSaving ? "Salvando..." : "Salvar Animal"}
          </button>
        </div>
      </form>
    </div>
  );
}

async function carregarVinculos(cuidadores: Cuidador[]) {
  const nested = await Promise.all(
    cuidadores.map(async (cuidador) => {
      try {
        const vinculos = await listarPropriedadesDoCuidador(cuidador.id);
        return vinculos.map((vinculo) => ({ ...vinculo, cuidadorId: vinculo.cuidadorId ?? cuidador.id, nomeCuidador: vinculo.nomeCuidador ?? cuidador.nome }));
      } catch {
        return [] as CuidadorPropriedade[];
      }
    }),
  );

  return nested.flat();
}

function validateAnimal(form: AnimalFormState) {
  if (form.categoria === "GARANHAO" && form.sexo !== "M") return "Garanhao exige sexo M.";
  if ((form.categoria === "EGUA" || form.categoria === "RECEPTORA") && form.sexo !== "F") return "Egua e Receptora exigem sexo F.";
  return "";
}

function getVinculoPropriedadeId(vinculo: CuidadorPropriedade) {
  if (typeof vinculo.propriedadeId === "number") return vinculo.propriedadeId;
  if (typeof vinculo.propriedade === "number") return vinculo.propriedade;
  if (typeof vinculo.propriedade === "object" && vinculo.propriedade !== null && typeof vinculo.propriedade.id === "number") return vinculo.propriedade.id;
  return undefined;
}

function getVinculoLabel(vinculo: CuidadorPropriedade, cuidadores: Cuidador[]) {
  const cuidadorNome = vinculo.nomeCuidador ?? cuidadores.find((cuidador) => cuidador.id === vinculo.cuidadorId)?.nome ?? "Cuidador";
  const propriedadeNome = typeof vinculo.propriedade === "object" && vinculo.propriedade?.nome ? vinculo.propriedade.nome : vinculo.nomePropriedade;
  return propriedadeNome ? `${cuidadorNome} - ${propriedadeNome}` : `${cuidadorNome} - vinculo #${vinculo.id}`;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-5 border-b border-neutral-100 p-6">
      <h2 className="text-lg font-semibold text-brand-blue">{title}</h2>
      {children}
    </div>
  );
}

function Field({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-semibold text-neutral-700">{label}</label>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} className={inputClass} />
    </div>
  );
}

function Select({ label, value, onChange, children, required = false }: { label: string; value: string; onChange: (value: string) => void; children: React.ReactNode; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-semibold text-neutral-700">{label}</label>
      <select value={value} onChange={(event) => onChange(event.target.value)} required={required} className={inputClass}>
        {children}
      </select>
    </div>
  );
}
