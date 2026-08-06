import { useState, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Phone,
  Plus,
  Layers,
  CheckSquare,
  Square,
  ShoppingCart,
  ClipboardList,
  FolderKanban,
  FilePlusCorner,
  FileTerminal,
} from "lucide-react";
import CommonToolbar from "@/components/core/table/CommonToolbar";
import Button from "@/components/common/Button";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import StageForm, { type StageFormValues } from "@/components/form/stage/StageForm";
import Modal from "@/components/common/Modal";
import Input from "@/components/common/Input";
import TextArea from "@/components/common/TextArea";
import { useAppSelector } from "@/store/hooks";
import {
  useGetProjectBoardQuery,
  useGetStagesQuery,
  useCreateStageMutation,
  useUpdateStageMutation,
  useReorderStagesMutation,
  useDeleteStageMutation,
  useCreateStageDefaultActivityMutation,
  useUpdateStageDefaultActivityMutation,
  useDeleteStageDefaultActivityMutation,
  type StageWithProjects,
  type CreateStageDefaultActivityPayload,
  type StageDefaultActivityTemplate,
} from "@/services/operations/stageAPI";
import StageColumn from "./StageColumn";
import StagesSkeleton from "../../components/core/Skeleton/StagesSkeleton";

const filterTabs = [
  { key: "all", label: "All", icon: <Layers size={14} /> },
  { key: "active", label: "Active", icon: <CheckSquare size={14} /> },
  { key: "empty", label: "Empty", icon: <Square size={14} /> },
];

const getStageIcon = (stage: StageWithProjects) => {
  const normalizedType = String((stage as StageWithProjects & { type?: string }).type ?? "").trim().toLowerCase();
  const normalizedName = String(stage.name ?? "").trim().toLowerCase();

  if (normalizedType === "order" || normalizedName.includes("order")) {
    return <ShoppingCart size={16} className="text-amber-600" />;
  }
  if (normalizedName.includes("task")) {
    return <ClipboardList size={16} className="text-emerald-600" />;
  }
  if (normalizedName.includes("project") || normalizedName.includes("pipeline")) {
    return <FolderKanban size={16} className="text-blue-600" />;
  }
  if (normalizedType === "all") {
    return <Layers size={16} className="text-violet-600" />;
  }
  return <Phone size={16} className="text-gray-500" />;
};

interface SortableStageProps {
  stage: StageWithProjects;
  onEdit: (stage: StageWithProjects) => void;
  onDelete: (id: string) => void;
  onManageTemplates: (stage: StageWithProjects) => void;
  canUpdate: boolean;
  canDelete: boolean;
  canManageTemplates: boolean;
  canReorder: boolean;
  showProjectCount: boolean;
}

const SortableStage = ({
  stage,
  onEdit,
  onDelete,
  onManageTemplates,
  canUpdate,
  canDelete,
  canManageTemplates,
  canReorder,
  showProjectCount,
}: SortableStageProps) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: stage.id,
    disabled: !canReorder,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    width: "100%",
  };

  return (
    <div ref={setNodeRef} style={style} className="w-full">
      <StageColumn
        stage={stage}
        icon={getStageIcon(stage)}
        dragHandleProps={canReorder ? { ...attributes, ...listeners } : {}}
        onEdit={() => onEdit(stage)}
        onDelete={() => onDelete(stage.id)}
        onManageTemplates={() => onManageTemplates(stage)}
        canUpdate={canUpdate}
        canDelete={canDelete}
        canManageTemplates={canManageTemplates}
        canReorder={canReorder}
        showProjectCount={showProjectCount}
      />
    </div>
  );
};

