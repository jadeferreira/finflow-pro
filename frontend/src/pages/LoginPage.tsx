import { useState } from "react";
import { LoaderCircle, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/services/api";
import type { AuthUser } from "@/types/finance";
import { getApiErrorMessage } from "@/utils/error";

type LoginPageProps = {
  onLogin: (token: string, user: AuthUser) => void;
};

export function LoginPage({ onLogin }: LoginPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        email,
        password,
      });

      const { accessToken, user } = response.data ?? {};

      if (!accessToken || !user) {
        throw new Error("A API não retornou os dados esperados.");
      }

      onLogin(accessToken, user);
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          "Não foi possível entrar. Confira seu e-mail e sua senha e tente novamente.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f7f6] p-6">
      <Card className="w-full max-w-[420px] rounded-2xl border border-[#e6ebe8] bg-white p-6 shadow-[0_12px_40px_rgba(20,50,35,0.08)] sm:p-8">
        <CardHeader className="px-0 pt-0">
          <div className="mb-4 flex items-center gap-2.5 text-[23px] font-bold text-[#123c34]">
            <div className="brand-mark">
              <Wallet size={23} />
            </div>
            <span>
              finflow<span className="brand-dot">.</span>
            </span>
          </div>

          <CardTitle className="font-heading text-[26px] font-bold tracking-tight text-[#1c302e]">
            Bem-vinda de volta!
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Acesse sua conta para organizar suas finanças.
          </CardDescription>
        </CardHeader>

        <CardContent className="px-0 pb-0">
          <form className="grid gap-4" onSubmit={handleSubmit}>
            <div className="grid gap-2">
              <Label htmlFor="login-email">E-mail</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-11"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="login-password">Senha</Label>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="Digite sua senha"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="h-11"
                required
              />
            </div>

            {error && (
              <p
                className="rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                role="alert"
              >
                {error}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              className="mt-2 h-11 w-full text-sm font-semibold"
              disabled={loading}
            >
              {loading ? (
                <>
                  <LoaderCircle className="animate-spin" /> Entrando...
                </>
              ) : (
                "Entrar"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
