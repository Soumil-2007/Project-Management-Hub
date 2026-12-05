import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { registerUser } from "../api/services";
import { parseApiError } from "../api/client";
import { validateEmail, validatePassword } from "./LoginPage";

function validateUserName(userName) {
  const value = userName.trim();
  if (!value) return "Username is required.";
  if (value.length < 3) return "Username must be at least 3 characters.";
  if (value.length > 50) return "Username must be 50 characters or fewer.";
  return "";
}

export default function RegisterPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({ userName: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  }

  function validate() {
    const nextErrors = {
      userName: validateUserName(form.userName),
      email: validateEmail(form.email),
      password: validatePassword(form.password),
    };
    setErrors(nextErrors);
    return !nextErrors.userName && !nextErrors.email && !nextErrors.password;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting || !validate()) return;

    setSubmitting(true);
    try {
      const data = await registerUser({
        userName: form.userName.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      toast.success(data.message || "Account created. You can sign in now.");
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(parseApiError(error));
    } finally {
      setSubmitting(false);
    }
  }

  const fields = [
    {
      id: "userName",
      label: "Username",
      type: "text",
      autoComplete: "username",
      maxLength: 50,
      placeholder: "johndoe",
      error: errors.userName,
    },
    {
      id: "email",
      label: "Email",
      type: "email",
      autoComplete: "email",
      maxLength: 100,
      placeholder: "you@example.com",
      error: errors.email,
    },
  ];

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Join to start collaborating on projects.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="space-y-5">
            {fields.map((field) => (
              <div key={field.id}>
                <label
                  htmlFor={field.id}
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  {field.label}
                </label>
                <input
                  id={field.id}
                  type={field.type}
                  autoComplete={field.autoComplete}
                  maxLength={field.maxLength}
                  value={form[field.id]}
                  onChange={(e) => handleChange(field.id, e.target.value)}
                  aria-invalid={Boolean(field.error)}
                  className={`block w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus-visible:ring-2 ${
                    field.error
                      ? "border-red-400 focus-visible:ring-red-400"
                      : "border-slate-300 focus-visible:ring-blue-500"
                  }`}
                  placeholder={field.placeholder}
                />
                {field.error && (
                  <p className="mt-1.5 text-xs text-red-600">{field.error}</p>
                )}
              </div>
            ))}

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  maxLength={100}
                  value={form.password}
                  onChange={(e) => handleChange("password", e.target.value)}
                  aria-invalid={Boolean(errors.password)}
                  className={`block w-full rounded-lg border px-3.5 py-2.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus-visible:ring-2 ${
                    errors.password
                      ? "border-red-400 focus-visible:ring-red-400"
                      : "border-slate-300 focus-visible:ring-blue-500"
                  }`}
                  placeholder="At least 6 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition hover:text-slate-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-red-600">{errors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <UserPlus className="h-4 w-4" aria-hidden="true" />
              )}
              {submitting ? "Creating account..." : "Create account"}
            </button>
          </div>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-medium text-blue-600 transition hover:text-blue-700 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