const StagesBoard = () => {
  const queryClient = useQueryClient();
  const authUser = useAppSelector((state) => state.auth.user);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const authRole = authUser?.role ?? "";

  const canReadProjects =
    authRole === "super_admin" ||
    permissions?.includes("*") ||
    Boolean(
      permissions?.includes("project:read:all") ||
        permissions?.includes("project:read:assigned") ||
        permissions?.includes("project:read:own"),
    );

  const { data: projectBoardStages = [], isLoading: isProjectBoardLoading } =
    useGetProjectBoardQuery({ enabled: canReadProjects });
  const { data: stageList = [], isLoading: isStageListLoading } = useGetStagesQuery({
    enabled: !canReadProjects,
  });

  const stages: StageWithProjects[] = canReadProjects
    ? projectBoardStages
    : stageList.map((stage) => ({ ...stage, projects: [] }));
  const isLoading = canReadProjects ? isProjectBoardLoading : isStageListLoading;

  const hasPermission = (
    permission: "stage:create" | "stage:update" | "stage:delete" | "stage:reorder",
  ) =>
    Boolean(
      authRole === "super_admin" ||
      permissions?.includes("*") ||
      permissions?.includes(permission),
    );

  const canCreate  = hasPermission("stage:create");
  const canUpdate  = hasPermission("stage:update");
  const canDelete  = hasPermission("stage:delete");
  const canReorder = hasPermission("stage:reorder");
  const canManageTemplates = canUpdate;
  const createMutation = useCreateStageMutation();
  const updateMutation = useUpdateStageMutation();
  const reorderMutation = useReorderStagesMutation();
  const deleteMutation = useDeleteStageMutation();
  const createStageDefaultActivityMutation = useCreateStageDefaultActivityMutation();
  const updateStageDefaultActivityMutation = useUpdateStageDefaultActivityMutation();
  const deleteStageDefaultActivityMutation = useDeleteStageDefaultActivityMutation();

  const [localStages, setLocalStages] = useState<StageWithProjects[]>([]);
  // Ref keeps a synchronous snapshot so handleDragEnd always reads the latest list
  const stagesRef = useRef<StageWithProjects[]>([]);
  const [filterTab, setFilterTab] = useState("all");
  const stageTabs = canReadProjects ? filterTabs : [];
  const activeFilterTab = canReadProjects ? filterTab : "all";

  const activeStages = localStages.length > 0 ? localStages : stages;

  const filteredStages = canReadProjects
    ? activeStages.filter(
        (s) =>
          activeFilterTab === "all" ||
          (activeFilterTab === "active" && s.projects.length > 0) ||
          (activeFilterTab === "empty" && s.projects.length === 0)
      )
    : activeStages;
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingStage, setEditingStage] = useState<StageWithProjects | null>(null);
  const [templateStage, setTemplateStage] = useState<StageWithProjects | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<StageDefaultActivityTemplate | null>(null);
  const [stageDeleteConfirm, setStageDeleteConfirm] = useState<{ open: boolean; id: string; name: string }>({
    open: false,
    id: "",
    name: "",
  });
  const [templateDeleteConfirm, setTemplateDeleteConfirm] = useState<{ open: boolean; id: string }>({
    open: false,
    id: "",
  });
  const [stageForm, setStageForm] = useState<StageFormValues>({
    name: "",
    order_number: 1,
  });
  const [templateForm, setTemplateForm] = useState<CreateStageDefaultActivityPayload>({
    name: "",
    description: "",
    priority: "medium",
    expected_time: null,
  });

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = () => {
    if (!canReorder) return;

    const current = localStages.length > 0 ? localStages : stages;
    stagesRef.current = current;
    setLocalStages(current);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    // Read from ref — always in sync, never stale
    const current = stagesRef.current.length > 0 ? stagesRef.current : stages;
    const oldIndex = current.findIndex((item) => item.id === active.id);
    const newIndex = current.findIndex((item) => item.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(current, oldIndex, newIndex);
    stagesRef.current = reordered;

    setLocalStages(reordered);
    if (canReadProjects) {
      queryClient.setQueryData(["project-board"], reordered);
    } else {
      const normalizedStages = reordered.map((stage) => {
        const { projects, ...rest } = stage;
        void projects;
        return rest;
      });
      queryClient.setQueryData(["stages"], normalizedStages);
    }

    reorderMutation.mutate(
      { stage_ids: reordered.map((s) => s.id) },
      { onSuccess: () => toast.success("Stages reordered successfully") }
    );
  };

  const handleCreateStage = () => {
    if (!stageForm.name.trim()) return;

    createMutation.mutate(
      {
        name: stageForm.name.trim(),
        order_number: stageForm.order_number,
      },
      {
        onSuccess: () => {
          setStageForm({ name: "", order_number: activeStages.length + 1 });
          setShowCreateModal(false);
        },
      }
    );
  };

  const handleUpdateStage = () => {
    if (!editingStage || !stageForm.name.trim()) return;

    updateMutation.mutate(
      {
        id: editingStage.id,
        payload: {
          name: stageForm.name.trim(),
          order_number: stageForm.order_number,
        },
      },
      {
        onSuccess: () => {
          setStageForm({ name: "", order_number: 1 });
          setEditingStage(null);
          setShowEditModal(false);
        },
      }
    );
  };

  const handleEditClick = (stage: StageWithProjects) => {
    setEditingStage(stage);
    setStageForm({
      name: stage.name,
      order_number: stage.order_number ?? 1,
    });
    setShowEditModal(true);
  };

  const handleOpenCreateModal = () => {
    setStageForm({
      name: "",
      order_number: activeStages.length + 1,
    });
    setShowCreateModal(true);
  };

  const handleDeleteClick = (id: string, stageName: string, projectCount?: number) => {
    if (projectCount != null && projectCount > 0) {
      toast.error(
        `Cannot delete "${stageName}" stage. It has ${projectCount} active project(s). Please move or delete the projects first.`,
      );
      return;
    }

    setStageDeleteConfirm({ open: true, id, name: stageName });
  };

  const templateStageData = templateStage
    ? activeStages.find((stage) => stage.id === templateStage.id) ?? templateStage
    : null;

  const openTemplateModal = (stage: StageWithProjects) => {
    setTemplateStage(stage);
    setEditingTemplate(null);
    setTemplateForm({
      name: "",
      description: "",
      priority: "medium",
      expected_time: null,
    });
    setShowTemplateModal(true);
  };

  const closeTemplateModal = () => {
    setShowTemplateModal(false);
    setTemplateStage(null);
    setEditingTemplate(null);
    setTemplateForm({
      name: "",
      description: "",
      priority: "medium",
      expected_time: null,
    });
  };

  const handleEditTemplate = (template: StageDefaultActivityTemplate) => {
    setEditingTemplate(template);
    setTemplateForm({
      name: template.name,
      description: template.description ?? "",
      priority: template.priority,
      expected_time: template.expected_time ?? null,
    });
  };

  const handleSaveTemplate = async () => {
    if (!templateStageData || !templateForm.name?.trim()) return;

    const payload: CreateStageDefaultActivityPayload = {
      name: templateForm.name.trim(),
      description: templateForm.description?.trim() ?? "",
      priority: templateForm.priority ?? "medium",
      expected_time: templateForm.expected_time ?? null,
    };

    if (editingTemplate) {
      await updateStageDefaultActivityMutation.mutateAsync({
        stageId: templateStageData.id,
        templateId: editingTemplate.id,
        payload,
      });
    } else {
      await createStageDefaultActivityMutation.mutateAsync({
        stageId: templateStageData.id,
        payload,
      });
    }

    setEditingTemplate(null);
    setTemplateForm({
      name: "",
      description: "",
      priority: "medium",
      expected_time: null,
    });
  };

  const handleDeleteTemplate = async (templateId: string) => {
    if (!templateStageData) return;
    setTemplateDeleteConfirm({ open: true, id: templateId });
  };

  const confirmDeleteTemplate = async () => {
    if (!templateStageData || !templateDeleteConfirm.id) return;

    await deleteStageDefaultActivityMutation.mutateAsync({
      stageId: templateStageData.id,
      templateId: templateDeleteConfirm.id,
    });

    if (editingTemplate?.id === templateDeleteConfirm.id) {
      setEditingTemplate(null);
      setTemplateForm({
        name: "",
        description: "",
        priority: "medium",
        expected_time: null,
      });
    }
    setTemplateDeleteConfirm({ open: false, id: "" });
  };

  if (isLoading) return <StagesSkeleton />;

  return (
    <>
      <div className="min-h-full p-3 pb-6 lg:pb-8 bg-neutral-50 dark:bg-neutral-950 flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-brand-600 dark:text-brand-400">Pipeline Overview</p>
            <h1 className="text-2xl font-semibold text-neutral-900 dark:text-white">Project Stages</h1>
            <p>Drag the handle to reorder the stages while keeping assignments untouched.</p>
          </div>
          <div className="flex items-center gap-4">
            {stageTabs.length > 0 && (
              <CommonToolbar
                actions={[]}
                tabs={stageTabs}
                selectedTab={activeFilterTab}
                onTabChange={setFilterTab}
              />
            )}
            {canCreate && (
              <Button onClick={handleOpenCreateModal} size="md" className="whitespace-nowrap flex items-center gap-2">
                <Plus size={16} />
                New Stage
              </Button>
            )}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
            <SortableContext items={activeStages.map((s) => s.id)} strategy={rectSortingStrategy}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredStages.map((stage) => (
                  <SortableStage
                    key={stage.id}
                    stage={stage}
                    onEdit={handleEditClick}
                    onDelete={(id) =>
                      handleDeleteClick(
                        id,
                        stage.name,
                        canReadProjects ? stage.projects.length : undefined,
                      )
                    }
                    onManageTemplates={openTemplateModal}
                    canUpdate={canUpdate}
                    canDelete={canDelete}
                    canManageTemplates={canManageTemplates}
                    canReorder={canReorder}
                    showProjectCount={canReadProjects}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      </div>

      {/* Create Stage Modal */}
      {canCreate && showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <StageForm
              title="Create New Stage"
              values={stageForm}
              submitLabel="Create"
              isSubmitting={createMutation.isPending}
              onChange={setStageForm}
              onSubmit={handleCreateStage}
              onCancel={() => setShowCreateModal(false)}
            />
          </div>
        </div>
      )}

      {canManageTemplates && templateStageData && (
        <Modal
          isOpen={showTemplateModal}
          onClose={closeTemplateModal}
          className="w-[calc(100vw-2rem)] max-w-5xl"
        >
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-neutral-800 dark:bg-neutral-950">
            <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-brand-600 dark:text-brand-400">Default Activity Templates</p>
                <h3 className="text-xl font-semibold text-neutral-900 dark:text-white">{templateStageData.name}</h3>
              </div>
              <Button type="button" variant="outline" onClick={() => {
                setEditingTemplate(null);
                setTemplateForm({
                  name: "",
                  description: "",
                  priority: "medium",
                  expected_time: null,
                });
              }}>
                <FilePlusCorner size={16} />
                New Template
              </Button>
            </div>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.9fr)]">
              <div className="space-y-3">
                {(templateStageData.default_activities ?? []).length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-neutral-300 px-4 py-10 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
                    No default templates added for this stage yet.
                  </div>
                ) : (
                  (templateStageData.default_activities ?? []).map((template) => (
                    <div
                      key={template.id}
                      className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-900/60"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <FileTerminal size={15} className="text-brand-600 dark:text-brand-400" />
                            <h4 className="truncate font-medium text-neutral-900 dark:text-white">
                              {template.name}
                            </h4>
                          </div>
                          {template.description ? (
                            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
                              {template.description}
                            </p>
                          ) : null}
                          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                            <span className="rounded-full bg-neutral-100 px-2.5 py-1 capitalize text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                              {template.priority}
                            </span>
                            {template.expected_time != null ? (
                              <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                                {template.expected_time} hrs
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button type="button" variant="outline" size="sm" onClick={() => handleEditTemplate(template)}>
                            Edit
                          </Button>
                          <Button type="button" variant="danger" size="sm" onClick={() => void handleDeleteTemplate(template.id)}>
                            Delete
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-5 dark:border-neutral-800 dark:bg-neutral-900/60">
                <h4 className="text-lg font-semibold text-neutral-900 dark:text-white">
                  {editingTemplate ? "Update Template" : "Create Template"}
                </h4>
                <div className="mt-4 space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                      Activity Name
                    </label>
                    <Input
                      value={templateForm.name}
                      onChange={(e) => setTemplateForm((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="Enter activity name"
                    />
                  </div>

                  <TextArea
                    label="Description"
                    value={templateForm.description ?? ""}
                    onChange={(e) => setTemplateForm((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Enter description"
                  />

                  <div>
                    <label className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                      Priority
                    </label>
                    <select
                      value={templateForm.priority ?? "medium"}
                      onChange={(e) =>
                        setTemplateForm((prev) => ({
                          ...prev,
                          priority: e.target.value as "low" | "medium" | "high",
                        }))
                      }
                      className="block w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                      Expected Time (hours)
                    </label>
                    <Input
                      type="number"
                      min="0"
                      value={templateForm.expected_time ?? ""}
                      onChange={(e) =>
                        setTemplateForm((prev) => ({
                          ...prev,
                          expected_time: e.target.value === "" ? null : Number(e.target.value),
                        }))
                      }
                      placeholder="e.g. 2"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <Button type="button" variant="outline" onClick={closeTemplateModal}>
                      Close
                    </Button>
                    <Button
                      type="button"
                      loading={
                        createStageDefaultActivityMutation.isPending ||
                        updateStageDefaultActivityMutation.isPending
                      }
                      onClick={() => void handleSaveTemplate()}
                    >
                      {editingTemplate ? "Update" : "Create"}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Stage Modal */}
      {canUpdate && showEditModal && editingStage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
          onClick={() => setShowEditModal(false)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <StageForm
              title="Edit Stage"
              values={stageForm}
              submitLabel="Update"
              isSubmitting={updateMutation.isPending}
              onChange={setStageForm}
              onSubmit={handleUpdateStage}
              onCancel={() => setShowEditModal(false)}
            />
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={stageDeleteConfirm.open}
        title="Delete Stage"
        message={`Are you sure you want to delete "${stageDeleteConfirm.name}" stage?`}
        confirmText="Delete"
        type="danger"
        isLoading={deleteMutation.isPending}
        onClose={() => setStageDeleteConfirm({ open: false, id: "", name: "" })}
        onConfirm={() => {
          if (deleteMutation.isPending || !stageDeleteConfirm.id) return;
          deleteMutation.mutate(stageDeleteConfirm.id);
          setStageDeleteConfirm({ open: false, id: "", name: "" });
        }}
      />

      <ConfirmationDialog
        open={templateDeleteConfirm.open}
        title="Delete Activity Template"
        message="Are you sure you want to delete this default activity template?"
        confirmText="Delete"
        type="danger"
        isLoading={deleteStageDefaultActivityMutation.isPending}
        onClose={() => setTemplateDeleteConfirm({ open: false, id: "" })}
        onConfirm={() => void confirmDeleteTemplate()}
      />
    </>
  );
};

export default StagesBoard;
