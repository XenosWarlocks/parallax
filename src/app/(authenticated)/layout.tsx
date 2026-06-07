import Sidebar from '@/components/Sidebar'

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 min-w-0 transition-all duration-300">
        <div className="max-w-7xl mx-auto p-4 md:p-8 pt-24 lg:pt-8 min-h-screen">
          {children}
        </div>
      </main>
    </div>
  )
}
