import React from 'react';
import { Navigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

/**
 * RoleGuard protects routes based on user role.
 * @param {Object} props
 * @param {React.ReactNode} props.children - The component to render if allowed.
 * @param {string[]} props.allowedRoles - Array of role strings allowed to access.
 */
const RoleGuard = ({ children, allowedRoles }) => {
  const { user } = useApp();

  // If no user logged in, redirect to login (default citizen login)
  if (!user) {
    return <Navigate to="/" replace />;
  }

  // If user's role is among allowedRoles, render children
  if (allowedRoles.includes(user.role)) {
    return <>{children}</>;
  }

  // Otherwise, redirect to a suitable fallback (home)
  return <Navigate to="/" replace />;
};

export default RoleGuard;
