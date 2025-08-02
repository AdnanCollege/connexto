import { lazy } from 'react'

const Login = lazy(() => import('../../components/Login/Login'));

const LoginPage = () => {
  return (
    <Login />
  )
}

export default LoginPage