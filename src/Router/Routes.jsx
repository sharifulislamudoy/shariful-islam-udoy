import { createBrowserRouter } from "react-router";
import Main from "../layouts/Main";
import Home from "../pages/Home";
import AdminDashboard from "../components/Dashboard";
import ProtectedRoute from "../Shared/ProtectedRoute";
import AdminLogin from "../pages/AdminLogin";
import ProjectDetails from "../components/Project-Details/ProjectDetails";
import RouteError from "../Shared/RouteError";


export const router = createBrowserRouter([
  {
    path: "/",
    Component: Main,
    ErrorBoundary: RouteError,
    children: [
      {
        index: true,
        Component: Home,
      }
    ]
  },
  {
    path: "/admin",
    Component: AdminLogin,
  },
  {
    path: "/dashboard",
    element: (
      <ProtectedRoute>
        <AdminDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: "/projects/:title",
    element: <ProjectDetails />,
    ErrorBoundary: RouteError,
  },
]);