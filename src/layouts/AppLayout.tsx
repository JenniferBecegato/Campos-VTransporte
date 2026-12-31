import { useState } from 'react'

import {

  NavLink,
  Outlet

} from 'react-router'

import {

  CalendarDays,
  Users,
  History,
  LogOut

} from 'lucide-react'

import {

  useAuth

} from '../hooks/useAuth'

export default function AppLayout() {
  const pageWidth = 'max-w-[944px]'

  const { signOut } =
    useAuth()

  const [saindo, setSaindo] =
    useState(false)

  const [erro, setErro] =
    useState('')

  /*
   * Encerrar sessão.
   */

  async function handleLogout() {

    setSaindo(true)

    setErro('')

    try {

      await signOut()

    } catch {

      setErro(

        'Não foi possível sair do sistema.'

      )

    } finally {

      setSaindo(false)

    }

  }

  /*
   * Estilo do menu.
   */

  function menuClass({

    isActive

  }: {

    isActive: boolean

  }) {

    return `flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition ${

      isActive

        ? 'bg-campos-navy text-white'

        : 'text-slate-500 hover:bg-slate-200'

    }`

  }

  return (

    <div className="min-h-screen bg-campos-light">

      {/* Menu superior */}

      <header className="border-b border-slate-200">

        <div className={`mx-auto flex ${pageWidth} flex-wrap items-center justify-between gap-2 px-4 py-2.5`}>

          <nav className="flex flex-wrap items-center gap-1">

            {/* Competências */}

            <NavLink

              to="/competencia"

              className={menuClass}

            >

              <CalendarDays size={16} />

              Competência

            </NavLink>

            {/* Cadastro */}

            <NavLink

              to="/funcionarios"

              className={menuClass}

            >

              <Users size={16} />

              Cadastro

            </NavLink>

            {/* Histórico */}

            <NavLink

              to="/historico"

              className={menuClass}

            >

              <History size={16} />

              Histórico

            </NavLink>

          </nav>

          {/* Sair */}

          <button

            type="button"

            onClick={handleLogout}

            disabled={saindo}

            className="flex items-center gap-2 rounded-full px-3 py-2 text-sm text-slate-500 hover:bg-slate-200 disabled:opacity-50"

          >

            <LogOut size={16} />

            {saindo

              ? 'Saindo...'

              : 'Sair'

            }

          </button>

        </div>

      </header>

      {/* Conteúdo das páginas */}

      <main className={`mx-auto ${pageWidth} px-4 py-5`}>

        {erro && (

          <div

            role="alert"

            className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"

          >

            {erro}

          </div>

        )}

        <Outlet />

      </main>

    </div>

  )

}
