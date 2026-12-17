"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Copy, FolderOpen, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { ApiError } from "@/src/lib/http/api-client";
import { AppSidebar, AppTopbar } from "@/src/components/layout/app-navigation";
import { ApiKeyPanel } from "@/src/features/api-keys/components/api-key-panel";
import { FileExplorer } from "@/src/features/files/components/file-explorer";
import { TrashPanel } from "@/src/features/files/components/trash-panel";
import { AuditPanel } from "@/src/features/audit/components/audit-panel";
import { WebhookPanel } from "@/src/features/webhooks/components/webhook-panel";
import { createProject } from "../api/projects.api";
import { projectKeys } from "../api/projects.keys";
import { useProjects } from "../hooks/use-projects";
import { ProjectUsagePanel } from "./project-usage-panel";
import { ProjectMetrics } from "./project-metrics";
import {
  createProjectSchema,
  type CreateProjectValues,
  type Project,
} from "../schemas/projects.schemas";

const projectTabs = [
  { id: "files", label: "Tệp" },
  { id: "usage", label: "Dung lượng" },
  { id: "trash", label: "Thùng rác" },
  { id: "keys", label: "API key" },
  { id: "audit", label: "Hoạt động" },
  { id: "webhooks", label: "Webhook" },
] as const;
type ProjectTab = (typeof projectTabs)[number]["id"];

