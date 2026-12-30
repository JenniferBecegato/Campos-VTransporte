import { useEffect, useState } from 'react'

import {
  NavLink,
  Outlet,
  useLocation
} from 'react-router'

import {
  CalendarDays,
  Users,
  LogOut
} from 'lucide-react'

import { useAuth } from '../hooks/useAuth'
import { listEmployees } from '../services/employeeService'

export default function AppLayout() {

  const { signOut } = useAuth()
  const location = useLocation()

  const [saindo, setSaindo] = useState(false)
  const [erro, setErro] = useState('')
  const [reviewCount, setReviewCount] = useState<number | null>(null)

  useEffect(() => {

    if (location.pathname === '/funcionarios') {
      return
    }

    let ativo = true

    listEmployees()
      .then(employees => {

        if (ativo) {

          const count = employees.filter(
            employee =>
              employee.active &&
              employee.receives_vt &&
              (
                employee.needs_default_review ||
                employee.default_amount === null
              )
          ).length

          setReviewCount(count)

        }

      })
      .catch(() => {

        if (ativo) {
          setReviewCount(null)
        }

      })

    return () => {
      ativo = false
    }

  }, [location.pathname])

  async function handleLogout() {

    setSaindo(true)
    setErro('')

    try {

      await signOut()

    } catch {

      setErro('Não foi possível sair do sistema.')

    } finally {

      setSaindo(false)

    }

  }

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

      <header className="border-b border-slate-200">

        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">

          <nav className="flex flex-wrap items-center gap-1">

            <NavLink
              to="/competencia"
              className={menuClass}
            >
              <CalendarDays size={16} />
              Competência
            </NavLink>

            <NavLink
              to="/funcionarios"
              className={menuClass}
            >
              <Users size={16} />

              Cadastro

              {reviewCount !== null && reviewCount > 0 && (

                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                  {reviewCount}
                </span>

              )}

            </NavLink>

          </nav>

          <button
            type="button"
            onClick={handleLogout}
            disabled={saindo}
            className="flex items-center gap-2 rounded-full px-3 py-2 text-sm text-slate-500 hover:bg-slate-200"
          >
            <LogOut size={16} />

            {saindo ? 'Saindo...' : 'Sair'}
          </button>

        </div>

      </header>

      <main className="mx-auto max-w-5xl px-4 py-5">

        {erro && (

          <div
            role="alert"
            className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
          >
            {erro}
          </div>

        )}

        <Outlet context={{ setReviewCount }} />

      </main>

    </div>

  )
}