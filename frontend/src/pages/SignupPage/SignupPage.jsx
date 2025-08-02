import { lazy } from "react"

const Signup = lazy(() => import('../../components/Signup/Signup'));

const SignupPage = () => {
  return (
    <Signup />
  )
}

export default SignupPage