import {

  BrowserRouter,
  Routes,
  Route,
  Navigate

} from 'react-router'

import AuthProvider from './contexts/AuthProvider'

import ProtectedRoute from './routes/ProtectedRoute'

import AppLayout from './layouts/AppLayout'

import Login from './pages/Login'

import Competencia from './pages/Competencia'

import Funcionarios from './pages/Funcionarios'

import Historico from './pages/Historico'

function App() {

  return (

    <BrowserRouter>

      <AuthProvider>

        <Routes>

          {/* Rota pública */}

          <Route

            path="/login"

            element={<Login />}

          />

          {/* Rotas protegidas */}

          <Route element={<ProtectedRoute />}>

            <Route element={<AppLayout />}>

              {/* Página inicial */}

              <Route

                index

                element={

                  <Navigate

                    to="/competencia"

                    replace

                  />

                }

              />

              {/* Tela de competências */}

              <Route

                path="/competencia"

                element={<Competencia />}

              />

              {/* Cadastro de funcionários */}

              <Route

                path="/funcionarios"

                element={<Funcionarios />}

              />

              {/* Histórico de competências */}

              <Route

                path="/historico"

                element={<Historico />}

              />

              {/* Redirecionamento de rota inválida */}

              <Route

                path="*"

                element={

                  <Navigate

                    to="/competencia"

                    replace

                  />

                }

              />

            </Route>

          </Route>

        </Routes>

      </AuthProvider>

    </BrowserRouter>

  )

}

export default App