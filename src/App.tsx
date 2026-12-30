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

              <Route
                index
                element={
                  <Navigate
                    to="/competencia"
                    replace
                  />
                }
              />

              <Route
                path="/competencia"
                element={<Competencia />}
              />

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