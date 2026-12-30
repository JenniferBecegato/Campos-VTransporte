import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from '../hooks/useAuth'

export default function Login() {

  const { signIn, session, loading } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [erro, setErro] = useState('')
  const [entrando, setEntrando] = useState(false)

  async function handleLogin(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault()

    setErro('')
    setEntrando(true)

    try {

      await signIn(email.trim(), password)

    } catch {

      setErro(
        'Não foi possível entrar. Confira o e-mail e a senha.'
      )

    } finally {

      setEntrando(false)

    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Verificando sessão...
      </div>
    )
  }

  if (session) {
    return <Navigate to="/competencia" replace />
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-4">

      <section className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 shadow-sm">

        <header className="bg-campos-navy p-8 text-center text-white">

          <h1 className="text-3xl font-bold">
            CAMPOS
          </h1>

          <p className="mt-1 text-sm tracking-widest text-campos-gold">
            MANIPULAÇÃO
          </p>

        </header>

        <div className="h-1 bg-campos-gold" />

        <div className="p-6 sm:p-8">

          <h2 className="text-center text-2xl font-semibold text-campos-navy">
            Gestão de Vale-Transporte
          </h2>

          <form
            onSubmit={handleLogin}
            className="mt-8 space-y-5"
          >

            <div>

              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium"
              >
                E-mail
              </label>

              <input
                id="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={event => setEmail(event.target.value)}
                placeholder="Digite seu e-mail"
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-campos-gold focus:ring-1 focus:ring-campos-gold"
              />

            </div>

            <div>

              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium"
              >
                Senha
              </label>

              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={event => setPassword(event.target.value)}
                placeholder="Digite sua senha"
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-campos-gold focus:ring-1 focus:ring-campos-gold"
              />

            </div>

            {erro && (

              <div
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {erro}
              </div>

            )}

            <button
              type="submit"
              disabled={entrando}
              className="w-full rounded-lg bg-campos-navy px-4 py-3 font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {entrando ? 'Entrando...' : 'Entrar'}
            </button>

          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            Acesso restrito a usuários autorizados.
          </p>

        </div>

      </section>

    </main>
  )
}