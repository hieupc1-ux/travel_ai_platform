export default function Home() {
  return (
    <div className="max-w-3xl mx-auto bg-white p-8 rounded-lg shadow">
      <h1 className="text-2xl font-semibold">Welcome to My Travel Platform</h1>
      <p className="mt-4">Please <a href="/login" className="text-indigo-600">login</a> or <a href="/register" className="text-indigo-600">register</a>.</p>
    </div>
  )
}
