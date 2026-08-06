import { ShieldAlert } from "lucide-react";

const SalesOnlyView = () => {
  return (
    <div className="flex h-full min-h-[320px] items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-10 text-center dark:border-neutral-700 dark:bg-neutral-900">
      <div className="max-w-md">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
          Sales access required
        </h2>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          This area is available to users in the sales department.
        </p>
      </div>
    </div>
  );
};

export default SalesOnlyView;
