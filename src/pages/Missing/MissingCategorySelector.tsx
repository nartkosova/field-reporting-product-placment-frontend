import CategorySelector from "../../components/CategorySelector/CategorySelector";

const MissingCategorySelector = () => (
  <div className="w-full flex flex-col items-center justify-center bg-black">
    <div className="w-full max-w-4xl flex flex-col items-center justify-center flex-1 py-8">
      <CategorySelector
        routeBase="/mungesat"
        buttonLinks={[{ label: "Raporto Mungesat", path: "/raporto" }]}
        categoryRequired={true}
      />
    </div>
  </div>
);

export default MissingCategorySelector;
