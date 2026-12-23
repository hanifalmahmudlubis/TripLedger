"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { ActionForm, SubmitButton } from "./action-form";
import { TextField } from "./fields";

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email atau kata sandi salah.",
  USER_ALREADY_EXISTS: "Email ini sudah terdaftar. Silakan masuk.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Email ini sudah terdaftar. Silakan masuk.",
  PASSWORD_TOO_SHORT: "Kata sandi minimal 8 karakter.",
  PASSWORD_TOO_LONG: "Kata sandi maksimum 128 karakter.",
  INVALID_EMAIL: "Tulis alamat email yang lengkap, misalnya sari@contoh.com.",
};

export function AuthForm({ mode, returnTo }: { mode: "masuk" | "daftar"; returnTo: string }) {
  const router = useRouter();
  const signingUp = mode === "daftar";

  async function submit(data: FormData) {
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    const name = String(data.get("name") ?? "").trim();
    if (signingUp && !name) return { error: "Nama wajib diisi." };
    const { error } = signingUp ? await authClient.signUp.email({ name, email, password }) : await authClient.signIn.email({ email, password });
    if (error) {
      if (error.status === 429) return { error: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi." };
      return { error: MESSAGES[error.code ?? ""] ?? "Belum berhasil terhubung ke server. Coba lagi." };
    }
    router.replace(returnTo);
    router.refresh();
  }

  return (
    <ActionForm action={submit} className="grid gap-4">
      {signingUp && <TextField label="Nama" name="name" autoComplete="name" maxLength={40} hint="Dilihat teman seperjalananmu." />}
      <TextField label="Email" name="email" type="email" autoComplete="email" />
      <TextField label="Kata sandi" name="password" type="password" minLength={signingUp ? 8 : undefined} autoComplete={signingUp ? "new-password" : "current-password"} hint={signingUp ? "Minimal 8 karakter." : undefined} />
      <SubmitButton busy="Memeriksa…" className="btn btn-signal mt-2 w-full">{signingUp ? "Buat akun" : "Masuk"}</SubmitButton>
    </ActionForm>
  );
}

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn px-3 hover:bg-line"
      onClick={async () => {
        await authClient.signOut();
        router.replace("/");
        router.refresh();
      }}
    >
      Keluar
    </button>
  );
}
