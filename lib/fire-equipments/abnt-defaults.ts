export interface ChecklistItemTemplate {
  id: string;
  grupo: string;
  titulo: string;
  obrigatorio: boolean;
}

export interface RegraAbntDefault {
  tipo: string;
  nome: string;
  norma_abnt: string;
  inspecao_meses: number | null;
  recarga_meses: number | null;
  teste_hidrostatico_meses: number | null;
  antecedencia_dias: number;
  checklist_template: ChecklistItemTemplate[];
}

export const REGRAS_ABNT_PADRAO: RegraAbntDefault[] = [
  {
    tipo: "extintor",
    nome: "Extintor de Incêndio",
    norma_abnt: "ABNT NBR 12962",
    inspecao_meses: 1,
    recarga_meses: 12,
    teste_hidrostatico_meses: 60,
    antecedencia_dias: 30,
    checklist_template: [
      { id: "ext-loc-1", grupo: "Localização e sinalização", titulo: "Acesso ao extintor desobstruído", obrigatorio: true },
      { id: "ext-loc-2", grupo: "Localização e sinalização", titulo: "Sinalização visual de parede/piso visível e íntegra", obrigatorio: true },
      { id: "ext-loc-3", grupo: "Localização e sinalização", titulo: "Suporte ou abrigo fixado na altura regulamentar", obrigatorio: true },
      { id: "ext-lac-1", grupo: "Lacre e pressão", titulo: "Lacre de segurança intacto", obrigatorio: true },
      { id: "ext-lac-2", grupo: "Lacre e pressão", titulo: "Pino de travamento presente e sem violação", obrigatorio: true },
      { id: "ext-lac-3", grupo: "Lacre e pressão", titulo: "Manômetro indicando faixa verde (pressão normal)", obrigatorio: false },
      { id: "ext-man-1", grupo: "Mangueira e difusor", titulo: "Mangueira sem rachaduras ou ressecamento", obrigatorio: false },
      { id: "ext-man-2", grupo: "Mangueira e difusor", titulo: "Mangueira sem obstruções", obrigatorio: false },
      { id: "ext-man-3", grupo: "Mangueira e difusor", titulo: "Difusor ou bico sem rachaduras", obrigatorio: true },
      { id: "ext-man-4", grupo: "Mangueira e difusor", titulo: "Difusor ou bico desobstruído", obrigatorio: true },
      { id: "ext-cil-1", grupo: "Cilindro e identificação", titulo: "Cilindro sem corrosão ou ferrugem", obrigatorio: true },
      { id: "ext-cil-2", grupo: "Cilindro e identificação", titulo: "Cilindro sem amassados ou danos mecânicos", obrigatorio: true },
      { id: "ext-cil-3", grupo: "Cilindro e identificação", titulo: "Cilindro sem sinais de vazamento", obrigatorio: true },
      { id: "ext-cil-4", grupo: "Cilindro e identificação", titulo: "Alça de transporte e gatilho sem deformação", obrigatorio: true },
      { id: "ext-id-1", grupo: "Etiquetas e selos", titulo: "Quadro de instruções legível", obrigatorio: true },
      { id: "ext-id-2", grupo: "Etiquetas e selos", titulo: "Anel de identificação de manutenção presente e legível", obrigatorio: true },
      { id: "ext-id-3", grupo: "Etiquetas e selos", titulo: "Selo do INMETRO íntegro e legível", obrigatorio: true },
      { id: "ext-id-4", grupo: "Etiquetas e selos", titulo: "Etiqueta de validade da recarga dentro do prazo", obrigatorio: true },
      { id: "ext-id-5", grupo: "Etiquetas e selos", titulo: "Teste hidrostático dentro da validade (5 anos)", obrigatorio: true },
    ],
  },
  {
    tipo: "mangueira",
    nome: "Mangueira de Incêndio",
    norma_abnt: "ABNT NBR 12779",
    inspecao_meses: 6,
    recarga_meses: 12,
    teste_hidrostatico_meses: 12,
    antecedencia_dias: 30,
    checklist_template: [
      { id: "mng-abr-1", grupo: "Abrigo e acondicionamento", titulo: "Abrigo limpo e seco", obrigatorio: true },
      { id: "mng-abr-2", grupo: "Abrigo e acondicionamento", titulo: "Porta do abrigo abrindo livremente", obrigatorio: true },
      { id: "mng-abr-3", grupo: "Abrigo e acondicionamento", titulo: "Mangueira aduchada corretamente (sem dobras acentuadas)", obrigatorio: true },
      { id: "mng-tec-1", grupo: "Tecido e corpo da mangueira", titulo: "Ausência de cortes ou perfurações", obrigatorio: true },
      { id: "mng-tec-2", grupo: "Tecido e corpo da mangueira", titulo: "Ausência de desgaste por abrasão", obrigatorio: true },
      { id: "mng-tec-3", grupo: "Tecido e corpo da mangueira", titulo: "Ausência de manchas de mofo ou umidade", obrigatorio: true },
      { id: "mng-tec-4", grupo: "Tecido e corpo da mangueira", titulo: "Ausência de ressecamento ou queimaduras", obrigatorio: true },
      { id: "mng-eng-1", grupo: "Uniões e engates (Storz)", titulo: "Uniões Storz sem deformação ou trincas", obrigatorio: true },
      { id: "mng-eng-2", grupo: "Uniões e engates (Storz)", titulo: "Anéis de vedação de borracha íntegros", obrigatorio: true },
      { id: "mng-eng-3", grupo: "Uniões e engates (Storz)", titulo: "Chave Storz presente no abrigo", obrigatorio: false },
      { id: "mng-eng-4", grupo: "Uniões e engates (Storz)", titulo: "Esguicho presente e com movimento livre", obrigatorio: false },
      { id: "mng-ens-1", grupo: "Identificação e ensaio", titulo: "Identificação do comprimento e tipo legível", obrigatorio: true },
      { id: "mng-ens-2", grupo: "Identificação e ensaio", titulo: "Ensaio hidrostático anual dentro da validade", obrigatorio: true },
    ],
  },
  {
    tipo: "hidrante",
    nome: "Sistema de Hidrantes e Bombas",
    norma_abnt: "ABNT NBR 13714",
    inspecao_meses: 1,
    recarga_meses: 12,
    teste_hidrostatico_meses: null,
    antecedencia_dias: 30,
    checklist_template: [
      { id: "hid-val-1", grupo: "Hidrante e registro", titulo: "Acesso ao hidrante desobstruído", obrigatorio: true },
      { id: "hid-val-2", grupo: "Hidrante e registro", titulo: "Registro de globo sem vazamentos", obrigatorio: true },
      { id: "hid-val-3", grupo: "Hidrante e registro", titulo: "Volante do registro íntegro e operante", obrigatorio: true },
      { id: "hid-val-4", grupo: "Hidrante e registro", titulo: "Tampão com corrente presente", obrigatorio: false },
      { id: "hid-bom-1", grupo: "Casa de bombas", titulo: "Painel elétrico energizado sem alarmes de falha", obrigatorio: true },
      { id: "hid-bom-2", grupo: "Casa de bombas", titulo: "Chave seletora em modo Automático", obrigatorio: true },
      { id: "hid-bom-3", grupo: "Casa de bombas", titulo: "Teste de partida da bomba principal realizado com sucesso", obrigatorio: true },
      { id: "hid-bom-4", grupo: "Casa de bombas", titulo: "Bomba jockey mantendo pressão da linha", obrigatorio: false },
      { id: "hid-bom-5", grupo: "Casa de bombas", titulo: "Manômetro da tubulação operante", obrigatorio: true },
      { id: "hid-bom-6", grupo: "Casa de bombas", titulo: "Ausência de vazamentos em selos e conexões", obrigatorio: true },
    ],
  },
  {
    tipo: "alarme",
    nome: "Alarme e Detecção de Incêndio",
    norma_abnt: "ABNT NBR 17240",
    inspecao_meses: 3,
    recarga_meses: 12,
    teste_hidrostatico_meses: null,
    antecedencia_dias: 30,
    checklist_template: [
      { id: "alm-cen-1", grupo: "Central de alarme", titulo: "Central energizada pela rede elétrica", obrigatorio: true },
      { id: "alm-cen-2", grupo: "Central de alarme", titulo: "Baterias auxiliares carregadas e sem oxidação", obrigatorio: true },
      { id: "alm-cen-3", grupo: "Central de alarme", titulo: "Painel sem indicação de falha ou zona desabilitada", obrigatorio: true },
      { id: "alm-dis-1", grupo: "Acionadores e detectores", titulo: "Acionadores manuais desobstruídos e sinalizados", obrigatorio: true },
      { id: "alm-dis-2", grupo: "Acionadores e detectores", titulo: "Vidros/elementos de acionamento íntegros", obrigatorio: true },
      { id: "alm-dis-3", grupo: "Acionadores e detectores", titulo: "Detectores de fumaça/temperatura limpos e sem obstrução", obrigatorio: false },
      { id: "alm-sir-1", grupo: "Sinalização sonora e visual", titulo: "Sirenes audíveis em toda a área protegida", obrigatorio: true },
      { id: "alm-sir-2", grupo: "Sinalização sonora e visual", titulo: "Sinalizadores visuais (strobo) operantes", obrigatorio: false },
    ],
  },
  {
    tipo: "iluminacao",
    nome: "Iluminação de Emergência",
    norma_abnt: "ABNT NBR 10898",
    inspecao_meses: 6,
    recarga_meses: 12,
    teste_hidrostatico_meses: null,
    antecedencia_dias: 30,
    checklist_template: [
      { id: "ilu-fis-1", grupo: "Fixação e estado físico", titulo: "Luminária firmemente fixada", obrigatorio: true },
      { id: "ilu-fis-2", grupo: "Fixação e estado físico", titulo: "Difusor limpo e sem trincas", obrigatorio: true },
      { id: "ilu-fis-3", grupo: "Fixação e estado físico", titulo: "LED indicador de carga aceso na tomada", obrigatorio: true },
      { id: "ilu-aut-1", grupo: "Teste de autonomia", titulo: "Acendimento automático ao desligar energia", obrigatorio: true },
      { id: "ilu-aut-2", grupo: "Teste de autonomia", titulo: "Autonomia mínima de 1 hora comprovada", obrigatorio: true },
      { id: "ilu-aut-3", grupo: "Teste de autonomia", titulo: "Sinalização de rota de fuga (SAÍDA) legível", obrigatorio: false },
    ],
  },
  {
    tipo: "sprinkler",
    nome: "Sistema de Sprinklers",
    norma_abnt: "ABNT NBR 10897",
    inspecao_meses: 3,
    recarga_meses: 12,
    teste_hidrostatico_meses: null,
    antecedencia_dias: 30,
    checklist_template: [
      { id: "spk-bic-1", grupo: "Bicos e tubulação", titulo: "Bicos livres de pintura ou recobrimento", obrigatorio: true },
      { id: "spk-bic-2", grupo: "Bicos e tubulação", titulo: "Bicos sem corrosão ou incrustações", obrigatorio: true },
      { id: "spk-bic-3", grupo: "Bicos e tubulação", titulo: "Distância mínima livre abaixo dos defletores respeitada", obrigatorio: true },
      { id: "spk-vga-1", grupo: "Válvula de Governo e Alarme (VGA)", titulo: "Válvula principal travada na posição aberta", obrigatorio: true },
      { id: "spk-vga-2", grupo: "Válvula de Governo e Alarme (VGA)", titulo: "Manômetros da VGA com leitura normal", obrigatorio: true },
      { id: "spk-vga-3", grupo: "Válvula de Governo e Alarme (VGA)", titulo: "Gongo hidráulico/alarme de fluxo desobstruído", obrigatorio: false },
    ],
  },
  {
    tipo: "outro",
    nome: "Outro Equipamento de Incêndio",
    norma_abnt: "ABNT / Instrução Técnica CBM",
    inspecao_meses: 6,
    recarga_meses: 12,
    teste_hidrostatico_meses: null,
    antecedencia_dias: 30,
    checklist_template: [
      { id: "out-1", grupo: "Condições gerais", titulo: "Equipamento instalado e acessível", obrigatorio: true },
      { id: "out-2", grupo: "Condições gerais", titulo: "Integridade física sem danos aparentes", obrigatorio: true },
      { id: "out-3", grupo: "Condições gerais", titulo: "Sinalização visível", obrigatorio: false },
      { id: "out-4", grupo: "Condições gerais", titulo: "Teste funcional aprovado", obrigatorio: false },
    ],
  },
];

