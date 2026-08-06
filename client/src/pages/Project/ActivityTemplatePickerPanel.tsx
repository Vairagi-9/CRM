import { useEffect, useMemo, useState } from "react";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import {
  useGetStagesQuery,
  type StageDefaultActivityTemplate,
} from "@/services/operations/stageAPI";
import { FileTerminal } from "lucide-react";

interface Props {
  onSelect: (payload: {
    stageId: string;
    stageName: string;
    template: StageDefaultActivityTemplate;
  }) => void;
}

const ActivityTemplatePickerPanel = ({ onSelect }: Props) => {
  const { data: stages = [], isLoading } = useGetStagesQuery();
  const stagesWithTemplates = useMemo(
    () =>
      stages.filter((stage) => (stage.default_activities ?? []).length > 0),
    [stages],
  );
  const [selectedStageId, setSelectedStageId] = useState<string>("");

  useEffect(() => {
    if (!selectedStageId && stagesWithTemplates[0]?.id) {
      setSelectedStageId(stagesWithTemplates[0].id);
      return;
    }

    if (
      selectedStageId &&
      !stagesWithTemplates.some((stage) => stage.id === selectedStageId)
    ) {
      setSelectedStageId(stagesWithTemplates[0]?.id ?? "");
    }
  }, [selectedStageId, stagesWithTemplates]);

  if (isLoading) {
    return <p className="text-sm text-neutral-500">Loading templates...</p>;
  }

  if (stagesWithTemplates.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
        No stage activity templates found.
      </div>
    );
  }

  const stageOptions: Option[] = stagesWithTemplates.map((stage) => ({
    value: stage.id,
    label: `${stage.name} (${(stage.default_activities ?? []).length})`,
  }));

  const selectedStage =
    stagesWithTemplates.find((stage) => stage.id === selectedStageId) ??
    stagesWithTemplates[0];

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
          Create From Template
        </h3>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          Select a stage, then choose one of its default activity templates.
        </p>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          <AsyncSelect
            label="Stage Template Group"
            placeholder="Select stage"
            loadOptions={async (inputValue) =>
              stageOptions.filter((option) =>
                option.label.toLowerCase().includes(inputValue.toLowerCase()),
              )
            }
            value={stageOptions.find((option) => option.value === selectedStage?.id) ?? null}
            onChange={(selected) => {
              if (!selected || Array.isArray(selected)) return;
              const stageOption = selected as Option;
              setSelectedStageId(stageOption.value);
            }}
          />
        </div>

        {selectedStage ? (
          <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <div className="mb-3">
              <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {selectedStage.name}
              </h4>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {(selectedStage.default_activities ?? []).length} template
                {(selectedStage.default_activities ?? []).length === 1 ? "" : "s"}
              </p>
            </div>

            <div className="space-y-3">
              {(selectedStage.default_activities ?? []).map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() =>
                    onSelect({
                      stageId: selectedStage.id,
                      stageName: selectedStage.name,
                      template,
                    })
                  }
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 text-left transition hover:border-brand-300 hover:bg-brand-50/40 dark:border-neutral-800 dark:bg-neutral-950 dark:hover:border-brand-500/40 dark:hover:bg-neutral-800"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 rounded-lg bg-brand-50 p-2 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                      <FileTerminal className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                          {template.name}
                        </span>
                      </div>
                      {template.description ? (
                        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                          {template.description}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ) : null}
      </div>
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        Manage template CRUD from the <span className="font-medium">Stages</span> page.
      </p>
    </div>
  );
};

export default ActivityTemplatePickerPanel;