export function ProjectWorkspace({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const projectsQuery = useProjects(userId);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [keyIssuing, setKeyIssuing] = useState(false);
  const [activeTab, setActiveTab] = useState<ProjectTab>("files");
  const [copiedId, setCopiedId] = useState(false);
  const reduceMotion = useReducedMotion();
  const createTrigger = useRef<HTMLButtonElement>(null);
  const tabRefs = useRef<Record<ProjectTab, HTMLButtonElement | null>>({
    files: null,
    usage: null,
    trash: null,
    keys: null,
    audit: null,
    webhooks: null,
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateProjectValues>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: { name: "" },
  });
  const createMutation = useMutation({
    mutationFn: (values: CreateProjectValues) => createProject(values),
    onSuccess: (project) => {
      queryClient.setQueryData<Project[]>(
        projectKeys.list(userId),
        (current = []) => [project, ...current],
      );
      setSelectedId(project.id);
      setActiveTab("files");
    },
  });

  const projects = projectsQuery.data ?? [];
  const selected =
    projects.find((project) => project.id === selectedId) ??
    projects[0] ??
    null;

  async function submit(values: CreateProjectValues) {
    if (keyIssuing) return;
    setFormError("");
    try {
      await createMutation.mutateAsync(values);
      reset();
      setCreating(false);
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : "Không thể tạo project. Vui lòng thử lại.",
      );
    }
  }

  function cancelCreate() {
    setCreating(false);
    setFormError("");
    reset();
    createTrigger.current?.focus();
  }

  function selectProject(projectId: string) {
    setSelectedId(projectId);
    setActiveTab("files");
    setCopiedId(false);
  }

  async function copyProjectId(projectId: string) {
    try {
      await navigator.clipboard.writeText(projectId);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      setCopiedId(false);
    }
  }

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    const nextIndex =
      event.key === "ArrowRight"
        ? (index + 1) % projectTabs.length
        : event.key === "ArrowLeft"
          ? (index - 1 + projectTabs.length) % projectTabs.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? projectTabs.length - 1
              : -1;
    if (nextIndex < 0 || keyIssuing) return;
    event.preventDefault();
    const next = projectTabs[nextIndex].id;
    setActiveTab(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <section
      id="projects"
      className="grid grid-cols-[240px_minmax(0,1fr)] items-stretch max-[850px]:grid-cols-1"
      aria-label="Projects"
    >
      <AppSidebar current="workspace">
        <div className="flex items-center justify-between gap-3 px-2 pt-2.5 pb-2">
          <h2 className="m-0 text-xs font-semibold tracking-[0.11em] text-slate-600 uppercase">
            Projects
          </h2>
          <span className="font-mono text-xs font-semibold text-slate-600">
            {projects.length}
          </span>
        </div>
        {projectsQuery.isPending ? (
          <p
            className="mx-2 mb-3 text-[13px] leading-[1.5] text-slate-600"
            role="status"
          >
            Đang tải project...
          </p>
        ) : null}
        {projectsQuery.isError && !projectsQuery.data ? (
          <div className="mx-2 mb-3 text-[13px] leading-[1.5] text-slate-600">
            <p className="mb-[7px]" role="alert">
              Không thể tải project.
            </p>
            <button
              type="button"
              className={uiStyles.textAction}
              onClick={() => void projectsQuery.refetch()}
            >
              Thử lại
            </button>
          </div>
        ) : null}
        {projectsQuery.isSuccess && projects.length === 0 ? (
          <p className="mx-2 mb-3 text-[13px] leading-[1.5] text-slate-600">
            Chưa có project nào
          </p>
        ) : null}
        {projects.length > 0 ? (
          <div className="px-2">
            <label
              htmlFor="project-switcher"
              className="my-[4px_8px] flex items-center gap-1.5 text-[11px] font-bold text-slate-600"
            >
              <FolderOpen size={16} strokeWidth={1.5} /> Project hiện tại
            </label>
            <select
              id="project-switcher"
              className="block min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[13px] font-bold text-slate-900"
              value={selected?.id ?? ""}
              disabled={keyIssuing}
              onChange={(event) => selectProject(event.target.value)}
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <button
          ref={createTrigger}
          type="button"
          className={`${uiStyles.buttonOutline} mx-2 mt-[9px] !min-h-[42px] !w-[calc(100%-16px)] !justify-start !gap-[7px] !px-2.5`}
          disabled={keyIssuing}
          onClick={() => {
            setFormError("");
            setCreating(true);
          }}
          aria-expanded={creating}
          aria-controls="create-project-form"
        >
          <Plus size={16} strokeWidth={1.5} aria-hidden="true" /> Tạo project
        </button>
        {creating ? (
          <form
            id="create-project-form"
            noValidate
            className="mx-1 mt-[14px] mb-0.5 grid gap-[9px]"
            onSubmit={handleSubmit(submit)}
          >
            <label htmlFor="project-name" className="text-xs font-bold">
              Tên project
            </label>
            <input
              id="project-name"
              className="h-[42px] w-full rounded-lg border border-slate-300 px-[11px] aria-invalid:border-red-600"
              autoFocus
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "project-name-error" : undefined}
              {...register("name")}
            />
            {errors.name && (
              <p
                id="project-name-error"
                className={uiStyles.fieldError}
                role="alert"
              >
                {errors.name.message}
              </p>
            )}
            {formError && (
              <p className={uiStyles.formError} role="alert">
                {formError}
              </p>
            )}
            <div className={uiStyles.formActions}>
              <button
                type="button"
                className={uiStyles.buttonOutline}
                onClick={cancelCreate}
              >
                Hủy
              </button>
              <button
                type="submit"
                className={uiStyles.buttonPrimary}
                disabled={createMutation.isPending || keyIssuing}
                aria-busy={createMutation.isPending}
              >
                {createMutation.isPending ? "Đang lưu..." : "Lưu project"}
              </button>
            </div>
          </form>
        ) : null}
      </AppSidebar>
      <div className="min-h-screen min-w-0 bg-slate-50 px-[clamp(20px,3.5vw,56px)] pb-20 max-[850px]:min-h-0">
        <AppTopbar section="Workspace" project={selected?.name} />
        <p className="sr-only" role="status">
          {selected
            ? `Project đang chọn: ${selected.name}`
            : "Chưa chọn project"}
        </p>
        {selected ? (
          <>
            <div className="flex items-center justify-between gap-5 max-[620px]:flex-col max-[620px]:items-start max-[620px]:gap-2.5">
              <div>
                <span className={uiStyles.eyebrow}>PROJECT ĐANG CHỌN</span>
                <h2 className="mt-2 text-[clamp(28px,3vw,38px)] tracking-[-0.045em] [overflow-wrap:anywhere]">
                  {selected.name}
                </h2>
              </div>
              <button
                type="button"
                className="inline-flex cursor-pointer items-center gap-[7px] rounded-[7px] border border-slate-200 bg-white px-2.5 py-2 font-mono text-[11px] text-slate-600 transition-colors hover:border-blue-600 hover:text-blue-600 [overflow-wrap:anywhere]"
                onClick={() => void copyProjectId(selected.id)}
                aria-label="Sao chép ID project"
                title="Sao chép ID project"
              >
                {copiedId ? <Check size={14} /> : <Copy size={14} />} ID{" "}
                {selected.id.slice(0, 8)}…
              </button>
            </div>
            <ProjectMetrics
              key={selected.id}
              userId={userId}
              projectId={selected.id}
            />
            <div
              className="mt-[25px] flex w-fit max-w-full gap-[5px] overflow-x-auto rounded-[10px] bg-[#eaf0f8] p-[5px] [scrollbar-width:thin]"
              role="tablist"
              aria-label={`Quản lý ${selected.name}`}
            >
              {projectTabs.map((tab, index) => (
                <button
                  key={tab.id}
                  ref={(node) => {
                    tabRefs.current[tab.id] = node;
                  }}
                  id={`project-tab-${tab.id}`}
                  type="button"
                  className="relative isolate min-h-[38px] shrink-0 rounded-[7px] px-[15px] text-[13px] font-bold whitespace-nowrap text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-700 aria-selected:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  aria-controls="project-tab-panel"
                  tabIndex={activeTab === tab.id ? 0 : -1}
                  disabled={keyIssuing && activeTab !== tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                >
                  {activeTab === tab.id && (
                    <motion.span
                      className="absolute inset-0 -z-10 rounded-[7px] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.1)]"
                      layoutId="active-project-tab"
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 360, damping: 32 }
                      }
                    />
                  )}
                  <span className="relative z-[1]">{tab.label}</span>
                </button>
              ))}
            </div>
            <div
              id="project-tab-panel"
              role="tabpanel"
              aria-labelledby={`project-tab-${activeTab}`}
              className="min-w-0 pt-5 [&>section]:mt-0 [&>section]:rounded-[10px] [&>section]:border [&>section]:border-slate-200 [&>section]:bg-white [&>section]:p-[clamp(18px,2.5vw,26px)] [&>section]:shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
              tabIndex={0}
            >
              {activeTab === "files" && (
                <FileExplorer
                  key={`files-${selected.id}`}
                  userId={userId}
                  projectId={selected.id}
                />
              )}
              {activeTab === "usage" && (
                <ProjectUsagePanel
                  key={`usage-${selected.id}`}
                  userId={userId}
                  projectId={selected.id}
                />
              )}
              {activeTab === "trash" && (
                <TrashPanel
                  key={`trash-${selected.id}`}
                  userId={userId}
                  projectId={selected.id}
                />
              )}
              {activeTab === "keys" && (
                <ApiKeyPanel
                  key={selected.id}
                  projectId={selected.id}
                  onIssuingChange={setKeyIssuing}
                />
              )}
              {activeTab === "audit" && (
                <AuditPanel
                  key={`audit-${selected.id}`}
                  userId={userId}
                  projectId={selected.id}
                />
              )}
              {activeTab === "webhooks" && (
                <WebhookPanel
                  key={selected.id}
                  userId={userId}
                  projectId={selected.id}
                />
              )}
            </div>
          </>
        ) : (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-2.5 text-center [&_h2]:mt-[9px] [&_h2]:text-[23px] [&_h2]:tracking-[-0.035em] [&_p]:m-0 [&_p]:max-w-[340px] [&_p]:text-sm [&_p]:leading-[1.6] [&_p]:text-slate-600">
            <FolderOpen
              className="grid size-[54px] place-items-center rounded-xl bg-[#e9efff] text-[27px] text-blue-600"
              size={38}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <h2>Không gian lưu trữ bắt đầu ở đây</h2>
            <p>Tạo project đầu tiên để quản lý API key và tệp của bạn.</p>
          </div>
        )}
      </div>
    </section>
  );
}
