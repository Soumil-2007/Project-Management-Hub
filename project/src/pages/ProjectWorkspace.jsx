import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  BadgeCheck,
  Loader2,
  SquarePen,
  Trash2,
  UserPlus,
} from "lucide-react";
import {
  getProject,
  getProjectMembers,
  addProjectMember,
  updateProjectMember,
  removeProjectMember,
  getProjectTasks,
  createTask,
  updateTask,
  deleteTask,
} from "../api/services";
import { parseApiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import ProjectChatPanel from "../components/ProjectChatPanel";
import useProjectHub from '../hooks/useProjectHub';

function validateTaskForm({ title, description }) {
  const errors = {};
  const trimmedTitle = title.trim();
  if (!trimmedTitle) errors.title = "Task title is required.";
  else if (trimmedTitle.length < 3) errors.title = "Task title must be at least 3 characters.";
  else if (trimmedTitle.length > 150) errors.title = "Task title must be 150 characters or fewer.";

  if (description && description.length > 1000) {
    errors.description = "Description must be 1000 characters or fewer.";
  }
  return errors;
}

function validateMemberForm({ userName: name, projectRole }) {
  const errors = {};
  const trimmedName = name.trim();
  if (!trimmedName) errors.userName = "Username is required.";
  else if (trimmedName.length < 3) errors.userName = "Username must be at least 3 characters.";
  else if (trimmedName.length > 50) errors.userName = "Username must be 50 characters or fewer.";

  const roleValue = projectRole.trim();
  if (roleValue.length < 2) errors.projectRole = "Role must be at least 2 characters.";
  else if (roleValue.length > 30) errors.projectRole = "Role must be 30 characters or fewer.";
  return errors;
}

function ModalShell({ title, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-xl leading-none text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function TaskFormModal({ mode, initialData, onClose, onSubmit, submitting }) {
  const [form, setForm] = useState({
    title: initialData?.title || "",
    description: initialData?.description || "",
  });
  const [errors, setErrors] = useState({});

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateTaskForm(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onSubmit({ title: form.title.trim(), description: form.description.trim() });
  }

  return (
    <ModalShell
      title={mode === "create" ? "Create task" : "Edit task"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label htmlFor="taskTitle" className="mb-1.5 block text-sm font-medium text-slate-700">
            Title
          </label>
          <input
            id="taskTitle"
            type="text"
            maxLength={150}
            value={form.title}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, title: e.target.value }));
              setErrors((prev) => ({ ...prev, title: "" }));
            }}
            aria-invalid={Boolean(errors.title)}
            className={`block w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus-visible:ring-2 ${
              errors.title
                ? "border-red-400 focus-visible:ring-red-400"
                : "border-slate-300 focus-visible:ring-blue-500"
            }`}
            placeholder="e.g. Design the login screen"
          />
          {errors.title && <p className="mt-1.5 text-xs text-red-600">{errors.title}</p>}
        </div>

        <div>
          <label htmlFor="taskDescription" className="mb-1.5 block text-sm font-medium text-slate-700">
            Description <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <textarea
            id="taskDescription"
            rows={4}
            maxLength={1000}
            value={form.description}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, description: e.target.value }));
              setErrors((prev) => ({ ...prev, description: "" }));
            }}
            aria-invalid={Boolean(errors.description)}
            className={`block w-full resize-none rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus-visible:ring-2 ${
              errors.description
                ? "border-red-400 focus-visible:ring-red-400"
                : "border-slate-300 focus-visible:ring-blue-500"
            }`}
            placeholder="What needs to be done?"
          />
          <div className="mt-1 flex items-center justify-between">
            {errors.description ? (
              <p className="text-xs text-red-600">{errors.description}</p>
            ) : (
              <span />
            )}
            <p className="text-xs text-slate-400">{form.description.length}/1000</p>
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
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {mode === "create" ? "Create task" : "Save changes"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function MemberFormModal({ onClose, onSubmit, submitting, takenUserNames }) {
  const [form, setForm] = useState({ userName: "", projectRole: "Member" });
  const [errors, setErrors] = useState({});

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateMemberForm(form);
    if (!nextErrors.userName && takenUserNames.includes(form.userName.trim().toLowerCase())) {
      nextErrors.userName = "This user is already a member.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onSubmit({ userName: form.userName.trim(), projectRole: form.projectRole.trim() });
  }

  return (
    <ModalShell title="Add member" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label htmlFor="memberUserName" className="mb-1.5 block text-sm font-medium text-slate-700">
            Username
          </label>
          <input
            id="memberUserName"
            type="text"
            maxLength={50}
            value={form.userName}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, userName: e.target.value }));
              setErrors((prev) => ({ ...prev, userName: "" }));
            }}
            aria-invalid={Boolean(errors.userName)}
            className={`block w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus-visible:ring-2 ${
              errors.userName
                ? "border-red-400 focus-visible:ring-red-400"
                : "border-slate-300 focus-visible:ring-blue-500"
            }`}
            placeholder="e.g. janedoe"
          />
          {errors.userName && (
            <p className="mt-1.5 text-xs text-red-600">{errors.userName}</p>
          )}
        </div>

        <div>
          <label htmlFor="memberRole" className="mb-1.5 block text-sm font-medium text-slate-700">
            Project role
          </label>
          <input
            id="memberRole"
            type="text"
            maxLength={30}
            value={form.projectRole}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, projectRole: e.target.value }));
              setErrors((prev) => ({ ...prev, projectRole: "" }));
            }}
            aria-invalid={Boolean(errors.projectRole)}
            className={`block w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 transition focus:outline-none focus-visible:ring-2 ${
              errors.projectRole
                ? "border-red-400 focus-visible:ring-red-400"
                : "border-slate-300 focus-visible:ring-blue-500"
            }`}
          />
          {errors.projectRole && (
            <p className="mt-1.5 text-xs text-red-600">{errors.projectRole}</p>
          )}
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
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Add member
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function ConfirmDeleteModal({ title, message, onClose, onConfirm, deleting }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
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
            {deleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function ListSkeleton({ rows = 3 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-200/70" />
      ))}
    </div>
  );
}

