import LoginForm from "@/components/loginForm";

export const metadata = {
  title: "Login",
};

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#1e3a5f] text-white">
            <span className="text-xl font-bold">W</span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight">
            Wardal POS
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Masuk untuk mengelola operasional toko.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="mb-6">
            <h2 className="text-lg font-semibold">
              LOGIN
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Masukkan akun untuk melanjutkan.
            </p>
          </div>

          <LoginForm />
        </div>
      </div>
    </main>
  );
}