export function regraPadraoParaTipo(tipo: string): RegraAbntDefault {
  return (
    REGRAS_ABNT_PADRAO.find((r) => r.tipo === tipo) ??
    REGRAS_ABNT_PADRAO[REGRAS_ABNT_PADRAO.length - 1]!
  );
}

export function adicionarMeses(dataIso: string, meses: number | null | undefined): string | null {
  if (!dataIso || !meses || meses <= 0) return null;
  const parts = dataIso.split("-").map(Number);
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return null;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1 + meses, parts[2]));
  return dt.toISOString().slice(0, 10);
}

export type StatusVencimento = "vencido" | "a_vencer" | "em_dia" | "sem_data";

export function calcularStatusEquipamento(eq: {
  proxima_inspecao_em?: string | null;
  proxima_recarga_em?: string | null;
  proximo_teste_hidrostatico_em?: string | null;
  antecedencia_dias?: number | null;
}): {
  status_vencimento: StatusVencimento;
  proximo_vencimento: string | null;
  servicos_pendentes: string[];
} {
  const hoje = new Date();
  hoje.setUTCHours(0, 0, 0, 0);
  const antDias = eq.antecedencia_dias ?? 30;
  const limite = new Date(hoje.getTime() + antDias * 86_400_000);

  const marcos: Array<{ nome: string; data: string | null | undefined }> = [
    { nome: "Inspeção", data: eq.proxima_inspecao_em },
    { nome: "Recarga / Manutenção", data: eq.proxima_recarga_em },
    { nome: "Teste hidrostático", data: eq.proximo_teste_hidrostatico_em },
  ];

  let menorData: string | null = null;
  let temVencido = false;
  let temAVencer = false;
  const servicosPendentes: string[] = [];

  for (const m of marcos) {
    if (!m.data) continue;
    if (!menorData || m.data < menorData) menorData = m.data;
    const dt = new Date(`${m.data}T00:00:00Z`);
    if (dt < hoje) {
      temVencido = true;
      servicosPendentes.push(`${m.nome} (vencida em ${m.data})`);
    } else if (dt <= limite) {
      temAVencer = true;
      servicosPendentes.push(`${m.nome} (vence em ${m.data})`);
    }
  }

  if (!menorData) {
    return { status_vencimento: "sem_data", proximo_vencimento: null, servicos_pendentes: [] };
  }
  if (temVencido) {
    return { status_vencimento: "vencido", proximo_vencimento: menorData, servicos_pendentes: servicosPendentes };
  }
  if (temAVencer) {
    return { status_vencimento: "a_vencer", proximo_vencimento: menorData, servicos_pendentes: servicosPendentes };
  }
  return { status_vencimento: "em_dia", proximo_vencimento: menorData, servicos_pendentes: [] };
}

