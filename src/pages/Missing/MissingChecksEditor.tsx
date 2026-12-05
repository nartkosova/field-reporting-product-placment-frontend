import { EntityList } from "../../components/EntityList/EntityList";
import missingService from "../../services/missingService";

const MissingChecksEditor = () => (
  <div className="w-full flex flex-col items-center justify-center bg-black">
    <div className="w-full max-w-4xl flex flex-col items-center justify-center flex-1 py-8">
      <EntityList
        title="Raportet e Mungesave"
        fetchAll={async (offset = 0, limit = 20) => {
          const checks = await missingService.listChecks(offset, limit);
          return checks.map((check) => ({
            id: check.check_id,
            name: check.store_name,
            created_at: check.checked_at,
            category: check.category,
            low_count: check.low_count,
            item_count: check.item_count,
          }));
        }}
        onDelete={(checkId) => missingService.deleteCheck(checkId)}
        editPath="/mungesat/edit"
        itemLabel="raport mungesash"
        renderDetails={(item) => (
          <div className="text-sm text-gray-600">
            Me sasi të ulët: {item.low_count} / {item.item_count}
          </div>
        )}
      />
    </div>
  </div>
);

export default MissingChecksEditor;
