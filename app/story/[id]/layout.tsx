'use client';

import { use } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Database, MessageSquare, BookOpen, ArrowLeft } from 'lucide-react';
import AuthGuard from '@/components/AuthGuard';

export default function StoryLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const pathname = usePathname();
  const { id: storyId } = use(params);

  const navItems = [
    { name: 'Cofre do Mundo', href: `/story/${storyId}/vault`, icon: Database },
    { name: 'Oficina de Chat', href: `/story/${storyId}/chat`, icon: MessageSquare },
    { name: 'O Livro', href: `/story/${storyId}/book`, icon: BookOpen },
  ];

  return (
    <AuthGuard>
      <div className="flex h-screen flex-col bg-[#f5f5f0] font-serif text-stone-900 md:flex-row">
        <aside className="flex w-full flex-col border-r border-stone-200 bg-white md:w-64">
          <div className="flex items-center space-x-3 p-6">
            <Link href="/" className="rounded-full p-2 text-stone-500 hover:bg-stone-100">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <h1 className="text-xl font-bold">Mestre de Bolso</h1>
          </div>
          <nav className="flex-1 space-y-2 p-4">
            {navItems.map((item) => {
              const isActive = pathname.includes(item.href);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center space-x-3 rounded-lg px-4 py-3 transition-colors ${
                    isActive
                      ? 'bg-[#5A5A40] text-white'
                      : 'text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  <span className="font-medium">{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </AuthGuard>
  );
}
