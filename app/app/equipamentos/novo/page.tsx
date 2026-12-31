import { EquipamentoEditorPage } from "@/components/fire-equipments/EquipamentoEditorPage";

export const dynamic = "force-dynamic";

export default async function NovoEquipamentoPage({
  searchParams,
}: {
  searchParams: Promise<{ company_id?: string; contact_id?: string }>;
}) {
  const sp = await searchParams;
  return (
    <EquipamentoEditorPage
      mode="create"
      initialCompanyId={sp.company_id}
      initialContactId={sp.contact_id}
    />
  );
}
