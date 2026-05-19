type EmptyFallback = string | undefined;

function formatByMap(value: string | null | undefined, labels: Record<string, string>, fallback?: EmptyFallback) {
  if (!value) return fallback ?? "";
  return labels[value] ?? humanizeEnum(value);
}

export function humanizeEnum(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((part, index) => (index === 0 ? capitalize(part) : part))
    .join(" ");
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export const CATEGORIA_LABELS: Record<string, string> = {
  GARANHAO: "Garanhão",
  EGUA: "Égua",
  POTRO: "Potro",
  RECEPTORA: "Receptora",
};

export const SEXO_LABELS: Record<string, string> = {
  M: "Macho",
  F: "Fêmea",
};

export const STATUS_ANIMAL_LABELS: Record<string, string> = {
  ATIVO: "Ativo",
  VENDIDO: "Vendido",
  OBITO: "Óbito",
};

export const TIPO_ATENDIMENTO_LABELS: Record<string, string> = {
  CLINICO_GERAL: "Clínico geral",
  VACINACAO: "Vacinação",
  VERMIFUGACAO: "Vermifugação",
  EXAME_LABORATORIO: "Exame laboratorial",
};

export const TIPO_PROCEDIMENTO_LABELS: Record<string, string> = {
  MONTA_NATURAL: "Monta natural",
  IA: "IA",
  TE: "TE",
  ICSI: "ICSI",
};

export const TIPO_SEMEN_LABELS: Record<string, string> = {
  FRESCO: "Fresco",
  RESFRIADO: "Resfriado",
  CONGELADO: "Congelado",
};

export const EDEMA_UTERINO_LABELS: Record<string, string> = {
  AUSENTE: "Ausente",
  GRAU_1: "Grau 1",
  GRAU_2: "Grau 2",
  GRAU_3: "Grau 3",
  GRAU_4: "Grau 4",
  GRAU_5: "Grau 5",
};

export const CORPO_LUTEO_LABELS: Record<string, string> = {
  AUSENTE: "Ausente",
  OVARIO_ESQUERDO: "Ovário esquerdo",
  OVARIO_DIREITO: "Ovário direito",
  AMBOS: "Ambos",
};

export const VIA_ADMINISTRACAO_LABELS: Record<string, string> = {
  INTRAVENOSA: "Intravenosa",
  INTRAMUSCULAR: "Intramuscular",
  ORAL: "Oral",
  SUBCUTANEA: "Subcutânea",
};

export const RESULTADO_GESTACAO_LABELS: Record<string, string> = {
  PRENHE: "Prenhe",
  VAZIA: "Vazia",
  REABSORCAO: "Reabsorção",
  ABORTO: "Aborto",
};

export const STATUS_GESTACAO_LABELS: Record<string, string> = {
  EM_ANDAMENTO: "Em andamento",
  FINALIZADA: "Finalizada",
};

export const TIPO_PARTO_LABELS: Record<string, string> = {
  NORMAL: "Normal",
  DISTOCICO: "Distócico",
  CESARIANA: "Cesariana",
};

export const RESULTADO_PARTO_LABELS: Record<string, string> = {
  VIVO: "Vivo",
  MORTO: "Morto",
};

export const RESULTADO_POTRO_LABELS: Record<string, string> = {
  VIVO: "Vivo",
  MORTO: "Morto",
  NATIMORTO: "Natimorto",
};

export const CONDICAO_NEONATO_LABELS: Record<string, string> = {
  NORMAL: "Normal",
  PREMATURO: "Prematuro",
  FRACO: "Fraco",
  NECESSITA_OBSERVACAO: "Necessita observação",
  INTERNADO: "Internado",
};

export function formatCategoria(value?: string | null, fallback?: EmptyFallback) {
  return formatByMap(value, CATEGORIA_LABELS, fallback);
}

export function formatSexo(value?: string | null, fallback?: EmptyFallback) {
  return formatByMap(value, SEXO_LABELS, fallback);
}

export function formatStatusAnimal(value?: string | null, fallback?: EmptyFallback) {
  return formatByMap(value, STATUS_ANIMAL_LABELS, fallback);
}

export function formatTipoAtendimento(value?: string | null, fallback?: EmptyFallback) {
  return formatByMap(value, TIPO_ATENDIMENTO_LABELS, fallback);
}

export function formatTipoProcedimento(value?: string | null, fallback?: EmptyFallback) {
  return formatByMap(value, TIPO_PROCEDIMENTO_LABELS, fallback);
}

export function formatTipoSemen(value?: string | null, fallback?: EmptyFallback) {
  return formatByMap(value, TIPO_SEMEN_LABELS, fallback);
}

export function formatEdemaUterino(value?: string | null, fallback?: EmptyFallback) {
  return formatByMap(value, EDEMA_UTERINO_LABELS, fallback);
}

export function formatCorpoLuteo(value?: string | null, fallback?: EmptyFallback) {
  return formatByMap(value, CORPO_LUTEO_LABELS, fallback);
}

export function formatViaAdministracao(value?: string | null, fallback?: EmptyFallback) {
  return formatByMap(value, VIA_ADMINISTRACAO_LABELS, fallback);
}

export function formatResultadoGestacao(value?: string | null, fallback?: EmptyFallback) {
  return formatByMap(value, RESULTADO_GESTACAO_LABELS, fallback);
}

export function formatStatusGestacao(value?: string | null, fallback?: EmptyFallback) {
  return formatByMap(value, STATUS_GESTACAO_LABELS, fallback);
}

export function formatTipoParto(value?: string | null, fallback?: EmptyFallback) {
  return formatByMap(value, TIPO_PARTO_LABELS, fallback);
}

export function formatResultadoParto(value?: string | null, fallback?: EmptyFallback) {
  return formatByMap(value, RESULTADO_PARTO_LABELS, fallback);
}

export function formatResultadoPotro(value?: string | null, fallback?: EmptyFallback) {
  return formatByMap(value, RESULTADO_POTRO_LABELS, fallback);
}

export function formatCondicaoNeonato(value?: string | null, fallback?: EmptyFallback) {
  return formatByMap(value, CONDICAO_NEONATO_LABELS, fallback);
}