export interface OpcoesTipoEquipamento {
  subtipos: string[];
  usaCapacidade: boolean;
  labelCapacidade: string;
  capacidades: string[];
  datas: {
    inspecao: string | null;
    recarga: string | null;
    teste: string | null;
  };
}

export const OPCOES_POR_TIPO: Record<string, OpcoesTipoEquipamento> = {
  extintor: {
    subtipos: [
      "PQS ABC",
      "PQS BC",
      "Água Pressurizada (AP)",
      "CO2 (Gás Carbônico)",
      "Espuma Mecânica",
      "Classe K",
    ],
    usaCapacidade: true,
    labelCapacidade: "Capacidade",
    capacidades: ["2kg", "4kg", "6kg", "8kg", "12kg", "10L", "20kg", "50kg"],
    datas: {
      inspecao: "Inspeção",
      recarga: "Recarga (Nível 2)",
      teste: "Teste Hidrostático (Nível 3)",
    },
  },
  mangueira: {
    subtipos: [
      "Tipo 1 (Residencial)",
      "Tipo 2 (Comercial/Industrial)",
      "Tipo 3 (Naval/Industrial)",
      "Tipo 4 (Abrasão elevada)",
      "Tipo 5 (Química/Refinaria)",
    ],
    usaCapacidade: true,
    labelCapacidade: "Comprimento / Bitola",
    capacidades: [
      '15m (1.1/2")',
      '20m (1.1/2")',
      '30m (1.1/2")',
      '15m (2.1/2")',
      '20m (2.1/2")',
      '30m (2.1/2")',
    ],
    datas: {
      inspecao: "Inspeção (6 meses)",
      recarga: null,
      teste: "Ensaio Hidrostático (12 meses)",
    },
  },
  hidrante: {
    subtipos: [
      "Hidrante de parede",
      "Hidrante de coluna",
      "Hidrante de recalque",
      "Bomba principal",
      "Bomba jockey",
    ],
    usaCapacidade: true,
    labelCapacidade: "Bitola / Potência",
    capacidades: ['1.1/2"', '2.1/2"', "5 CV", "7.5 CV", "10 CV", "15 CV"],
    datas: {
      inspecao: "Inspeção",
      recarga: "Manutenção Preventiva",
      teste: null,
    },
  },
  alarme: {
    subtipos: [
      "Central de alarme",
      "Acionador manual",
      "Detector de fumaça",
      "Detector de temperatura",
      "Sirene / Sinalizador",
    ],
    usaCapacidade: false,
    labelCapacidade: "Capacidade",
    capacidades: [],
    datas: {
      inspecao: "Inspeção",
      recarga: "Manutenção Preventiva",
      teste: null,
    },
  },
  iluminacao: {
    subtipos: [
      "Bloco autônomo LED",
      "Luminária de balizamento (SAÍDA)",
      "Central de iluminação",
    ],
    usaCapacidade: false,
    labelCapacidade: "Capacidade",
    capacidades: [],
    datas: {
      inspecao: "Inspeção / Autonomia",
      recarga: "Manutenção Preventiva",
      teste: null,
    },
  },
  sprinkler: {
    subtipos: [
      "Bico pendente",
      "Bico upright (em pé)",
      "Bico lateral (sidewall)",
      "Válvula de Governo e Alarme (VGA)",
    ],
    usaCapacidade: false,
    labelCapacidade: "Capacidade",
    capacidades: [],
    datas: {
      inspecao: "Inspeção",
      recarga: "Manutenção Preventiva",
      teste: null,
    },
  },
  outro: {
    subtipos: [],
    usaCapacidade: false,
    labelCapacidade: "Capacidade",
    capacidades: [],
    datas: {
      inspecao: "Inspeção",
      recarga: "Manutenção",
      teste: null,
    },
  },
};

export function opcoesParaTipo(tipo: string): OpcoesTipoEquipamento {
  return OPCOES_POR_TIPO[tipo] ?? OPCOES_POR_TIPO.outro!;
}
