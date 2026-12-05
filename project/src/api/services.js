import client from "./client";

const AUTH_URL = "/api/Auth";
const PROJECTS_URL = "/api/Projects";

function extractData(response) {
  return response.data;
}

/* ---------- Auth (public) ---------- */

export function registerUser({ userName, email, password }) {
  return client
    .post(`${AUTH_URL}/register`, { userName, email, password })
    .then(extractData);
}

export function loginUser({ email, password }) {
  return client
    .post(`${AUTH_URL}/login`, { email, password })
    .then(extractData);
}

/* ---------- Projects ---------- */

export function getProjects() {
  return client.get(PROJECTS_URL).then(extractData);
}

export function getProject(projectId) {
  return client.get(`${PROJECTS_URL}/${projectId}`).then(extractData);
}

export function createProject({ projectName, description }) {
  return client
    .post(PROJECTS_URL, { projectName, description })
    .then(extractData);
}

export function updateProject(projectId, { projectName, description }) {
  return client
    .put(`${PROJECTS_URL}/${projectId}`, { projectName, description })
    .then(extractData);
}

export function deleteProject(projectId) {
  return client
    .delete(`${PROJECTS_URL}/${projectId}`)
    .then(extractData);
}

/* ---------- Project Members ---------- */

export function getProjectMembers(projectId) {
  return client
    .get(`${PROJECTS_URL}/${projectId}/members`)
    .then(extractData);
}

export function addProjectMember(projectId, { userName, projectRole = "Member" }) {
  return client
    .post(`${PROJECTS_URL}/${projectId}/members`, { userName, projectRole })
    .then(extractData);
}

export function updateProjectMember(projectId, memberId, { projectRole }) {
  return client
    .put(`${PROJECTS_URL}/${projectId}/members/${memberId}`, { projectRole })
    .then(extractData);
}

export function removeProjectMember(projectId, memberId) {
  return client
    .delete(`${PROJECTS_URL}/${projectId}/members/${memberId}`)
    .then(extractData);
}

/* ---------- Tasks ---------- */

export function getProjectTasks(projectId) {
  return client
    .get(`${PROJECTS_URL}/${projectId}/tasks`)
    .then(extractData);
}

export function getProjectTask(projectId, taskId) {
  return client
    .get(`${PROJECTS_URL}/${projectId}/tasks/${taskId}`)
    .then(extractData);
}

export function createTask(projectId, { title, description }) {
  return client
    .post(`${PROJECTS_URL}/${projectId}/tasks`, { title, description })
    .then(extractData);
}

export function updateTask(projectId, taskId, { title, description }) {
  return client
    .put(`${PROJECTS_URL}/${projectId}/tasks/${taskId}`, { title, description })
    .then(extractData);
}

export function deleteTask(projectId, taskId) {
  return client
    .delete(`${PROJECTS_URL}/${projectId}/tasks/${taskId}`)
    .then(extractData);
}
