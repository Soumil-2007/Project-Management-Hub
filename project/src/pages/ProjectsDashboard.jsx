import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Loader2, Plus, SquarePen, Trash2, X } from "lucide-react";
import { getProjects, createProject, updateProject, deleteProject } from "../api/services";
import { parseApiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";

function validateProjectForm({ projectName, description }) {
  const errors = {};
  const name = projectName.trim();
  if (!name) errors.projectName = "Project name is required.";
  else if (name.length < 3) errors.projectName = "Project name must be at least 3 characters.";
  else if (name.length > 100) errors.projectName = "Project name must be 100 characters or fewer.";

  if (description && description.length > 500) {
    errors.description = "Description must be 500 characters or fewer.";
  }
  return errors;
}

function ProjectFormModal({ mode, initialData, onClose, onSubmit, submitting }) {
  const [form, setForm] = useState({
    projectName: initialData?.projectName || "",
    description: initialData?.description || "",
  });
  const [errors, setErrors] = useState({});

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateProjectForm(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onSubmit({
      projectName: form.projectName.trim(),
      description: form.description.trim(),
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === "create" ? "Create project" : "Edit project"}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            {mode === "create" ? "Create project" : "Edit project"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <label
              htmlFor="projectName"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Project name
            </label>
            <input
              id="projectName"
              type="text"
              maxLength={100}
              value={form.projectName}
              onChange={(e) => handleChange("projectName", e.target.value)}
              aria-invalid={Boolean(errors.projectName)}
              className={`block w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus-visible:ring-2 ${
                errors.projectName
                  ? "border-red-400 focus-visible:ring-red-400"
                  : "border-slate-300 focus-visible:ring-blue-500"
              }`}
              placeholder="e.g. Website Redesign"
            />
            {errors.projectName && (
              <p className="mt-1.5 text-xs text-red-600">{errors.projectName}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="description"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Description{" "}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="description"
              rows={4}
              maxLength={500}
              value={form.description}
              onChange={(e) => handleChange("description", e.target.value)}
              aria-invalid={Boolean(errors.description)}
              className={`block w-full resize-none rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus-visible:ring-2 ${
                errors.description
                  ? "border-red-400 focus-visible:ring-red-400"
                  : "border-slate-300 focus-visible:ring-blue-500"
              }`}
              placeholder="What is this project about?"
            />
            <div className="mt-1 flex items-center justify-between">
              {errors.description ? (
                <p className="text-xs text-red-600">{errors.description}</p>
              ) : (
                <span />
              )}
              <p className="text-xs text-slate-400">
                {form.description.length}/500
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {mode === "create" ? "Create project" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ConfirmDeleteModal({ projectName, onClose, onConfirm, deleting }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Delete project"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-slate-900">Delete project</h2>
        <p className="mt-2 text-sm text-slate-600">
          Are you sure you want to delete{" "}
          <span className="font-semibold text-slate-900">{projectName}</span>?
          This action cannot be undone.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {deleting && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function ProjectCardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="w-full space-y-3">
          <div className="h-5 w-1/3 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
          <div className="h-4 w-1/4 animate-pulse rounded bg-slate-100" />
        </div>
        <div className="h-8 w-20 shrink-0 animate-pulse rounded-lg bg-slate-100" />
      </div>
    </div>
  );
}

function EmptyState({ canCreate, onCreate }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50">
        <Plus className="h-6 w-6 text-blue-600" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-slate-900">
        No projects yet
      </h3>
      <p className="mt-1 text-sm text-slate-500">
        {canCreate
          ? "Create your first project to start collaborating."
          : "Projects you are a member of will appear here."}
      </p>
      {canCreate && (
        <button
          type="button"
          onClick={onCreate}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New project
        </button>
      )}
    </div>
  );
}

export default function ProjectsDashboard() {
  const { userName, role } = useAuth();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [modal, setModal] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const canCreate = role === "Admin" || role === "Manager";
  const canManage = useCallback(
    (project) => role === "Admin" || userName === project.creatorName,
    [role, userName]
  );

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await getProjects();
      setProjects(Array.isArray(data) ? data : []);
    } catch (error) {
      setLoadError(parseApiError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  async function handleCreate(form) {
    setSubmitting(true);
    try {
      await createProject(form);
      toast.success("Project created.");
      setModal(null);
      await loadProjects();
    } catch (error) {
      toast.error(parseApiError(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate(form) {
    setSubmitting(true);
    try {
      await updateProject(modal.project.projectId, form);
      toast.success("Project updated.");
      setModal(null);
      await loadProjects();
    } catch (error) {
      toast.error(parseApiError(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    setSubmitting(true);
    try {
      await deleteProject(modal.project.projectId);
      toast.success("Project deleted.");
      setModal(null);
      await loadProjects();
    } catch (error) {
      toast.error(parseApiError(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Projects
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              All projects you have access to.
            </p>
          </div>
          {canCreate && (
            <button
              type="button"
              onClick={() => setModal({ mode: "create" })}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New project
            </button>
          )}
        </div>

        <div className="mt-8 space-y-4">
          {loading && (
            <>
              <ProjectCardSkeleton />
              <ProjectCardSkeleton />
              <ProjectCardSkeleton />
            </>
          )}

          {!loading && loadError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
              <p className="text-sm text-red-700">{loadError}</p>
              <button
                type="button"
                onClick={loadProjects}
                className="mt-4 rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !loadError && projects.length === 0 && (
            <EmptyState
              canCreate={canCreate}
              onCreate={() => setModal({ mode: "create" })}
            />
          )}

          {!loading &&
            !loadError &&
            projects.map((project) => (
              <article
                key={project.projectId}
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/projects/${project.projectId}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/projects/${project.projectId}`);
                  }
                }}
                aria-label={`Open ${project.projectName}`}
                className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-200 hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <div className="pointer-events-none flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold text-slate-900">
                      {project.projectName}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                      {project.description || "No description provided."}
                    </p>
                    <p className="mt-3 text-xs font-medium text-slate-400">
                      Created by {project.creatorName}
                    </p>
                  </div>

                  {canManage(project) && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "edit", project })}
                        aria-label={`Edit ${project.projectName}`}
                        title="Edit project"
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600"
                      >
                        <SquarePen className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "delete", project })}
                        aria-label={`Delete ${project.projectName}`}
                        title="Delete project"
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
        </div>
      </main>

      {modal?.mode === "create" && (
        <ProjectFormModal
          mode="create"
          onClose={() => setModal(null)}
          onSubmit={handleCreate}
          submitting={submitting}
        />
      )}

      {modal?.mode === "edit" && (
        <ProjectFormModal
          mode="edit"
          initialData={modal.project}
          onClose={() => setModal(null)}
          onSubmit={handleUpdate}
          submitting={submitting}
        />
      )}

      {modal?.mode === "delete" && (
        <ConfirmDeleteModal
          projectName={modal.project.projectName}
          onClose={() => setModal(null)}
          onConfirm={handleDelete}
          deleting={submitting}
        />
      )}
    </div>
  );
}