function TaskRow({ task, canDelete, onEdit, onDelete }) {
  return (
    <li className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-900">{task.title}</p>
        {task.description && (
          <p className="mt-1 line-clamp-2 text-sm text-slate-500">{task.description}</p>
        )}
        <p className="mt-2 text-xs font-medium text-slate-400">
          Created by {task.creatorUserName}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${task.title}`}
          title="Edit task"
          className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600"
        >
          <SquarePen className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={!canDelete}
          aria-label={`Delete ${task.title}`}
          title={canDelete ? "Delete task" : "You cannot delete this task"}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-500"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

function MemberRow({ member, isCreatorRow, canManage, onRoleChange, onRemove }) {
  return (
    <li className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
          {member.userName.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <span className="truncate">{member.userName}</span>
            {isCreatorRow && (
              <span className="flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                Creator
              </span>
            )}
          </p>
          <p className="truncate text-xs text-slate-500">{member.email}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {isCreatorRow ? (
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
            {member.projectRole}
          </span>
        ) : (
          <select
            value={member.projectRole}
            onChange={(e) => onRoleChange(member, e.target.value)}
            disabled={!canManage}
            aria-label={`Role for ${member.userName}`}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {["Member", "Manager", "Developer", "Admin"].map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          onClick={() => onRemove(member)}
          disabled={!canManage || isCreatorRow}
          aria-label={`Remove ${member.userName}`}
          title={
            isCreatorRow
              ? "The project creator cannot be removed"
              : canManage
                ? "Remove member"
                : "You do not have permission to remove members"
          }
          className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-500"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

export default function ProjectWorkspace() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { userName, role } = useAuth();

  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [taskModal, setTaskModal] = useState(null);
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isProjectCreator = project ? userName === project.creatorName : false;
  const canManageMembers = role === "Admin" || isProjectCreator;

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [projectData, membersData, tasksData] = await Promise.all([
        getProject(projectId),
        getProjectMembers(projectId),
        getProjectTasks(projectId),
      ]);
      setProject(projectData);
      setMembers(Array.isArray(membersData) ? membersData : []);
      setTasks(Array.isArray(tasksData) ? tasksData : []);
    } catch (error) {
      setLoadError(parseApiError(error));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleTaskCreated = useCallback(
    (event) => {
      if (!event) return;
      toast.success(event.message || `Task created: ${event.title}`);
      getProjectTasks(projectId)
        .then((data) => setTasks(Array.isArray(data) ? data : []))
        .catch(() => {});
    },
    [projectId]
  );

  const handleTaskUpdated = useCallback(
    (event) => {
      if (!event) return;
      toast.success(event.message || `Task updated: ${event.title}`);
      getProjectTasks(projectId)
        .then((data) => setTasks(Array.isArray(data) ? data : []))
        .catch(() => {});
    },
    [projectId]
  );

  const handleTaskDeleted = useCallback(
    (event) => {
      if (!event) return;
      toast.success(event.message || "Task deleted.");
      setTasks((prev) =>
        prev.filter((task) => task.taskId !== event.taskId)
      );
    },
    []
  );

  const { connected } = useProjectHub(projectId, {
    onUserJoined: useCallback(
      (userJoinedName) => {
        toast(`${userJoinedName} joined the project room`, { icon: "👋" });
      },
      []
    ),
    onReceiveMessage: useCallback(() => {}, []),
    onTaskCreated: handleTaskCreated,
    onTaskUpdated: handleTaskUpdated,
    onTaskDeleted: handleTaskDeleted,
  });

  async function handleCreateTask(form) {
    setSubmitting(true);
    try {
      await createTask(projectId, form);
      toast.success("Task created.");
      setTaskModal(null);
      const data = await getProjectTasks(projectId);
      setTasks(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error(parseApiError(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateTask(form) {
    setSubmitting(true);
    try {
      await updateTask(projectId, taskModal.task.taskId, form);
      toast.success("Task updated.");
      setTaskModal(null);
      const data = await getProjectTasks(projectId);
      setTasks(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error(parseApiError(error));
    } finally {
      setSubmitting(false);
    }
  }

  function canDeleteTask(task) {
    return role === "Admin" || isProjectCreator || userName === task.creatorUserName;
  }

  async function handleDeleteTarget() {
    setSubmitting(true);
    try {
      if (deleteTarget.type === "task") {
        await deleteTask(projectId, deleteTarget.task.taskId);
        setTasks((prev) =>
          prev.filter((task) => task.taskId !== deleteTarget.task.taskId)
        );
        toast.success("Task deleted.");
      } else {
        await removeProjectMember(projectId, deleteTarget.member.id);
        setMembers((prev) =>
          prev.filter((member) => member.id !== deleteTarget.member.id)
        );
        toast.success("Member removed.");
      }
      setDeleteTarget(null);
    } catch (error) {
      toast.error(parseApiError(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddMember(form) {
    setSubmitting(true);
    try {
      await addProjectMember(projectId, form);
      toast.success("Member added.");
      setMemberModalOpen(false);
      const data = await getProjectMembers(projectId);
      setMembers(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error(parseApiError(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRoleChange(member, projectRole) {
    const previousRole = member.projectRole;
    setMembers((prev) =>
      prev.map((m) => (m.id === member.id ? { ...m, projectRole } : m))
    );
    try {
      await updateProjectMember(projectId, member.id, { projectRole });
      toast.success(`Role updated for ${member.userName}.`);
    } catch (error) {
      setMembers((prev) =>
        prev.map((m) =>
          m.id === member.id ? { ...m, projectRole: previousRole } : m
        )
      );
      toast.error(parseApiError(error));
    }
  }

  const creatorRowUserName = project?.creatorName?.toLowerCase() || "";
  const takenUserNames = members.map((m) => m.userName.toLowerCase());

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <button
          type="button"
          onClick={() => navigate("/projects")}
          className="mb-6 flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-blue-600"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to projects
        </button>

        {loading && (
          <div className="space-y-6">
            <div className="h-8 w-1/3 animate-pulse rounded-lg bg-slate-200" />
            <ListSkeleton />
          </div>
        )}

        {!loading && loadError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm text-red-700">{loadError}</p>
            <button
              type="button"
              onClick={loadWorkspace}
              className="mt-4 rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !loadError && project && (
          <div className="space-y-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {project.projectName}
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                {project.description || "No description provided."}
              </p>
              <p className="mt-3 text-xs font-medium text-slate-400">
                Created by {project.creatorName}
              </p>
            </div>

            <div className="grid gap-8 lg:grid-cols-5">
              <div className="space-y-8 lg:col-span-3">
                <section>
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-slate-900">Tasks</h2>
                    <button
                      type="button"
                      onClick={() => setTaskModal({ mode: "create" })}
                      className="flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                    >
                      <SquarePen className="h-4 w-4" aria-hidden="true" />
                      New task
                    </button>
                  </div>

                  {tasks.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                      <p className="text-sm text-slate-500">
                        No tasks yet. Create the first one to get started.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-3">
                      {tasks.map((task) => (
                        <TaskRow
                          key={task.taskId}
                          task={task}
                          canDelete={canDeleteTask(task)}
                          onEdit={() => setTaskModal({ mode: "edit", task })}
                          onDelete={() =>
                            setDeleteTarget({ type: "task", task })
                          }
                        />
                      ))}
                    </ul>
                  )}
                </section>

                <section>
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-slate-900">Members</h2>
                    {canManageMembers && (
                      <button
                        type="button"
                        onClick={() => setMemberModalOpen(true)}
                        className="flex items-center gap-2 rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                      >
                        <UserPlus className="h-4 w-4" aria-hidden="true" />
                        Add member
                      </button>
                    )}
                  </div>

                  {members.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                      <p className="text-sm text-slate-500">
                        No members yet.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-3">
                      {members.map((member) => (
                        <MemberRow
                          key={member.id}
                          member={member}
                          isCreatorRow={
                            member.userName.toLowerCase() === creatorRowUserName
                          }
                          canManage={canManageMembers}
                          onRoleChange={handleRoleChange}
                          onRemove={(m) => setDeleteTarget({ type: "member", member: m })}
                        />
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              <div className="lg:col-span-2">
                <ProjectChatPanel projectId={projectId} />
              </div>
            </div>
          </div>
        )}
      </main>

      {taskModal?.mode === "create" && (
        <TaskFormModal
          mode="create"
          onClose={() => setTaskModal(null)}
          onSubmit={handleCreateTask}
          submitting={submitting}
        />
      )}

      {taskModal?.mode === "edit" && (
        <TaskFormModal
          mode="edit"
          initialData={taskModal.task}
          onClose={() => setTaskModal(null)}
          onSubmit={handleUpdateTask}
          submitting={submitting}
        />
      )}

      {memberModalOpen && (
        <MemberFormModal
          onClose={() => setMemberModalOpen(false)}
          onSubmit={handleAddMember}
          submitting={submitting}
          takenUserNames={takenUserNames}
        />
      )}

      {deleteTarget?.type === "task" && (
        <ConfirmDeleteModal
          title="Delete task"
          message={`Are you sure you want to delete "${deleteTarget.task.title}"? This action cannot be undone.`}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDeleteTarget}
          deleting={submitting}
        />
      )}

      {deleteTarget?.type === "member" && (
        <ConfirmDeleteModal
          title="Remove member"
          message={`Are you sure you want to remove ${deleteTarget.member.userName} from this project?`}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDeleteTarget}
          deleting={submitting}
        />
      )}
    </div>
  );
}
