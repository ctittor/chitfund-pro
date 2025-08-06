import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-gray-100 p-6 text-center">
      <h1 className="text-6xl font-extrabold text-gray-800 mb-4">404</h1>
      <p className="text-xl mb-6">Sorry, the page you are looking for was not found.</p>
      <Link to="/" className="inline-block bg-blue-600 text-white px-5 py-3 rounded shadow hover:bg-blue-700">
        Go Home
      </Link>
    </div>
  );
}
