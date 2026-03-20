'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, addDoc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType, logOut } from '@/lib/firebase';
import AuthGuard from '@/components/AuthGuard';
import { Plus, Book, Settings, LogOut, Key } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

export default function Home() {
  return (
    <AuthGuard>
      <Library />
    </AuthGuard>
  );
}

function Library() {
  const [stories, setStories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKey, setApiKey] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('gemini_api_key') || '';
    }
    return '';
  });
  const router = useRouter();

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(collection(db, 'stories'), where('ownerId', '==', auth.currentUser.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const storyData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setStories(storyData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'stories');
    });

    return () => unsubscribe();
  }, []);

  const createNewStory = async () => {
    if (!auth.currentUser) return;
    try {
      const docRef = await addDoc(collection(db, 'stories'), {
        ownerId: auth.currentUser.uid,
        title: 'Nova História',
        description: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      router.push(`/story/${docRef.id}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'stories');
    }
  };

  const saveSettings = () => {
    if (apiKey) {
      localStorage.setItem('gemini_api_key', apiKey);
    } else {
      localStorage.removeItem('gemini_api_key');
    }
    setShowSettings(false);
  };

  return (
    <div className="min-h-screen bg-[#f5f5f0] font-serif text-stone-900">
      <header className="flex items-center justify-between border-b border-stone-200 bg-white px-6 py-4 shadow-sm">
        <div className="flex items-center space-x-4">
          {auth.currentUser?.photoURL ? (
            <Image src={auth.currentUser.photoURL} alt="Profile" width={40} height={40} className="h-10 w-10 rounded-full border border-stone-200" referrerPolicy="no-referrer" />
          ) : (
            <div className="h-10 w-10 rounded-full bg-stone-200" />
          )}
          <div>
            <h1 className="text-xl font-bold">Bem-vindo de volta, Autor</h1>
            <p className="text-sm text-stone-500">{auth.currentUser?.displayName}</p>
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <button onClick={() => setShowSettings(true)} className="rounded-full p-2 text-stone-500 hover:bg-stone-100">
            <Settings className="h-5 w-5" />
          </button>
          <button onClick={logOut} className="rounded-full p-2 text-stone-500 hover:bg-stone-100">
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl p-6">
        <div className="mb-8 flex items-center justify-between">
          <h2 className="text-2xl font-bold">Sua Biblioteca</h2>
        </div>

        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <p className="text-stone-500">Carregando histórias...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {stories.map(story => (
              <Link key={story.id} href={`/story/${story.id}/vault`}>
                <div className="group relative flex h-64 cursor-pointer flex-col justify-between overflow-hidden rounded-xl bg-white p-6 shadow-sm transition-all hover:shadow-md">
                  <div className="absolute inset-0 bg-stone-900/5 opacity-0 transition-opacity group-hover:opacity-100" />
                  <div>
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-stone-100 text-stone-600">
                      <Book className="h-6 w-6" />
                    </div>
                    <h3 className="text-xl font-bold">{story.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm text-stone-500">
                      {story.description || 'Sem descrição'}
                    </p>
                  </div>
                  <div className="text-xs text-stone-400">
                    Atualizado em {new Date(story.updatedAt).toLocaleDateString()}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <button
        onClick={createNewStory}
        className="fixed bottom-8 right-8 flex h-16 w-16 items-center justify-center rounded-full bg-[#5A5A40] text-white shadow-lg transition-transform hover:scale-105"
      >
        <Plus className="h-8 w-8" />
      </button>

      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center space-x-3">
              <Key className="h-6 w-6 text-[#5A5A40]" />
              <h2 className="text-xl font-bold">Configurações de IA (BYOK)</h2>
            </div>
            <p className="mb-4 text-sm text-stone-600">
              Insira sua própria chave de API do Gemini para usar o aplicativo sem limites. Se deixado em branco, usará a chave padrão do sistema (se disponível).
            </p>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Sua chave de API do Gemini"
              className="mb-6 w-full rounded-lg border border-stone-300 p-3 font-sans focus:border-[#5A5A40] focus:outline-none focus:ring-1 focus:ring-[#5A5A40]"
            />
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowSettings(false)}
                className="rounded-lg px-4 py-2 text-stone-600 hover:bg-stone-100"
              >
                Cancelar
              </button>
              <button
                onClick={saveSettings}
                className="rounded-lg bg-[#5A5A40] px-4 py-2 text-white hover:bg-[#4a4a35]"
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
