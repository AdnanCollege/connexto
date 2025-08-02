import { RouterProvider } from "react-router-dom";
import { lazy } from "react";

import { Suspense, useEffect, useReducer } from "react";
import { useDispatch, useSelector } from "react-redux";
import { createBrowserRouter, Navigate } from "react-router";

import "./App.css";

const HomePage = lazy(() => import("./pages/HomePage/HomePage.jsx"));
const SignupPage = lazy(() => import("./pages/SignupPage/SignupPage.jsx"));
const LoginPage = lazy(() => import("./pages/LoginPage/LoginPage.jsx"));
const SearchBox = lazy(() => import("./components/App/SearchBox/SearchBox.jsx"));
const Toast = lazy(() => import("./ui/Toast/Toast.jsx"));
const Spinner = lazy(() => import("./ui/Spinner/Spinner.jsx"));
import {
  hideToast,
  initialToastState,
  toastReducer,
  registerDispatch,
} from "./lib/toast";
import SpinnerOverlay from "./ui/Spinner/SpinnerOverlay/SpinnerOverlay.jsx";

function App() {
  const dispatch = useDispatch();
  const { isLoading } = useSelector((state) => state.isAuth);
  const isAuth = useSelector((state) => state.isAuth.user);
  const [toastState, toastDispatch] = useReducer(
    toastReducer,
    initialToastState
  );

  registerDispatch(toastDispatch);

  useEffect(() => {
    import("./store/thunks/authThunk").then(({ checkAuthThunk }) =>
      dispatch(checkAuthThunk())
    );
  }, [dispatch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      hideToast();
    }, toastState.duration);
    return () => {
      clearTimeout(timer);
    };
  }, [toastState.show]);

  if (isLoading) {
    return <Spinner />;
  }

  const router = createBrowserRouter([
    {
      path: "/",
      element: isAuth ? <HomePage /> : <LoginPage />,
      children: [
        {
          path: "/search",
          element: <SearchBox />,
        },
      ],
    },
    {
      path: "/signup",
      element: !isAuth ? <SignupPage /> : <Navigate to="/" />,
    },
    {
      path: "/login",
      element: !isAuth ? <LoginPage /> : <Navigate to="/" />,
    },
  ]);

  return (
    <>
      <Suspense fallback={<SpinnerOverlay />}>
        <RouterProvider router={router} />
        {toastState.show && (
          <Toast
            type={toastState.type}
            title={toastState.title}
            message={toastState.message}
            duration={toastState.duration}
            show={toastState.show}
            position={toastState.position}
            onClose={hideToast}
          />
        )}
      </Suspense>
    </>
  );
}

export default App;
