import { EquipamentoEditorPage } from "@/components/fire-equipments/EquipamentoEditorPage";

export const dynamic = "force-dynamic";

export default async function EditarEquipamentoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EquipamentoEditorPage mode="edit" equipmentId={id} />;
}
